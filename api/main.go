// The Riffada API: accounts, progress across devices and the practice log.
//
// The app works in full without it. Whoever creates an account gets their practice stored here too.
package main

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"strconv"
	"syscall"
	"time"
)

func main() {
	logger := slog.New(slog.NewJSONHandler(os.Stdout, nil))
	slog.SetDefault(logger)
	// "saude" is the old name, still written in the healthcheck of servers configured back then.
	if len(os.Args) > 1 && (os.Args[1] == "health" || os.Args[1] == "saude") {
		os.Exit(health())
	}
	if err := run(); err != nil {
		logger.Error("stopped", "error", err)
		os.Exit(1)
	}
}

// health is the healthcheck of the container: the image has no shell and no wget.
func health() int {
	c := http.Client{Timeout: 3 * time.Second}
	r, err := c.Get("http://127.0.0.1:" + env("PORT", "PORTA", "8080") + "/healthz")
	if err != nil || r.StatusCode != http.StatusOK {
		return 1
	}
	return 0
}

// env reads a setting. oldName is what it was called before; servers configured back then keep working.
func env(name, oldName, fallback string) string {
	for _, k := range []string{name, oldName} {
		if v := os.Getenv(k); v != "" {
			return v
		}
	}
	return fallback
}

func run() error {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	db, err := open(ctx, os.Getenv("DATABASE_URL"))
	if err != nil {
		return err
	}
	defer db.Close()
	if err := migrate(ctx, db); err != nil {
		return err
	}
	quota, err := strconv.ParseInt(env("QUOTA_MB", "COTA_MB", "512"), 10, 64)
	if err != nil {
		return fmt.Errorf("QUOTA_MB: %w", err)
	}
	api := newAPI(db, env("ORIGINS", "ORIGENS", "https://app-riffada.cabraljv.dev"), quota<<20)
	api.recordings = env("RECORDINGS_DIR", "GRAVACOES", api.recordings)
	go api.cleanUp(ctx)
	srv := &http.Server{
		Addr:              ":" + env("PORT", "PORTA", "8080"),
		Handler:           api.routes(),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       30 * time.Second,
		WriteTimeout:      120 * time.Second,
		IdleTimeout:       120 * time.Second,
		MaxHeaderBytes:    16 << 10,
	}
	// The process only ends after answering the requests that were already being served.
	done := make(chan struct{})
	go func() {
		defer close(done)
		<-ctx.Done()
		grace, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		_ = srv.Shutdown(grace)
	}()
	slog.Info("listening", "address", srv.Addr)
	if err := srv.ListenAndServe(); !errors.Is(err, http.ErrServerClosed) {
		return err
	}
	<-done
	return nil
}

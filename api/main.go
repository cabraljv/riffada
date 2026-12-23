// API da Riffada: contas, progresso entre aparelhos e registro de treino.
//
// O app funciona inteiro sem ela. Quem cria conta passa a ter o treino guardado aqui.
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
	if len(os.Args) > 1 && os.Args[1] == "saude" {
		os.Exit(saude())
	}
	if err := run(); err != nil {
		logger.Error("parou", "erro", err)
		os.Exit(1)
	}
}

// saude é o healthcheck do container: a imagem não tem shell nem wget.
func saude() int {
	c := http.Client{Timeout: 3 * time.Second}
	r, err := c.Get("http://127.0.0.1:" + env("PORTA", "8080") + "/healthz")
	if err != nil || r.StatusCode != http.StatusOK {
		return 1
	}
	return 0
}

func env(k, padrao string) string {
	if v := os.Getenv(k); v != "" {
		return v
	}
	return padrao
}

func run() error {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	db, err := abrir(ctx, os.Getenv("DATABASE_URL"))
	if err != nil {
		return err
	}
	defer db.Close()
	if err := migrar(ctx, db); err != nil {
		return err
	}
	cota, err := strconv.ParseInt(env("COTA_MB", "512"), 10, 64)
	if err != nil {
		return fmt.Errorf("COTA_MB: %w", err)
	}
	api := novaAPI(db, env("ORIGENS", "https://riffada.cabraljv.dev"), cota<<20)
	api.gravacoes = env("GRAVACOES", api.gravacoes)
	go api.faxina(ctx)
	srv := &http.Server{
		Addr:              ":" + env("PORTA", "8080"),
		Handler:           api.rotas(),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       30 * time.Second,
		WriteTimeout:      120 * time.Second,
		IdleTimeout:       120 * time.Second,
		MaxHeaderBytes:    16 << 10,
	}
	// O processo só termina depois de responder quem já estava sendo atendido.
	pronto := make(chan struct{})
	go func() {
		defer close(pronto)
		<-ctx.Done()
		fim, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		_ = srv.Shutdown(fim)
	}()
	slog.Info("no ar", "endereco", srv.Addr)
	if err := srv.ListenAndServe(); !errors.Is(err, http.ErrServerClosed) {
		return err
	}
	<-pronto
	return nil
}

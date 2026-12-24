package main

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

type API struct {
	db      *pgxpool.Pool
	origins map[string]bool
	quota   int64 // bytes of events per account, in total

	recordings string // folder with the audio files

	attempts *limiter // sign-up and login, by network
	byName   *limiter // login, by name
	signUps  *limiter // new accounts, on the whole server
	usage    *limiter // the rest, by account
	volume   *limiter // events a day, by account
	weight   *limiter // bytes of events a day, by account

	passes passes

	hashes    queue
	writes    queue
	reads     queue
	summaries queue
	exports   queue
}

func newAPI(db *pgxpool.Pool, origins string, quota int64) *API {
	a := &API{
		// "/gravacoes" is where the volume was already mounted on the servers that run this.
		db: db, origins: map[string]bool{}, quota: quota, recordings: "/gravacoes",
		attempts: newLimiter(10, 10*time.Minute),
		byName:   newLimiter(100, 10*time.Minute),
		signUps:  newLimiter(30, time.Hour),
		usage:    newLimiter(240, time.Minute),
		volume:   newLimiter(eventsPerDay, 24*time.Hour),
		weight:   newLimiter(bytesPerDay, 24*time.Hour),
		// Each password checked uses 19 MB for a moment: two at a time fit in the container.
		hashes: make(queue, 2),
		// A batch or a progress document at the maximum size reaches some 60 MB while it is read.
		writes:    make(queue, 2),
		reads:     make(queue, 8),
		summaries: make(queue, 1),
		exports:   make(queue, 2),
	}
	for _, o := range strings.Split(origins, ",") {
		a.origins[strings.TrimSpace(o)] = true
	}
	return a
}

func (a *API) routes() http.Handler {
	m := http.NewServeMux()
	m.HandleFunc("GET /healthz", a.healthz)
	m.HandleFunc("POST /api/account", a.createAccount)
	m.HandleFunc("POST /api/sign-in", a.signIn)
	m.HandleFunc("POST /api/sign-out", a.withAccount(a.signOut))
	m.HandleFunc("GET /api/me", a.me)
	m.HandleFunc("POST /api/login-pass", a.withAccount(a.issuePass))
	m.HandleFunc("POST /api/login-pass/use", a.usePass)
	m.HandleFunc("POST /api/account/delete", a.withAccount(a.deleteAccount))
	m.HandleFunc("GET /api/progress", a.withAccount(a.readProgress))
	m.HandleFunc("PUT /api/progress", a.withAccount(a.writeProgress))
	m.HandleFunc("POST /api/events", a.withAccount(a.receiveEvents))
	m.HandleFunc("GET /api/skills", a.withAccount(a.skills))
	m.HandleFunc("GET /api/export", a.withAccount(a.export))
	m.HandleFunc("GET /api/recordings/{file}", a.withAccount(a.recording))
	for _, old := range []string{"conta", "conta/apagar", "entrar", "sair", "eu", "progresso", "eventos", "habilidades", "exportar", "gravacoes/"} {
		m.HandleFunc("/api/"+old, outdated)
	}
	return a.protect(m)
}

// outdated answers a tab that was left open with the app from before the API was renamed. In the shape that version
// reads: it shows "waiting", keeps the practice in the browser and tries again, and the current app sends it later.
func outdated(w http.ResponseWriter, r *http.Request) {
	respond(w, http.StatusUpgradeRequired, map[string]string{"erro": "versao", "texto": "O app foi atualizado. Recarregue a página."})
}

// failure is an error the person can read: the app translates the code, and the message is for whoever calls the API
// directly. Any other error becomes a 500 without details.
type failure struct {
	status  int
	code    string
	message string
}

func (f failure) Error() string { return f.code }

func respond(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

func (a *API) fail(w http.ResponseWriter, r *http.Request, err error) {
	var f failure
	if errors.As(err, &f) {
		respond(w, f.status, map[string]string{"error": f.code, "message": f.message})
		return
	}
	if errors.Is(err, context.Canceled) {
		return
	}
	slog.Error("failed", "route", r.Method+" "+r.URL.Path, "error", err)
	respond(w, http.StatusInternalServerError, map[string]string{"error": "internal", "message": "The server failed. Try again in a little while."})
}

func read(w http.ResponseWriter, r *http.Request, limit int64, v any) error {
	d := json.NewDecoder(http.MaxBytesReader(w, r.Body, limit))
	if err := d.Decode(v); err != nil {
		var big *http.MaxBytesError
		if errors.As(err, &big) {
			return failure{http.StatusRequestEntityTooLarge, "too_big", "That is too much data at once."}
		}
		return failure{http.StatusBadRequest, "format", "The server did not understand the request."}
	}
	if _, err := d.Token(); !errors.Is(err, io.EOF) {
		return failure{http.StatusBadRequest, "format", "The server did not understand the request."}
	}
	return nil
}

// protect refuses writes that come from another site and keeps answers with personal data out of caches.
func (a *API) protect(h http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		if r.Method != http.MethodGet && r.Method != http.MethodHead {
			o := r.Header.Get("Origin")
			same := false
			if u, err := url.Parse(o); err == nil && o != "" {
				same = u.Host == r.Host
			}
			if !same && !a.origins[o] {
				a.fail(w, r, failure{http.StatusForbidden, "origin", "Request refused."})
				return
			}
			if !strings.HasPrefix(r.Header.Get("Content-Type"), "application/json") {
				a.fail(w, r, failure{http.StatusUnsupportedMediaType, "format", "The server only accepts JSON."})
				return
			}
		}
		h.ServeHTTP(w, r)
	})
}

func (a *API) healthz(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)
	defer cancel()
	if err := a.db.Ping(ctx); err != nil {
		http.Error(w, "database down", http.StatusServiceUnavailable)
		return
	}
	_, _ = io.WriteString(w, "ok\n")
}

func (a *API) cleanUp(ctx context.Context) {
	t := time.NewTicker(10 * time.Minute)
	defer t.Stop()
	for {
		for _, f := range []*limiter{a.attempts, a.byName, a.signUps, a.usage, a.volume, a.weight} {
			f.clean()
		}
		if _, err := a.db.Exec(ctx, "DELETE FROM logins WHERE expires_at < now()"); err != nil && ctx.Err() == nil {
			slog.Error("clean up", "error", err)
		}
		select {
		case <-ctx.Done():
			return
		case <-t.C:
		}
	}
}

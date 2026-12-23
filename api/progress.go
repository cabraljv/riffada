package main

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"

	"github.com/jackc/pgx/v5"
)

// Some three hundred saved chord sheets, plus years of practice.
const maxProgress = 2 << 20

type progress struct {
	Version int64           `json:"version"`
	Data    json.RawMessage `json:"data"`
}

// stored reads what is on the server; a new account has version 0 and null data.
func (a *API) stored(ctx context.Context, account string) (progress, error) {
	p := progress{Data: json.RawMessage("null")}
	leave, err := a.reads.enter(ctx)
	if err != nil {
		return p, err
	}
	defer leave()
	err = a.db.QueryRow(ctx, "SELECT version, data FROM progress WHERE account_id = $1", account).Scan(&p.Version, &p.Data)
	if errors.Is(err, pgx.ErrNoRows) {
		err = nil
	}
	return p, err
}

func (a *API) readProgress(w http.ResponseWriter, r *http.Request, c Account) error {
	p, err := a.stored(r.Context(), c.ID)
	if err != nil {
		return err
	}
	respond(w, http.StatusOK, p)
	return nil
}

var errStaleVersion = errors.New("another device saved first")

// writeProgress only accepts whoever read the latest version. The one that lost the race gets a 409 with what is
// stored, merges it with its own and tries again: two devices never erase each other's practice.
func (a *API) writeProgress(w http.ResponseWriter, r *http.Request, c Account) error {
	next, err := a.replaceProgress(w, r, c.ID)
	if errors.Is(err, errStaleVersion) {
		current, err := a.stored(r.Context(), c.ID)
		if err != nil {
			return err
		}
		respond(w, http.StatusConflict, current)
		return nil
	}
	if err != nil {
		return err
	}
	respond(w, http.StatusOK, map[string]int64{"version": next})
	return nil
}

// replaceProgress does the heavy part. Its turn in the queue ends here, before the answer: a slow client does not hold
// the others.
func (a *API) replaceProgress(w http.ResponseWriter, r *http.Request, account string) (next int64, err error) {
	leave, err := a.writes.enter(r.Context())
	if err != nil {
		return 0, err
	}
	defer leave()
	malformed := failure{http.StatusBadRequest, "format", "The server did not understand the progress."}
	var p progress
	if err := read(w, r, maxProgress, &p); err != nil {
		return 0, err
	}
	clean, err := cleanDocument(p.Data)
	if err != nil {
		return 0, malformed
	}
	if p.Version == 0 {
		err = a.db.QueryRow(r.Context(), "INSERT INTO progress (account_id, data) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING version", account, clean).Scan(&next)
	} else {
		err = a.db.QueryRow(r.Context(), "UPDATE progress SET data = $2, version = version + 1, updated_at = now() WHERE account_id = $1 AND version = $3 RETURNING version", account, clean, p.Version).Scan(&next)
	}
	switch {
	case errors.Is(err, pgx.ErrNoRows):
		return 0, errStaleVersion
	case invalidData(err):
		return 0, malformed
	}
	return next, err
}

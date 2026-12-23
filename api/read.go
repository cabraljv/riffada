package main

import (
	"encoding/json"
	"net/http"
	"time"

	"github.com/jackc/pgx/v5"
)

// skill has the same shape as Skill in src/log/events.ts, so the app can use one in place of the other.
type skill struct {
	K        string         `json:"k"`
	N        int            `json:"n"`
	Right    int            `json:"right"`
	Almost   int            `json:"almost"`
	Reasons  map[string]int `json:"reasons"`
	Heard    map[string]int `json:"heard"`
	Offset   float64        `json:"offset"`
	Measured int            `json:"measured"`
	Recent   string         `json:"recent"`
	First    int64          `json:"first"`
	Last     int64          `json:"last"`
}

const skillSummary = `
	WITH g AS MATERIALIZED (
		SELECT *, row_number() OVER (PARTITION BY skill ORDER BY t DESC, tid DESC, i DESC) AS pos FROM strikes WHERE account_id = $1
	), reasons AS (
		SELECT skill, jsonb_object_agg(reason, n) AS x FROM (SELECT skill, reason, count(*) AS n FROM g WHERE reason IS NOT NULL GROUP BY 1, 2) m GROUP BY 1
	), heard AS (
		SELECT skill, jsonb_object_agg(heard, n) AS x FROM (SELECT skill, heard, count(*) AS n FROM g WHERE NOT ok AND heard IS NOT NULL GROUP BY 1, 2) s GROUP BY 1
	), total AS (
		SELECT skill, count(*)::int AS n, count(*) FILTER (WHERE ok)::int AS "right", count(*) FILTER (WHERE almost)::int AS almost,
			coalesce(avg(offset_ms), 0)::float8 AS "offset", count(offset_ms)::int AS measured,
			string_agg(CASE WHEN ok THEN '1' ELSE '0' END, '' ORDER BY t, tid, i) FILTER (WHERE pos <= 30) AS recent,
			(extract(epoch FROM min(t)) * 1000)::bigint AS first, (extract(epoch FROM max(t)) * 1000)::bigint AS last
		FROM g GROUP BY skill
	)
	SELECT skill, n, "right", almost, coalesce(reasons.x, '{}'), coalesce(heard.x, '{}'), "offset", measured, recent, first, last
	FROM total LEFT JOIN reasons USING (skill) LEFT JOIN heard USING (skill) ORDER BY skill`

// skills sums up the hits by chord, change, fret, note, technique, rhythm and theory, putting all devices together.
func (a *API) skills(w http.ResponseWriter, r *http.Request, c Account) error {
	// It reads the whole history of the account: one at a time, so it does not hold every connection to the database.
	leave, err := a.summaries.enter(r.Context())
	if err != nil {
		return err
	}
	defer leave()
	rows, err := a.db.Query(r.Context(), skillSummary, c.ID)
	if err != nil {
		return err
	}
	list, err := pgx.CollectRows(rows, pgx.RowToStructByPos[skill])
	if err != nil {
		return err
	}
	if list == nil {
		list = []skill{}
	}
	respond(w, http.StatusOK, list)
	return nil
}

const (
	maxExport  = 15 * time.Minute
	eventsPage = `SELECT id, 0, to_jsonb(e) - 'account_id' || '{"table":"events"}' FROM events e
		WHERE account_id = $1 AND id > $2 AND $3::int IS NOT NULL ORDER BY id LIMIT 500`
	notesPage = `SELECT tid, i, to_jsonb(n) - 'account_id' || '{"table":"notes"}' FROM notes n
		WHERE account_id = $1 AND (tid, i) > ($2, $3) ORDER BY tid, i LIMIT 500`
	progressPage = `SELECT 'end', 0, to_jsonb(p) - 'account_id' || '{"table":"progress"}' FROM progress p
		WHERE account_id = $1 AND $2::text = '' AND $3::int < 0`
)

// export delivers everything there is about the account, one line of JSON per record. It goes in pages: a slow download
// does not hold a connection to the database meanwhile.
func (a *API) export(w http.ResponseWriter, r *http.Request, c Account) error {
	leave, err := a.exports.enter(r.Context())
	if err != nil {
		return err
	}
	defer leave()
	started := false
	deadline := time.Now().Add(maxExport)
	out := http.NewResponseController(w)
	for _, page := range []string{eventsPage, notesPage, progressPage} {
		key, i := "", -1
		for {
			rows, err := a.db.Query(r.Context(), page, c.ID, key, i)
			if err != nil {
				return afterStart(started, err)
			}
			list, err := pgx.CollectRows(rows, func(l pgx.CollectableRow) (json.RawMessage, error) {
				var text json.RawMessage
				return text, l.Scan(&key, &i, &text)
			})
			if err != nil {
				return afterStart(started, err)
			}
			if len(list) == 0 {
				break
			}
			if !started {
				w.Header().Set("Content-Type", "application/x-ndjson; charset=utf-8")
				w.Header().Set("Content-Disposition", `attachment; filename="practice.jsonl"`)
				started = true
			}
			// Each page renews the write deadline: a slow network takes long, but does not hold its turn forever.
			if time.Now().After(deadline) {
				panic(http.ErrAbortHandler)
			}
			_ = out.SetWriteDeadline(time.Now().Add(time.Minute))
			for _, line := range list {
				if _, err := w.Write(append(line, '\n')); err != nil {
					return nil // whoever asked is gone
				}
			}
		}
	}
	if !started {
		w.WriteHeader(http.StatusNoContent)
	}
	return nil
}

// afterStart cuts the connection if the answer already started: half a file must not look complete.
func afterStart(started bool, err error) error {
	if started {
		panic(http.ErrAbortHandler)
	}
	return err
}

package main

import (
	"context"
	"encoding/json"
	"errors"
	"log/slog"
	"math"
	"net/http"
	"regexp"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
)

const (
	maxBatch     = 500
	maxEvent     = 20_000
	eventsPerDay = 200_000
	bytesPerDay  = 64 << 20
)

var idFormat = regexp.MustCompile(`^[A-Za-z0-9_-]{8,40}$`)

// header is what every event has. The rest depends on the type (src/log/events.ts).
type header struct {
	Eid     string         `json:"eid"`
	Type    string         `json:"type"`
	Version int            `json:"version"`
	T       float64        `json:"t"`
	Sid     string         `json:"sid"`
	Where   map[string]any `json:"where"`
}

type note struct {
	Tid    string  `json:"tid"`
	I      int     `json:"i"`
	Beat   float64 `json:"beat"`
	Bar    int     `json:"bar"`
	Target struct {
		Chord string `json:"chord"`
		Notes []struct {
			String int `json:"string"`
			Fret   int `json:"fret"`
			Finger int `json:"finger"`
		} `json:"notes"`
		Technique string `json:"technique"`
		Stroke    string `json:"stroke"`
	} `json:"target"`
	Previous string   `json:"previous"`
	V        string   `json:"v"`
	Reason   string   `json:"reason"`
	Heard    string   `json:"heard"`
	Offset   *float64 `json:"offset"`
	Slip     *struct {
		String int    `json:"string"`
		How    string `json:"how"`
	} `json:"slip"`
	Bpm       float64 `json:"bpm"`
	Mode      string  `json:"mode"`
	Listening bool    `json:"listening"`
}

type attempt struct {
	Tid     string  `json:"tid"`
	Style   string  `json:"style"`
	Mode    string  `json:"mode"`
	Bpm     float64 `json:"bpm"`
	Speed   float64 `json:"speed"`
	Bars    float64 `json:"bars"`
	Section []int   `json:"section"`
	Cable   bool    `json:"cable"`
	Input   string  `json:"input"`
	Latency float64 `json:"latency"`
}

type end struct {
	Tid      string   `json:"tid"`
	Complete bool     `json:"complete"`
	Score    *float64 `json:"score"`
	Perfect  int      `json:"perfect"`
	Good     int      `json:"good"`
	Miss     int      `json:"miss"`
	Streak   int      `json:"streak"`
	Ms       float64  `json:"ms"`
}

func nullable(s string, n int) *string {
	if s == "" {
		return nil
	}
	s = truncate(s, n)
	return &s
}

// integer brings a number from the browser into what the column can hold.
func integer(v, min, max float64) int {
	if math.IsNaN(v) {
		return int(min)
	}
	return int(math.Round(math.Max(min, math.Min(max, v))))
}

func (a *API) receiveEvents(w http.ResponseWriter, r *http.Request, c Account) error {
	var p struct {
		// Now is the time on the clock of the device, in milliseconds.
		Now    float64           `json:"now"`
		Events []json.RawMessage `json:"events"`
	}
	leave, err := a.writes.enter(r.Context())
	if err != nil {
		return err
	}
	defer leave()
	if err := read(w, r, 2<<20, &p); err != nil {
		return err
	}
	if len(p.Events) == 0 || len(p.Events) > maxBatch {
		return failure{http.StatusBadRequest, "batch", "Send 1 to 500 events at a time."}
	}
	bytes := 0
	for _, raw := range p.Events {
		bytes += len(raw)
	}
	if err := errors.Join(a.volume.passN(c.ID, len(p.Events)), a.weight.passN(c.ID, bytes)); err != nil {
		return err
	}
	fits, err := a.db.Exec(r.Context(), "UPDATE accounts SET bytes_sent = bytes_sent + $2 WHERE id = $1 AND bytes_sent + $2 <= $3", c.ID, bytes, a.quota)
	if err != nil {
		return err
	}
	if fits.RowsAffected() == 0 {
		return failure{http.StatusInsufficientStorage, "full", "Your account reached the storage limit of the server."}
	}
	rejected := []string{}
	now := time.Now()
	shift := clockShift(p.Events, p.Now, now)
	batch := &pgx.Batch{}
	valid := map[string]json.RawMessage{}
	for _, raw := range p.Events {
		// A malformed event does not take the others down: the app has to be able to empty its queue.
		if id, ok := enqueue(batch, c.ID, raw, now, shift); ok {
			valid[id] = raw
		} else {
			rejected = append(rejected, id)
		}
	}
	err = a.saveBatch(r.Context(), batch)
	if invalidData(err) {
		// It went through the checks and the database refused it: save one by one and leave only the culprit out.
		err = nil
		for id, raw := range valid {
			one := &pgx.Batch{}
			enqueue(one, c.ID, raw, now, shift)
			if e := a.saveBatch(r.Context(), one); invalidData(e) {
				slog.Warn("event refused by the database", "error", e)
				rejected = append(rejected, id)
			} else if e != nil {
				err = e
				break
			}
		}
	}
	if err != nil {
		return err
	}
	respond(w, http.StatusOK, map[string]any{"received": len(p.Events) - len(rejected), "rejected": rejected})
	return nil
}

func (a *API) saveBatch(ctx context.Context, batch *pgx.Batch) error {
	return pgx.BeginFunc(ctx, a.db, func(tx pgx.Tx) error { return tx.SendBatch(ctx, batch).Close() })
}

// invalidData tells "this value does not fit" (Postgres classes 22 and 23) from a database that is down.
func invalidData(err error) bool {
	var pg *pgconn.PgError
	return errors.As(err, &pg) && (strings.HasPrefix(pg.Code, "22") || strings.HasPrefix(pg.Code, "23"))
}

// clockShift says how much to add to the time of each event of the batch. The device sends its own time, and the
// difference to the one on the server applies to all of them: this way the order of the notes does not change. If
// there is still an event in the future (the clock was corrected halfway), the whole batch moves back by what is left.
func clockShift(events []json.RawMessage, theirNow float64, now time.Time) time.Duration {
	var shift time.Duration
	if theirNow > 1.6e12 && theirNow < 4e12 {
		if d := now.Sub(time.UnixMilli(int64(theirNow))); d.Abs() > 2*time.Minute {
			shift = d
		}
	}
	var excess time.Duration
	for _, raw := range events {
		var h struct {
			T float64 `json:"t"`
		}
		if json.Unmarshal(raw, &h) == nil && h.T < 4e12 {
			excess = max(excess, time.UnixMilli(int64(h.T)).Add(shift).Sub(now))
		}
	}
	return shift - excess
}

func enqueue(batch *pgx.Batch, account string, raw json.RawMessage, now time.Time, shift time.Duration) (string, bool) {
	var h header
	if len(raw) > maxEvent {
		return "", false
	}
	if json.Unmarshal(raw, &h) != nil || !idFormat.MatchString(h.Eid) || !idFormat.MatchString(h.Sid) || h.Type == "" || len(h.Type) > 24 || h.Version < 1 || h.Version > 1000 {
		return truncate(h.Eid, 40), false
	}
	t := time.UnixMilli(int64(h.T)).Add(shift)
	if h.T < 1.6e12 || math.IsNaN(h.T) {
		return h.Eid, false
	}
	if t.After(now) {
		t = now
	}
	route, _ := h.Where["route"].(string)
	route = truncate(route, 200)
	delete(h.Where, "route")
	if h.Where == nil {
		h.Where = map[string]any{}
	}
	context, err := json.Marshal(forDatabase(h.Where))
	if err != nil || len(context) > 2000 {
		return h.Eid, false
	}

	if h.Type == "note" {
		var n note
		if json.Unmarshal(raw, &n) != nil || !idFormat.MatchString(n.Tid) || len(n.Target.Notes) > 6 {
			return h.Eid, false
		}
		if n.V != "perfect" && n.V != "good" && n.V != "miss" {
			return h.Eid, false
		}
		strings, frets, fingers := []int16{}, []int16{}, []int16{}
		for _, x := range n.Target.Notes {
			if x.String < 0 || x.String > 5 || x.Fret < 0 || x.Fret > 36 || x.Finger < 0 || x.Finger > 4 {
				return h.Eid, false
			}
			// In the app, string 0 is the low E; here it is the number guitar players use.
			strings, frets, fingers = append(strings, int16(6-x.String)), append(frets, int16(x.Fret)), append(fingers, int16(x.Finger))
		}
		var offset *int
		if n.Offset != nil {
			d := integer(*n.Offset, -5000, 5000)
			offset = &d
		}
		var slip *string
		var slipString *int
		if d := n.Slip; d != nil && d.String >= 1 && d.String <= 6 {
			slip, slipString = nullable(d.How, 8), &d.String
		}
		batch.Queue(`INSERT INTO notes (account_id, tid, i, t, bar, beat, chord, previous, strings, frets, fingers, technique, stroke, verdict, reason, heard, offset_ms, bpm, mode, listening, version, slip_string, slip)
			VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23) ON CONFLICT DO NOTHING`,
			account, n.Tid, integer(float64(n.I), 0, 1e6), t, integer(float64(n.Bar), 0, 1e6), n.Beat, nullable(n.Target.Chord, 24), nullable(n.Previous, 24), strings, frets, fingers,
			nullable(n.Target.Technique, 12), nullable(n.Target.Stroke, 4), n.V, nullable(n.Reason, 16), nullable(n.Heard, 24), offset, n.Bpm, truncate(n.Mode, 16), n.Listening, h.Version, slipString, slip)
		return h.Eid, true
	}

	// What is left of the event, without repeating what already became a column.
	var data map[string]any
	if json.Unmarshal(raw, &data) != nil {
		return h.Eid, false
	}
	for _, k := range []string{"eid", "type", "version", "t", "sid", "where"} {
		delete(data, k)
	}
	clean, err := json.Marshal(forDatabase(data))
	if err != nil || len(clean) > 16_000 {
		return h.Eid, false
	}
	switch h.Type {
	case "attempt":
		var x attempt
		if json.Unmarshal(raw, &x) != nil || !idFormat.MatchString(x.Tid) {
			return h.Eid, false
		}
		var from, to *int
		if len(x.Section) == 2 {
			f, t := integer(float64(x.Section[0]), 0, 1e6), integer(float64(x.Section[1]), 0, 1e6)
			from, to = &f, &t
		}
		batch.Queue(`INSERT INTO attempts (account_id, tid, t, session, route, context, style, mode, bpm, speed, bars, section_from, section_to, cable, input, latency_ms)
			VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) ON CONFLICT DO NOTHING`,
			account, x.Tid, t, h.Sid, route, context, truncate(x.Style, 16), truncate(x.Mode, 16), x.Bpm, x.Speed, integer(x.Bars, 0, 1e6), from, to, x.Cable, truncate(x.Input, 120), integer(x.Latency*1000, 0, 10000))
	case "end":
		var x end
		if json.Unmarshal(raw, &x) != nil || !idFormat.MatchString(x.Tid) || max(x.Perfect, x.Good, x.Miss, x.Streak) > 1e6 || min(x.Perfect, x.Good, x.Miss, x.Streak) < 0 {
			return h.Eid, false
		}
	}
	batch.Queue(`INSERT INTO events (account_id, id, type, version, t, session, route, context, data) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT DO NOTHING`,
		account, h.Eid, h.Type, h.Version, t, h.Sid, route, context, clean)
	if h.Type == "attempt" || h.Type == "end" {
		batch.Queue(finishAttempt, account, data["tid"])
	}
	return h.Eid, true
}

// finishAttempt closes the attempt with the "end" event, whether it arrives before or after.
const finishAttempt = `UPDATE attempts a SET complete = (f.data ->> 'complete')::boolean, score = (f.data ->> 'score')::float8,
	perfect = (f.data ->> 'perfect')::int, good = (f.data ->> 'good')::int, miss = (f.data ->> 'miss')::int,
	streak = (f.data ->> 'streak')::int, duration_ms = least(greatest(round((f.data ->> 'ms')::numeric), 0), 1e9)::int
	FROM events f
	WHERE a.account_id = $1 AND a.tid = $2 AND a.complete IS NULL AND f.account_id = a.account_id AND f.tid = a.tid AND f.type = 'end'`

// forDatabase leaves a value of an event ready for jsonb: without the character it does not accept, with short texts and
// no absurd numbers.
func forDatabase(v any) any {
	switch x := v.(type) {
	case float64:
		if f, ok := reasonableNumber(x); ok {
			return f
		}
		return nil
	case string:
		return truncate(x, 4000)
	case []any:
		for i := range x {
			x[i] = forDatabase(x[i])
		}
	case map[string]any:
		clean := make(map[string]any, len(x))
		for k, y := range x {
			clean[truncate(k, 200)] = forDatabase(y)
		}
		return clean
	}
	return v
}

package main

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/http/cookiejar"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

type client struct {
	t    *testing.T
	base string
	http *http.Client
	ip   string
}

func prepare(t *testing.T) (*API, *pgxpool.Pool, func(ip string) client) {
	t.Helper()
	return prepareFrom(t, nil)
}

// prepareFrom runs before on the empty database, ahead of the migrations.
func prepareFrom(t *testing.T, before func(*pgxpool.Pool)) (*API, *pgxpool.Pool, func(ip string) client) {
	t.Helper()
	url := os.Getenv("TEST_DATABASE_URL")
	if url == "" {
		t.Skip("set TEST_DATABASE_URL")
	}
	ctx := context.Background()
	db, err := open(ctx, url)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec(ctx, "DROP SCHEMA public CASCADE; CREATE SCHEMA public"); err != nil {
		t.Fatal(err)
	}
	if before != nil {
		before(db)
	}
	for range 2 { // the second time must not redo anything
		if err := migrate(ctx, db); err != nil {
			t.Fatal(err)
		}
	}
	a := newAPI(db, "https://riffada.cabraljv.dev", 1<<30)
	s := httptest.NewServer(a.routes())
	t.Cleanup(func() { s.Close(); db.Close() })
	return a, db, func(ip string) client {
		jar, _ := cookiejar.New(nil)
		return client{t, s.URL, &http.Client{Jar: jar}, ip}
	}
}

func (c client) ask(method, route string, body any, want int, headers ...string) map[string]any {
	c.t.Helper()
	var b io.Reader
	if body != nil {
		j, _ := json.Marshal(body)
		b = bytes.NewReader(j)
	}
	r, _ := http.NewRequest(method, c.base+route, b)
	r.Header.Set("Content-Type", "application/json")
	r.Header.Set("Origin", c.base)
	r.Header.Set("X-Real-Ip", c.ip)
	for i := 0; i+1 < len(headers); i += 2 {
		r.Header.Set(headers[i], headers[i+1])
	}
	resp, err := c.http.Do(r)
	if err != nil {
		c.t.Fatal(err)
	}
	defer resp.Body.Close()
	text, _ := io.ReadAll(resp.Body)
	if resp.StatusCode != want {
		c.t.Fatalf("%s %s: %d, expected %d: %s", method, route, resp.StatusCode, want, text)
	}
	var m map[string]any
	_ = json.Unmarshal(text, &m)
	if m == nil {
		m = map[string]any{"text": string(text)}
	}
	return m
}

func event(id, kind string, extra map[string]any) map[string]any {
	e := map[string]any{"eid": id, "type": kind, "version": 1, "t": time.Now().UnixMilli(), "sid": "session-0001", "where": map[string]any{"route": "songs/amazing", "step": 2}}
	for k, v := range extra {
		e[k] = v
	}
	return e
}

func noteOf(id string, i int, chord, previous, v, heard string) map[string]any {
	return event(id, "note", map[string]any{
		"tid": "attempt-01", "i": i, "beat": i, "bar": i / 4, "previous": previous, "v": v, "heard": heard, "offset": 12, "bpm": 80, "mode": "mic", "listening": true,
		"target": map[string]any{"chord": chord, "notes": []any{map[string]any{"string": 0, "fret": 1, "finger": 1}}},
	})
}

func TestAccount(t *testing.T) {
	_, db, join := prepare(t)
	a := join("1.1.1.1")
	signedOut := func(c client) {
		t.Helper()
		if n := c.ask("GET", "/api/me", nil, 200)["name"]; n != nil {
			t.Fatal("should be signed out:", n)
		}
	}
	signedOut(a)
	a.ask("GET", "/api/progress", nil, 401)
	a.ask("POST", "/api/account", map[string]string{"name": "Jo", "password": "secret1234"}, 400)
	a.ask("POST", "/api/account", map[string]string{"name": "joao", "password": "short"}, 400)
	a.ask("POST", "/api/account", map[string]string{"name": " Joao ", "password": "secret1234"}, 201)
	if n := a.ask("GET", "/api/me", nil, 200)["name"]; n != "joao" {
		t.Fatal(n)
	}
	b := join("2.2.2.2")
	b.ask("POST", "/api/account", map[string]string{"name": "joao", "password": "otherpassword"}, 409)
	b.ask("POST", "/api/sign-in", map[string]string{"name": "joao", "password": "wrong12345"}, 401)
	b.ask("POST", "/api/sign-in", map[string]string{"name": "nobody", "password": "wrong12345"}, 401)
	b.ask("POST", "/api/sign-in", map[string]string{"name": "JOAO", "password": "secret1234"}, 200)
	b.ask("POST", "/api/sign-out", map[string]string{}, 204)
	signedOut(b)
	if a.ask("GET", "/api/me", nil, 200)["name"] != "joao" {
		t.Fatal("logging out on one device took the other down")
	}

	// No password or token in plain text in the database
	var bad int
	_ = db.QueryRow(context.Background(), "SELECT count(*) FROM accounts WHERE password_hash NOT LIKE '$argon2id$%' OR password_hash LIKE '%secret%'").Scan(&bad)
	if bad != 0 {
		t.Fatal("password stored wrong")
	}
	a.ask("POST", "/api/events", map[string]any{"events": []any{noteOf("event-0001", 0, "F", "", "miss", "")}}, 200)
	a.ask("PUT", "/api/progress", map[string]any{"version": 0, "data": map[string]any{"fans": 1}}, 200)
	a.ask("POST", "/api/account/delete", map[string]string{"password": "wrong12345"}, 403)
	a.ask("POST", "/api/account/delete", map[string]string{"password": "secret1234"}, 204)
	signedOut(a)
	for _, tab := range []string{"accounts", "logins", "progress", "events", "attempts", "notes"} {
		var n int
		if err := db.QueryRow(context.Background(), "SELECT count(*) FROM "+tab).Scan(&n); err != nil || n != 0 {
			t.Fatalf("%d left in %s (%v)", n, tab, err)
		}
	}
}

// The app moved to another address: the login goes along without the password, once, and only for a moment.
func TestLoginPass(t *testing.T) {
	api, _, join := prepare(t)
	old, moved, thief := join("1.1.1.1"), join("1.1.1.1"), join("2.2.2.2")
	old.ask("POST", "/api/login-pass", map[string]string{}, 401)
	old.ask("POST", "/api/account", map[string]string{"name": "mover", "password": "secret1234"}, 201)
	pass := old.ask("POST", "/api/login-pass", map[string]string{}, 200)["pass"]
	if n := moved.ask("POST", "/api/login-pass/use", map[string]any{"pass": pass, "device": "new"}, 200)["name"]; n != "mover" {
		t.Fatal(n)
	}
	if n := moved.ask("GET", "/api/me", nil, 200)["name"]; n != "mover" {
		t.Fatal(n)
	}
	thief.ask("POST", "/api/login-pass/use", map[string]any{"pass": pass}, 401)
	thief.ask("POST", "/api/login-pass/use", map[string]any{"pass": "made-up"}, 401)
	thief.ask("POST", "/api/login-pass/use", map[string]any{"pass": pass}, 403, "Origin", "https://evil-site.com")
	// Logging out here does not log the other address out: they are two logins.
	moved.ask("POST", "/api/sign-out", map[string]string{}, 204)
	if n := old.ask("GET", "/api/me", nil, 200)["name"]; n != "mover" {
		t.Fatal(n)
	}
	late := old.ask("POST", "/api/login-pass", map[string]string{}, 200)["pass"]
	for k, x := range api.passes.all {
		x.until = time.Now().Add(-time.Second)
		api.passes.all[k] = x
	}
	thief.ask("POST", "/api/login-pass/use", map[string]any{"pass": late}, 401)
}

func TestDefenses(t *testing.T) {
	api, _, join := prepare(t)
	api.byName.max = 10
	a := join("3.3.3.3")
	cred := map[string]string{"name": "someone", "password": "secret1234"}
	a.ask("POST", "/api/account", cred, 403, "Origin", "https://evil-site.com")
	a.ask("POST", "/api/account", cred, 415, "Content-Type", "text/plain")
	a.ask("POST", "/api/account", cred, 201, "Origin", "https://riffada.cabraljv.dev")
	a.ask("PUT", "/api/progress", map[string]any{"version": 0, "data": map[string]any{"x": strings.Repeat("a", maxProgress)}}, 413)
	// Brute force: by address and also by name, changing addresses
	for i := range 10 {
		join(fmt.Sprintf("9.9.9.%d", i)).ask("POST", "/api/sign-in", map[string]string{"name": "someone", "password": "wrong-guess"}, 401)
	}
	join("9.9.9.99").ask("POST", "/api/sign-in", cred, 429)
}

func TestEvents(t *testing.T) {
	_, db, join := prepare(t)
	a, b := join("4.4.4.4"), join("5.5.5.5")
	a.ask("POST", "/api/events", map[string]any{"events": []any{}}, 401)
	a.ask("POST", "/api/account", map[string]string{"name": "ana", "password": "secret1234"}, 201)
	b.ask("POST", "/api/account", map[string]string{"name": "bia", "password": "secret1234"}, 201)
	start := event("event-start", "attempt", map[string]any{"tid": "attempt-01", "style": "chords", "mode": "mic", "bpm": 84, "speed": 0.8, "bars": 32, "input": "Cube Baby", "cable": true, "latency": 0.03, "section": []int{2, 4}})
	finish := event("event-end01", "end", map[string]any{"tid": "attempt-01", "complete": true, "score": 0.8, "perfect": 8, "good": 0, "miss": 2, "streak": 5, "ms": 61000.4})
	batch := []any{start}
	for i := range 10 {
		v, heard := "perfect", ""
		if i%5 == 4 {
			v, heard = "miss", "Fm"
		}
		chord, previous := "F", "C"
		if i%2 == 1 {
			chord, previous = "C", "F"
		}
		batch = append(batch, noteOf(fmt.Sprintf("event-n%03d", i), i, chord, previous, v, heard))
	}
	batch = append(batch, finish,
		event("event-theo", "theory", map[string]any{"lesson": "t-major", "skill": "t-major#0", "right": true, "question": "zero \x00 here", "ms": 900}),
		event("event-futr", "screen", map[string]any{"t": time.Now().Add(72 * time.Hour).UnixMilli(), "ms": 5}),
		event("short", "screen", nil), map[string]any{"garbage": true}, event("event-badv", "note", map[string]any{"tid": "attempt-01", "v": "maybe"}))
	r := a.ask("POST", "/api/events", map[string]any{"events": batch}, 200)
	if r["received"] != 14.0 || len(r["rejected"].([]any)) != 3 {
		t.Fatal(r)
	}
	a.ask("POST", "/api/events", map[string]any{"events": batch}, 200) // sent again
	b.ask("POST", "/api/events", map[string]any{"events": batch[:3]}, 200)

	ctx := context.Background()
	var notes, events, future int
	var score float64
	var dur, lat int
	if err := db.QueryRow(ctx, `SELECT (SELECT count(*) FROM notes n JOIN accounts c ON c.id=n.account_id WHERE c.name='ana'), (SELECT count(*) FROM events e JOIN accounts c ON c.id=e.account_id WHERE c.name='ana'),
		(SELECT count(*) FROM events WHERE t > now()), t.score, t.duration_ms, t.latency_ms FROM attempts t JOIN accounts c ON c.id=t.account_id WHERE c.name='ana'`).Scan(&notes, &events, &future, &score, &dur, &lat); err != nil {
		t.Fatal(err)
	}
	if notes != 10 || events != 4 || future != 0 || score < 0.79 || dur != 61000 || lat != 30 {
		t.Fatal(notes, events, future, score, dur, lat)
	}
	list := a.ask("GET", "/api/skills", nil, 200)["text"].(string)
	var all []skill
	if err := json.Unmarshal([]byte(list), &all); err != nil {
		t.Fatal(err)
	}
	k := map[string]skill{}
	for _, h := range all {
		k[h.K] = h
	}
	if f := k["chord:F"]; f.N != 5 || f.Right != 4 || f.Recent != "11011" {
		t.Fatal(f)
	}
	if c := k["chord:C"]; c.N != 5 || c.Right != 4 || c.Recent != "11110" || c.Heard["Fm"] == 0 {
		t.Fatal(c)
	}
	if k["change:C>F"].N != 5 || k["rhythm:guitar"].N != 10 || k["theory:t-major#0"].Right != 1 {
		t.Fatal(k)
	}
	exported := a.ask("GET", "/api/export", nil, 200)["text"].(string)
	if n := strings.Count(exported, "\n"); n != 14 || strings.Contains(exported, "account_id") {
		t.Fatal(n)
	}
	many := make([]any, maxBatch+1)
	for i := range many {
		many[i] = start
	}
	a.ask("POST", "/api/events", map[string]any{"events": many}, 400)
}

// Cases found while reviewing the database: each one had already taken the API down or damaged data.
func TestMalformedEvents(t *testing.T) {
	_, db, join := prepare(t)
	a := join("8.8.8.8")
	a.ask("POST", "/api/account", map[string]string{"name": "malformed", "password": "secret1234"}, 201)
	send := func(extra map[string]any, es ...any) map[string]any {
		body := map[string]any{"events": es}
		for k, v := range extra {
			body[k] = v
		}
		return a.ask("POST", "/api/events", body, 200)
	}
	one := func(sql string, into ...any) {
		t.Helper()
		if err := db.QueryRow(context.Background(), sql).Scan(into...); err != nil {
			t.Fatal(err)
		}
	}
	// "end" before "attempt"
	send(nil, event("end-before-1", "end", map[string]any{"tid": "attempt-xx", "complete": true, "score": 0.5, "perfect": 1, "good": 0, "miss": 1, "streak": 1, "ms": 10}))
	send(nil, event("start-after1", "attempt", map[string]any{"tid": "attempt-xx", "style": "riff", "mode": "mic", "bpm": 100, "speed": 0.8, "bars": 2}))
	var complete bool
	var tempo float64
	one("SELECT complete, tempo FROM attempts WHERE speed = 0.8", &complete, &tempo)
	if !complete || tempo != 80 {
		t.Fatal(complete, tempo)
	}
	// The wrong type in a field must not take the summary down
	send(nil, event("theory-badt", "theory", map[string]any{"skill": "x#0", "right": "maybe"}))
	// Null character, giant number and a string that does not exist: only the culprit is left out
	r := send(nil, event("null-in-where", "screen", map[string]any{"where": map[string]any{"route": "a", "les\x00son": "b\x00"}}),
		event("end-gigantic", "end", map[string]any{"tid": "attempt-yy", "perfect": 3e9}),
		event("section-huge", "attempt", map[string]any{"tid": "attempt-zz", "section": []float64{3e9, 3e9}}),
		event("string-nine1", "note", map[string]any{"tid": "attempt-xx", "v": "perfect", "target": map[string]any{"notes": []any{map[string]any{"string": 9, "fret": 1, "finger": 1}}}}),
		event("note-at-end1", "screen", nil))
	if r["received"] != 3.0 {
		t.Fatal(r)
	}
	// Clock 2 h ahead: 5 misses and then 5 hits must stay in that order, and in the past
	var es []any
	base := time.Now().Add(2 * time.Hour)
	for i := range 10 {
		v := "miss"
		if i > 4 {
			v = "perfect"
		}
		n := noteOf(fmt.Sprintf("clock-now-%03d", i), i, "G", "", v, "")
		n["t"], n["tid"] = base.Add(time.Duration(i-10)*time.Second).UnixMilli(), "attempt-rr"
		es = append(es, n)
	}
	send(map[string]any{"now": base.UnixMilli()}, es...)
	var future int
	var order string
	one("SELECT count(*) FILTER (WHERE t > now()), string_agg(CASE WHEN ok THEN '1' ELSE '0' END, '' ORDER BY t, tid, i) FROM strikes WHERE skill = 'chord:G'", &future, &order)
	if future != 0 || order != "0000011111" {
		t.Fatal(future, order)
	}
	a.ask("GET", "/api/skills", nil, 200)
}

func TestProgress(t *testing.T) {
	_, _, join := prepare(t)
	a, b := join("6.6.6.6"), join("7.7.7.7")
	cred := map[string]string{"name": "duo", "password": "secret1234"}
	a.ask("POST", "/api/account", cred, 201)
	b.ask("POST", "/api/sign-in", cred, 200)
	if p := a.ask("GET", "/api/progress", nil, 200); p["version"] != 0.0 || p["data"] != nil {
		t.Fatal(p)
	}
	a.ask("PUT", "/api/progress", map[string]any{"version": 0, "data": map[string]any{"fans": 10}}, 200)
	// The other device has not read version 1: it gets what is stored, and does not overwrite it
	c := b.ask("PUT", "/api/progress", map[string]any{"version": 0, "data": map[string]any{"fans": 5}}, 409)
	if c["version"] != 1.0 || c["data"].(map[string]any)["fans"] != 10.0 {
		t.Fatal(c)
	}
	if v := b.ask("PUT", "/api/progress", map[string]any{"version": 1, "data": map[string]any{"fans": 15}}, 200)["version"]; v != 2.0 {
		t.Fatal(v)
	}
	a.ask("PUT", "/api/progress", map[string]any{"version": 1, "data": map[string]any{"fans": 11}}, 409)
	a.ask("PUT", "/api/progress", map[string]any{"version": 2, "data": []int{1}}, 400)
}

func (c client) list(route string) []map[string]any {
	c.t.Helper()
	r, err := c.http.Get(c.base + route)
	if err != nil {
		c.t.Fatal(err)
	}
	defer r.Body.Close()
	var l []map[string]any
	if err := json.NewDecoder(r.Body).Decode(&l); err != nil {
		c.t.Fatal(err)
	}
	return l
}

// The rule of what each event exercises exists in the app (strikes, in src/log/events.ts) and in the database view.
// Both tests read the same files: if one side changes alone, this one or tests/log.test.ts fails.
func TestSkillsMatchTheApp(t *testing.T) {
	_, _, join := prepare(t)
	a := join("6.6.6.6")
	a.ask("POST", "/api/account", map[string]string{"name": "parity", "password": "secret1234"}, 201)
	var events, want []map[string]any
	load(t, "testdata/strikes.json", &events)
	load(t, "testdata/skills.json", &want)
	t0 := time.Now().Add(-time.Minute).UnixMilli()
	for i, e := range events {
		e["t"] = t0 + int64(i)
	}
	if n := a.ask("POST", "/api/events", map[string]any{"now": time.Now().UnixMilli(), "events": events}, 200)["received"]; n != float64(len(events)) {
		t.Fatal("received:", n)
	}
	a.sameSkills(want)
}

func (c client) sameSkills(want []map[string]any) {
	c.t.Helper()
	got := c.list("/api/skills")
	for _, h := range got {
		delete(h, "first")
		delete(h, "last")
	}
	same(c.t, got, want)
}

// same compares two values by their JSON, so that the order of the keys and the kind of number do not matter.
func same(t *testing.T, got, want any) {
	t.Helper()
	x, _ := json.MarshalIndent(got, "", " ")
	y, _ := json.MarshalIndent(want, "", " ")
	if !bytes.Equal(x, y) {
		t.Fatalf("got:\n%s\nwant:\n%s", x, y)
	}
}

func load(t *testing.T, file string, v any) {
	t.Helper()
	b, err := os.ReadFile(file)
	if err != nil {
		t.Fatal(err)
	}
	if err := json.Unmarshal(b, v); err != nil {
		t.Fatal(err)
	}
}

func TestLimits(t *testing.T) {
	api, db, join := prepare(t)
	api.signUps.max = 12
	account := func(i int) map[string]string {
		return map[string]string{"name": fmt.Sprintf("account%d", i), "password": "secret1234"}
	}
	// A whole /64 is the same home
	for i := range 10 {
		join(fmt.Sprintf("2001:db8:1:1::%x", i+1)).ask("POST", "/api/account", account(i), 201)
	}
	join("2001:db8:1:1:ffff::1").ask("POST", "/api/account", account(10), 429)
	// A name already taken does not use up the turn of whoever wants to get in
	for range 5 {
		join("8.8.8.8").ask("POST", "/api/account", account(1), 409)
	}
	// Changing networks does not open endless accounts
	join("2001:db8:1:2::1").ask("POST", "/api/account", account(11), 201)
	join("2001:db8:1:3::1").ask("POST", "/api/account", account(12), 201)
	join("2001:db8:1:4::1").ask("POST", "/api/account", account(13), 429)
	// Wrong passwords from one place do not lock the owner out in another
	pest := join("3.3.3.3")
	for range 10 {
		pest.ask("POST", "/api/sign-in", map[string]string{"name": "account1", "password": "wrong12345"}, 401)
	}
	pest.ask("POST", "/api/sign-in", map[string]string{"name": "account1", "password": "wrong12345"}, 429)
	owner := join("4.4.4.4")
	owner.ask("POST", "/api/sign-in", account(1), 200)

	// The quota is for the whole account, not for the day
	batch := func(n int) map[string]any {
		return map[string]any{"events": []any{event(fmt.Sprintf("event-quota-%d", n), "screen", map[string]any{"x": strings.Repeat("a", 3000)})}}
	}
	api.quota = 7000
	owner.ask("POST", "/api/events", batch(1), 200)
	owner.ask("POST", "/api/events", batch(2), 200)
	if e := owner.ask("POST", "/api/events", batch(3), 507); e["error"] != "full" {
		t.Fatal(e)
	}
	// A giant event is left out without taking the batch down
	api.quota = 1 << 30
	r := owner.ask("POST", "/api/events", map[string]any{"events": []any{event("event-giant", "screen", map[string]any{"x": strings.Repeat("a", 30_000)}), event("event-normal", "screen", nil)}}, 200)
	if r["received"] != 1.0 {
		t.Fatal(r)
	}
	var n int
	_ = db.QueryRow(context.Background(), "SELECT count(*) FROM events").Scan(&n)
	if n != 3 {
		t.Fatal("events stored:", n)
	}
}

func TestDocument(t *testing.T) {
	for in, out := range map[string]string{
		`{}`: `{}`,
		` {"a" : [1, 2.50, {"b":null}, [], {}, true], "c":{"d":"x"} } `: `{"a":[1,2.5,{"b":null},[],{},true],"c":{"d":"x"}}`,
		`{"a\u0000b":"c\u0000d","e":"\ud800"}`:                          `{"ab":"cd","e":"\ufffd"}`,
		`[]`:                                                            "", `null`: "", `5`: "", ``: "", `{"a":1}{}`: "", `{"a":`: "",
		`{"a":` + strings.Repeat("[", 20) + strings.Repeat("]", 20) + `}`: "",
		`{"a":[` + strings.Repeat("{},", maxItems/2) + `{}]}`:             "",
	} {
		got, err := cleanDocument([]byte(in))
		if string(got) != out && strings.ReplaceAll(string(got), "\ufffd", `\ufffd`) != out || (err != nil) != (out == "") {
			t.Errorf("%.60s: %s %v", in, got, err)
		}
	}
}

func TestExportInPages(t *testing.T) {
	_, db, join := prepare(t)
	a := join("5.5.5.5")
	a.ask("POST", "/api/account", map[string]string{"name": "expo", "password": "secret1234"}, 201)
	a.ask("GET", "/api/export", nil, 204)
	// A long chord sheet must not be cut
	text := strings.Repeat("Am C D F\n", 2000)
	a.ask("PUT", "/api/progress", map[string]any{"version": 0, "data": map[string]any{"songs": []any{map[string]any{"text": text}}}}, 200)
	ctx := context.Background()
	for _, sql := range []string{
		`INSERT INTO events (account_id, id, type, version, t, session, route, data) SELECT id, 'event-' || g, 'screen', 1, now(), 'session-0001', 'a', '{}' FROM accounts, generate_series(1, 1203) g`,
		`INSERT INTO notes (account_id, tid, i, t, bar, beat, bpm, version, listening, strings, frets, fingers, verdict, mode) SELECT id, 'attempt-' || g % 7, g, now(), 0, 0, 80, 1, true, '{1}', '{1}', '{1}', 'perfect', 'mic' FROM accounts, generate_series(1, 1001) g`,
	} {
		if _, err := db.Exec(ctx, sql); err != nil {
			t.Fatal(err)
		}
	}
	lines := strings.Split(strings.TrimSpace(a.ask("GET", "/api/export", nil, 200)["text"].(string)), "\n")
	seen := map[string]bool{}
	for _, l := range lines {
		seen[l] = true
	}
	if len(lines) != 1203+1001+1 || len(seen) != len(lines) {
		t.Fatal(len(lines), len(seen))
	}
	var finish struct {
		Table string
		Data  struct{ Songs []struct{ Text string } }
	}
	if err := json.Unmarshal([]byte(lines[len(lines)-1]), &finish); err != nil || finish.Table != "progress" || finish.Data.Songs[0].Text != text {
		t.Fatal("progress at the end of the file:", err)
	}
}

// What comes in small must not go out giant.
func TestNumbersDoNotSwell(t *testing.T) {
	_, _, join := prepare(t)
	a := join("7.7.7.7")
	a.ask("POST", "/api/account", map[string]string{"name": "numbers", "password": "secret1234"}, 201)
	raw := func(s string) json.RawMessage { return json.RawMessage(s) }
	a.ask("PUT", "/api/progress", map[string]any{"version": 0, "data": raw(`{"a":[` + strings.Repeat("1e131000,", 18) + `1]}`)}, 400)
	a.ask("PUT", "/api/progress", map[string]any{"version": 0, "data": raw(`{"a":[` + strings.Repeat("1e14,", 2000) + `1]}`)}, 200)
	if n := len(a.ask("GET", "/api/progress", nil, 200)["data"].(map[string]any)["a"].([]any)); n != 2001 {
		t.Fatal(n)
	}
	e := event("event-swollen", "screen", map[string]any{"x": raw("[" + strings.Repeat("1e300,", 2000) + "1]")})
	e["where"] = map[string]any{"route": "practice", "n": raw("1e300")}
	a.ask("POST", "/api/events", map[string]any{"events": []any{e}}, 200)
	if n := len(a.ask("GET", "/api/export", nil, 200)["text"].(string)); n > 50_000 {
		t.Fatal("exported", n, "bytes")
	}
}

func TestRecordings(t *testing.T) {
	a, db, join := prepare(t)
	a.recordings = t.TempDir()
	if err := os.WriteFile(filepath.Join(a.recordings, "zombie.opus"), []byte("sound"), 0o644); err != nil {
		t.Fatal(err)
	}
	c := join("203.0.113.70")
	c.ask("GET", "/api/recordings/zombie.opus", nil, 401)
	c.ask("POST", "/api/account", map[string]any{"name": "listener", "password": "a long password"}, 201)
	c.ask("GET", "/api/recordings/zombie.opus", nil, 403)
	if _, err := db.Exec(context.Background(), "UPDATE accounts SET hears_recordings = true WHERE name = 'listener'"); err != nil {
		t.Fatal(err)
	}
	if m := c.ask("GET", "/api/recordings/zombie.opus", nil, 200); m["text"] != "sound" {
		t.Fatalf("got %v", m)
	}
	for _, name := range []string{"other.opus", "..%2Fzombie.opus", "zombie.txt"} {
		c.ask("GET", "/api/recordings/"+name, nil, 404)
	}
}

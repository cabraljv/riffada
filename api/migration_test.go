package main

import (
	"context"
	"encoding/json"
	"testing"

	"github.com/jackc/pgx/v5/pgxpool"
)

// How the API stored events before everything was renamed to English. Only this test still writes in that shape.
const (
	oldEvents = `INSERT INTO eventos (conta_id, id, tipo, versao, t, sessao, rota, contexto, dados)
		SELECT $1, e ->> 'eid', e ->> 'tipo', 1, to_timestamp(coalesce((e ->> 't')::float8 / 1000, 1.79e9 + n)), e ->> 'sid', coalesce(e -> 'em' ->> 'rota', ''),
			(e -> 'em') - 'rota', e - '{eid,tipo,versao,t,sid,em}'::text[]
		FROM jsonb_array_elements($2::jsonb) WITH ORDINALITY AS x (e, n) WHERE e ->> 'tipo' <> 'nota'`
	oldNotes = `INSERT INTO notas (conta_id, tid, i, t, compasso, tempo, acorde, anterior, cordas, casas, dedos, tecnica, palhetada, veredito, motivo, soou, desvio_ms, bpm, modo, ouvindo, versao, deslize_corda, deslize)
		SELECT $1, e ->> 'tid', (e ->> 'i')::int, to_timestamp(coalesce((e ->> 't')::float8 / 1000, 1.79e9 + n)), (e ->> 'compasso')::int, (e ->> 'tempo')::float8, e -> 'alvo' ->> 'acorde', e ->> 'anterior',
			ARRAY(SELECT 6 - (a ->> 'corda')::int FROM jsonb_array_elements(e -> 'alvo' -> 'notas') WITH ORDINALITY AS y (a, o) ORDER BY o),
			ARRAY(SELECT (a ->> 'casa')::int FROM jsonb_array_elements(e -> 'alvo' -> 'notas') WITH ORDINALITY AS y (a, o) ORDER BY o),
			ARRAY(SELECT (a ->> 'dedo')::int FROM jsonb_array_elements(e -> 'alvo' -> 'notas') WITH ORDINALITY AS y (a, o) ORDER BY o),
			e -> 'alvo' ->> 'tecnica', e -> 'alvo' ->> 'palhetada', e ->> 'v', e ->> 'motivo', e ->> 'soou', round((e ->> 'desvio')::float8)::int, (e ->> 'bpm')::float8, e ->> 'modo', (e ->> 'ouvindo')::boolean, 1,
			(e -> 'deslize' ->> 'corda')::int, e -> 'deslize' ->> 'como'
		FROM jsonb_array_elements($2::jsonb) WITH ORDINALITY AS x (e, n) WHERE e ->> 'tipo' = 'nota'`
	oldAttempts = `INSERT INTO tentativas (conta_id, tid, t, sessao, rota, contexto, estilo, modo, bpm, velocidade, compassos, trecho_de, trecho_ate, cabo, entrada, latencia_ms, completa, nota)
		SELECT $1, e ->> 'tid', to_timestamp((e ->> 't')::float8 / 1000), e ->> 'sid', e -> 'em' ->> 'rota', (e -> 'em') - 'rota', e ->> 'estilo', e ->> 'modo', (e ->> 'bpm')::float8, (e ->> 'velocidade')::float8,
			(e ->> 'compassos')::int, (e -> 'trecho' ->> 0)::int, (e -> 'trecho' ->> 1)::int, (e ->> 'cabo')::boolean, e ->> 'entrada', 20, true, 0.75
		FROM jsonb_array_elements($2::jsonb) AS x (e) WHERE e ->> 'tipo' = 'tentativa'`

	// The rows as the app would have sent them, to compare with the conversion the app does on its side.
	newEvents = `SELECT jsonb_agg(data || jsonb_build_object('eid', id, 'type', type, 'version', version, 'sid', session, 'where', context || jsonb_build_object('route', route)) ORDER BY id)
		FROM events WHERE account_id = $1`
	newNotes = `SELECT jsonb_agg(jsonb_build_object('tid', tid, 'i', i, 'chord', chord, 'previous', previous, 'v', verdict, 'reason', reason, 'heard', heard, 'mode', mode, 'version', version, 'slip', slip) ORDER BY tid, i)
		FROM notes WHERE account_id = $1`
	wantEvents = `SELECT jsonb_agg(e - 't' ORDER BY e ->> 'eid') FROM jsonb_array_elements($1::jsonb) AS x (e) WHERE e ->> 'type' <> 'note'`
	wantNotes  = `SELECT jsonb_agg(jsonb_build_object('tid', e -> 'tid', 'i', e -> 'i', 'chord', e -> 'target' -> 'chord', 'previous', e -> 'previous', 'v', e -> 'v', 'reason', e -> 'reason', 'heard', e -> 'heard',
			'mode', e -> 'mode', 'version', e -> 'version', 'slip', e -> 'slip' -> 'how') ORDER BY e ->> 'tid', (e ->> 'i')::int)
		FROM jsonb_array_elements($1::jsonb) AS x (e) WHERE e ->> 'type' = 'note'`
)

// A database from before the rename, with the files up to 0003 applied under their old folder name.
func oldDatabase(t *testing.T, db *pgxpool.Pool) {
	t.Helper()
	ctx := context.Background()
	if _, err := db.Exec(ctx, "CREATE TABLE migracoes (nome text PRIMARY KEY, aplicada_em timestamptz NOT NULL DEFAULT now())"); err != nil {
		t.Fatal(err)
	}
	for _, name := range []string{"0001_inicio.sql", "0002_deslize.sql", "0003_gravacoes.sql"} {
		sql, err := migrations.ReadFile("migrations/" + name)
		if err != nil {
			t.Fatal(err)
		}
		if _, err := db.Exec(ctx, string(sql)); err != nil {
			t.Fatal(name, err)
		}
		if _, err := db.Exec(ctx, "INSERT INTO migracoes (nome) VALUES ($1)", "migracoes/"+name); err != nil {
			t.Fatal(err)
		}
	}
}

// The history of who already used the app has to come out of the migration whole, and with the same words the app
// uses when it converts what is in the browser (tests/old-data.test.ts reads the same files).
func TestOldDatabase(t *testing.T) {
	ctx := context.Background()
	var log struct{ Eventos json.RawMessage }
	load(t, "../tests/fixtures/old-log.json", &log)
	var strikes, upgraded json.RawMessage
	load(t, "testdata/old-events.json", &strikes)
	load(t, "testdata/events-upgraded.json", &upgraded)

	var one, two string
	hash, err := (&API{hashes: make(queue, 1)}).hashPassword(ctx, "secret1234")
	if err != nil {
		t.Fatal(err)
	}
	_, db, join := prepareFrom(t, func(db *pgxpool.Pool) {
		oldDatabase(t, db)
		for name, id := range map[string]*string{"one": &one, "two": &two} {
			if err := db.QueryRow(ctx, "INSERT INTO contas (nome, senha_hash, ouve_gravacoes, enviado) VALUES ($1, $2, true, 123) RETURNING id", name, hash).Scan(id); err != nil {
				t.Fatal(err)
			}
		}
		if _, err := db.Exec(ctx, `INSERT INTO progresso (conta_id, versao, dados) VALUES ($1, 7, '{"v": 1, "fas": 1200}')`, one); err != nil {
			t.Fatal(err)
		}
		for _, x := range []struct {
			account string
			events  json.RawMessage
		}{{one, log.Eventos}, {two, strikes}} {
			for _, sql := range []string{oldEvents, oldNotes, oldAttempts} {
				if _, err := db.Exec(ctx, sql, x.account, string(x.events)); err != nil {
					t.Fatal(err)
				}
			}
		}
	})

	get := func(sql string, arg any) (v any) {
		t.Helper()
		if err := db.QueryRow(ctx, sql, arg).Scan(&v); err != nil {
			t.Fatal(err)
		}
		return v
	}
	same(t, get(newEvents, one), get(wantEvents, string(upgraded)))
	same(t, get(newNotes, one), get(wantNotes, string(upgraded)))
	same(t, get("SELECT jsonb_build_object('style', style, 'mode', mode, 'route', route, 'complete', complete, 'score', score) FROM attempts WHERE account_id = $1", one),
		map[string]any{"style": "chords", "mode": "mic", "route": "practice/cards/focus", "complete": true, "score": 0.75})

	// The person logs in with the same password, and the document stays as it was: the app converts it when it reads it.
	a := join("1.2.3.4")
	a.ask("POST", "/api/sign-in", map[string]string{"name": "one", "password": "secret1234"}, 200)
	if p := a.ask("GET", "/api/progress", nil, 200); p["version"] != 7.0 || p["data"].(map[string]any)["fas"] != 1200.0 {
		t.Fatal(p)
	}
	var want []map[string]any
	load(t, "testdata/skills.json", &want)
	b := join("1.2.3.5")
	b.ask("POST", "/api/sign-in", map[string]string{"name": "two", "password": "secret1234"}, 200)
	b.sameSkills(want)
}

// A tab left open with the old app must not lose anything nor be logged out.
func TestOldTab(t *testing.T) {
	_, _, join := prepare(t)
	a := join("1.2.3.4")
	for _, route := range []string{"conta", "entrar", "eventos"} {
		if m := a.ask("POST", "/api/"+route, map[string]any{}, 426); m["erro"] != "versao" || m["texto"] == nil {
			t.Fatal(m)
		}
	}
	a.ask("PUT", "/api/progresso", map[string]any{}, 426)
	a.ask("GET", "/api/eu", nil, 426)
	a.ask("GET", "/api/gravacoes/zombie.opus", nil, 426)
}

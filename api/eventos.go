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
	loteMax    = 500
	eventosDia = 200_000
	bytesDia   = 64 << 20
)

var formatoID = regexp.MustCompile(`^[A-Za-z0-9_-]{8,40}$`)

// cabecalho é o que todo evento tem. O resto depende do tipo (src/log/eventos.ts).
type cabecalho struct {
	Eid    string         `json:"eid"`
	Tipo   string         `json:"tipo"`
	Versao int            `json:"versao"`
	T      float64        `json:"t"`
	Sid    string         `json:"sid"`
	Em     map[string]any `json:"em"`
}

type nota struct {
	Tid      string  `json:"tid"`
	I        int     `json:"i"`
	Tempo    float64 `json:"tempo"`
	Compasso int     `json:"compasso"`
	Alvo     struct {
		Acorde string `json:"acorde"`
		Notas  []struct {
			Corda int `json:"corda"`
			Casa  int `json:"casa"`
			Dedo  int `json:"dedo"`
		} `json:"notas"`
		Tecnica   string `json:"tecnica"`
		Palhetada string `json:"palhetada"`
	} `json:"alvo"`
	Anterior string   `json:"anterior"`
	V        string   `json:"v"`
	Motivo   string   `json:"motivo"`
	Soou     string   `json:"soou"`
	Desvio   *float64 `json:"desvio"`
	Bpm      float64  `json:"bpm"`
	Modo     string   `json:"modo"`
	Ouvindo  bool     `json:"ouvindo"`
}

type tentativa struct {
	Tid        string  `json:"tid"`
	Estilo     string  `json:"estilo"`
	Modo       string  `json:"modo"`
	Bpm        float64 `json:"bpm"`
	Velocidade float64 `json:"velocidade"`
	Compassos  float64 `json:"compassos"`
	Trecho     []int   `json:"trecho"`
	Cabo       bool    `json:"cabo"`
	Entrada    string  `json:"entrada"`
	Latencia   float64 `json:"latencia"`
}

type fim struct {
	Tid       string   `json:"tid"`
	Completa  bool     `json:"completa"`
	Nota      *float64 `json:"nota"`
	Otimo     int      `json:"otimo"`
	Bom       int      `json:"bom"`
	Erro      int      `json:"erro"`
	Sequencia int      `json:"sequencia"`
	Ms        float64  `json:"ms"`
}

func nulo(s string, n int) *string {
	if s == "" {
		return nil
	}
	s = cortar(s, n)
	return &s
}

// inteiro traz um número do navegador para dentro do que a coluna aguenta.
func inteiro(v, min, max float64) int {
	if math.IsNaN(v) {
		return int(min)
	}
	return int(math.Round(math.Max(min, math.Min(max, v))))
}

func (a *API) receberEventos(w http.ResponseWriter, r *http.Request, c Conta) error {
	var p struct {
		// Agora é a hora no relógio do aparelho, em milissegundos.
		Agora   float64           `json:"agora"`
		Eventos []json.RawMessage `json:"eventos"`
	}
	if err := ler(w, r, 2<<20, &p); err != nil {
		return err
	}
	if len(p.Eventos) == 0 || len(p.Eventos) > loteMax {
		return falha{http.StatusBadRequest, "lote", "Mande de 1 a 500 eventos por vez."}
	}
	bytes := 0
	for _, bruto := range p.Eventos {
		bytes += len(bruto)
	}
	if err := errors.Join(a.volume.passaN(c.ID, len(p.Eventos)), a.peso.passaN(c.ID, bytes)); err != nil {
		return err
	}
	recusados := []string{}
	agora := time.Now()
	acerto := acertoDoRelogio(p.Eventos, p.Agora, agora)
	lote := &pgx.Batch{}
	validos := map[string]json.RawMessage{}
	for _, bruto := range p.Eventos {
		// Um evento torto não derruba os outros: o app precisa poder esvaziar a fila.
		if id, ok := enfileirar(lote, c.ID, bruto, agora, acerto); ok {
			validos[id] = bruto
		} else {
			recusados = append(recusados, id)
		}
	}
	err := a.gravarLote(r.Context(), lote)
	if dadoInvalido(err) {
		// Passou pela conferência e o banco recusou: grava um por um e deixa só o culpado de fora.
		err = nil
		for id, bruto := range validos {
			um := &pgx.Batch{}
			enfileirar(um, c.ID, bruto, agora, acerto)
			if e := a.gravarLote(r.Context(), um); dadoInvalido(e) {
				slog.Warn("evento recusado pelo banco", "erro", e)
				recusados = append(recusados, id)
			} else if e != nil {
				err = e
				break
			}
		}
	}
	if err != nil {
		return err
	}
	responder(w, http.StatusOK, map[string]any{"recebidos": len(p.Eventos) - len(recusados), "recusados": recusados})
	return nil
}

func (a *API) gravarLote(ctx context.Context, lote *pgx.Batch) error {
	return pgx.BeginFunc(ctx, a.db, func(tx pgx.Tx) error { return tx.SendBatch(ctx, lote).Close() })
}

// dadoInvalido separa "este valor não cabe" (classes 22 e 23 do Postgres) de banco fora do ar.
func dadoInvalido(err error) bool {
	var pg *pgconn.PgError
	return errors.As(err, &pg) && (strings.HasPrefix(pg.Code, "22") || strings.HasPrefix(pg.Code, "23"))
}

// acertoDoRelogio diz quanto somar ao horário de cada evento do lote. O aparelho manda a hora dele, e a
// diferença para a do servidor vale para todos: assim a ordem das notas não muda. Se ainda sobrar evento
// no futuro (o relógio foi corrigido no meio), o lote inteiro anda para trás o que faltar.
func acertoDoRelogio(eventos []json.RawMessage, agoraDele float64, agora time.Time) time.Duration {
	var acerto time.Duration
	if agoraDele > 1.6e12 && agoraDele < 4e12 {
		if d := agora.Sub(time.UnixMilli(int64(agoraDele))); d.Abs() > 2*time.Minute {
			acerto = d
		}
	}
	var sobra time.Duration
	for _, bruto := range eventos {
		var h struct {
			T float64 `json:"t"`
		}
		if json.Unmarshal(bruto, &h) == nil && h.T < 4e12 {
			sobra = max(sobra, time.UnixMilli(int64(h.T)).Add(acerto).Sub(agora))
		}
	}
	return acerto - sobra
}

func enfileirar(lote *pgx.Batch, conta string, bruto json.RawMessage, agora time.Time, acerto time.Duration) (string, bool) {
	var h cabecalho
	if json.Unmarshal(bruto, &h) != nil || !formatoID.MatchString(h.Eid) || !formatoID.MatchString(h.Sid) || h.Tipo == "" || len(h.Tipo) > 24 || h.Versao < 1 || h.Versao > 1000 {
		return cortar(h.Eid, 40), false
	}
	t := time.UnixMilli(int64(h.T)).Add(acerto)
	if h.T < 1.6e12 || math.IsNaN(h.T) {
		return h.Eid, false
	}
	if t.After(agora) {
		t = agora
	}
	rota, _ := h.Em["rota"].(string)
	rota = cortar(rota, 200)
	delete(h.Em, "rota")
	if h.Em == nil {
		h.Em = map[string]any{}
	}
	contexto, err := json.Marshal(semNulo(h.Em))
	if err != nil || len(contexto) > 2000 {
		return h.Eid, false
	}

	if h.Tipo == "nota" {
		var n nota
		if json.Unmarshal(bruto, &n) != nil || !formatoID.MatchString(n.Tid) || len(n.Alvo.Notas) > 6 {
			return h.Eid, false
		}
		if n.V != "otimo" && n.V != "bom" && n.V != "erro" {
			return h.Eid, false
		}
		cordas, casas, dedos := []int16{}, []int16{}, []int16{}
		for _, x := range n.Alvo.Notas {
			if x.Corda < 0 || x.Corda > 5 || x.Casa < 0 || x.Casa > 36 || x.Dedo < 0 || x.Dedo > 4 {
				return h.Eid, false
			}
			// No app a corda 0 é o Mi grave; aqui vale o número que o guitarrista usa.
			cordas, casas, dedos = append(cordas, int16(6-x.Corda)), append(casas, int16(x.Casa)), append(dedos, int16(x.Dedo))
		}
		var desvio *int
		if n.Desvio != nil {
			d := inteiro(*n.Desvio, -5000, 5000)
			desvio = &d
		}
		lote.Queue(`INSERT INTO notas (conta_id, tid, i, t, compasso, tempo, acorde, anterior, cordas, casas, dedos, tecnica, palhetada, veredito, motivo, soou, desvio_ms, bpm, modo, ouvindo, versao)
			VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21) ON CONFLICT DO NOTHING`,
			conta, n.Tid, inteiro(float64(n.I), 0, 1e6), t, inteiro(float64(n.Compasso), 0, 1e6), n.Tempo, nulo(n.Alvo.Acorde, 24), nulo(n.Anterior, 24), cordas, casas, dedos,
			nulo(n.Alvo.Tecnica, 12), nulo(n.Alvo.Palhetada, 4), n.V, nulo(n.Motivo, 16), nulo(n.Soou, 24), desvio, n.Bpm, cortar(n.Modo, 16), n.Ouvindo, h.Versao)
		return h.Eid, true
	}

	// O que sobra do evento, sem repetir o que já virou coluna.
	var dados map[string]any
	if json.Unmarshal(bruto, &dados) != nil {
		return h.Eid, false
	}
	for _, k := range []string{"eid", "tipo", "versao", "t", "sid", "em"} {
		delete(dados, k)
	}
	limpo, err := json.Marshal(semNulo(dados))
	if err != nil || len(limpo) > 16_000 {
		return h.Eid, false
	}
	switch h.Tipo {
	case "tentativa":
		var x tentativa
		if json.Unmarshal(bruto, &x) != nil || !formatoID.MatchString(x.Tid) {
			return h.Eid, false
		}
		var de, ate *int
		if len(x.Trecho) == 2 {
			d, a := inteiro(float64(x.Trecho[0]), 0, 1e6), inteiro(float64(x.Trecho[1]), 0, 1e6)
			de, ate = &d, &a
		}
		lote.Queue(`INSERT INTO tentativas (conta_id, tid, t, sessao, rota, contexto, estilo, modo, bpm, velocidade, compassos, trecho_de, trecho_ate, cabo, entrada, latencia_ms)
			VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) ON CONFLICT DO NOTHING`,
			conta, x.Tid, t, h.Sid, rota, contexto, cortar(x.Estilo, 16), cortar(x.Modo, 16), x.Bpm, x.Velocidade, inteiro(x.Compassos, 0, 1e6), de, ate, x.Cabo, cortar(x.Entrada, 120), inteiro(x.Latencia*1000, 0, 10000))
	case "fim":
		var x fim
		if json.Unmarshal(bruto, &x) != nil || !formatoID.MatchString(x.Tid) || max(x.Otimo, x.Bom, x.Erro, x.Sequencia) > 1e6 || min(x.Otimo, x.Bom, x.Erro, x.Sequencia) < 0 {
			return h.Eid, false
		}
	}
	lote.Queue(`INSERT INTO eventos (conta_id, id, tipo, versao, t, sessao, rota, contexto, dados) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT DO NOTHING`,
		conta, h.Eid, h.Tipo, h.Versao, t, h.Sid, rota, contexto, limpo)
	if h.Tipo == "tentativa" || h.Tipo == "fim" {
		lote.Queue(completar, conta, dados["tid"])
	}
	return h.Eid, true
}

// completar fecha a tentativa com o evento "fim", chegue ele antes ou depois.
const completar = `UPDATE tentativas a SET completa = (f.dados ->> 'completa')::boolean, nota = (f.dados ->> 'nota')::float8,
	otimo = (f.dados ->> 'otimo')::int, bom = (f.dados ->> 'bom')::int, erro = (f.dados ->> 'erro')::int,
	sequencia = (f.dados ->> 'sequencia')::int, duracao_ms = least(greatest(round((f.dados ->> 'ms')::numeric), 0), 1e9)::int
	FROM eventos f
	WHERE a.conta_id = $1 AND a.tid = $2 AND a.completa IS NULL AND f.conta_id = a.conta_id AND f.tid = a.tid AND f.tipo = 'fim'`

// semNulo tira o caractere que o Postgres não aceita em jsonb.
func semNulo(v any) any {
	switch x := v.(type) {
	case string:
		return cortar(x, 4000)
	case []any:
		for i := range x {
			x[i] = semNulo(x[i])
		}
	case map[string]any:
		limpo := make(map[string]any, len(x))
		for k, y := range x {
			limpo[cortar(k, 200)] = semNulo(y)
		}
		return limpo
	}
	return v
}

type habilidade struct {
	K        string  `json:"k"`
	N        int     `json:"n"`
	Certas   int     `json:"certas"`
	Quase    int     `json:"quase"`
	Ultimas  string  `json:"ultimas"`
	Soou     *string `json:"soou,omitempty"`
	Desvio   float64 `json:"desvio"`
	Primeira int64   `json:"primeira"`
	Ultima   int64   `json:"ultima"`
}

// habilidades resume o acerto por acorde, troca, casa, técnica, ritmo e teoria, juntando todos os aparelhos.
func (a *API) habilidades(w http.ResponseWriter, r *http.Request, c Conta) error {
	// Lê o histórico inteiro da conta: uma por vez, para não prender todas as conexões do banco.
	select {
	case a.resumos <- struct{}{}:
		defer func() { <-a.resumos }()
	case <-r.Context().Done():
		return r.Context().Err()
	}
	linhas, err := a.db.Query(r.Context(), `
		SELECT habilidade AS k, count(*)::int AS n, count(*) FILTER (WHERE ok)::int AS certas, count(*) FILTER (WHERE quase)::int AS quase,
			string_agg(CASE WHEN ok THEN '1' ELSE '0' END, '' ORDER BY t, tid, i) FILTER (WHERE pos <= 30) AS ultimas,
			mode() WITHIN GROUP (ORDER BY soou) FILTER (WHERE NOT ok AND soou IS NOT NULL) AS soou,
			coalesce(avg(desvio_ms), 0)::float8 AS desvio,
			(extract(epoch FROM min(t)) * 1000)::bigint AS primeira, (extract(epoch FROM max(t)) * 1000)::bigint AS ultima
		FROM (SELECT *, row_number() OVER (PARTITION BY habilidade ORDER BY t DESC, tid DESC, i DESC) AS pos FROM golpes WHERE conta_id = $1) g
		GROUP BY habilidade ORDER BY habilidade`, c.ID)
	if err != nil {
		return err
	}
	lista, err := pgx.CollectRows(linhas, pgx.RowToStructByPos[habilidade])
	if err != nil {
		return err
	}
	if lista == nil {
		lista = []habilidade{}
	}
	responder(w, http.StatusOK, lista)
	return nil
}

// exportar entrega tudo que há da conta, uma linha de JSON por registro.
func (a *API) exportar(w http.ResponseWriter, r *http.Request, c Conta) error {
	linhas, err := a.db.Query(r.Context(), `
		SELECT to_jsonb(e) - 'conta_id' || '{"tabela":"eventos"}' FROM eventos e WHERE conta_id = $1
		UNION ALL SELECT to_jsonb(n) - 'conta_id' || '{"tabela":"notas"}' FROM notas n WHERE conta_id = $1
		UNION ALL SELECT to_jsonb(p) - 'conta_id' || '{"tabela":"progresso"}' FROM progresso p WHERE conta_id = $1`, c.ID)
	if err != nil {
		return err
	}
	defer linhas.Close()
	w.Header().Set("Content-Type", "application/x-ndjson; charset=utf-8")
	w.Header().Set("Content-Disposition", `attachment; filename="treino.jsonl"`)
	for linhas.Next() {
		var linha []byte
		if err := linhas.Scan(&linha); err != nil {
			return nil // o cabeçalho já foi: só resta interromper
		}
		if _, err := w.Write(append(linha, '\n')); err != nil {
			return nil
		}
	}
	return nil
}

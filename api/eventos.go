package main

import (
	"encoding/json"
	"math"
	"net/http"
	"regexp"
	"time"

	"github.com/jackc/pgx/v5"
)

const (
	loteMax    = 500
	eventosDia = 200_000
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
		Eventos []json.RawMessage `json:"eventos"`
	}
	if err := ler(w, r, 2<<20, &p); err != nil {
		return err
	}
	if len(p.Eventos) == 0 || len(p.Eventos) > loteMax {
		return falha{http.StatusBadRequest, "lote", "Mande de 1 a 500 eventos por vez."}
	}
	if err := a.volume.passaN(c.ID, len(p.Eventos)); err != nil {
		return err
	}
	lote := &pgx.Batch{}
	recusados := []string{}
	agora := time.Now()
	for _, bruto := range p.Eventos {
		// Um evento torto não derruba os outros: o app precisa poder esvaziar a fila.
		if id, ok := enfileirar(lote, c.ID, bruto, agora); !ok {
			recusados = append(recusados, id)
		}
	}
	err := pgx.BeginFunc(r.Context(), a.db, func(tx pgx.Tx) error {
		return tx.SendBatch(r.Context(), lote).Close()
	})
	if err != nil {
		return err
	}
	responder(w, http.StatusOK, map[string]any{"recebidos": len(p.Eventos) - len(recusados), "recusados": recusados})
	return nil
}

func enfileirar(lote *pgx.Batch, conta string, bruto json.RawMessage, agora time.Time) (string, bool) {
	var h cabecalho
	if json.Unmarshal(bruto, &h) != nil || !formatoID.MatchString(h.Eid) || !formatoID.MatchString(h.Sid) || h.Tipo == "" || len(h.Tipo) > 24 || h.Versao < 1 || h.Versao > 1000 {
		return cortar(h.Eid, 40), false
	}
	// Relógio do aparelho adiantado não pode criar treino no futuro.
	t := time.UnixMilli(int64(h.T))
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
	contexto, err := json.Marshal(h.Em)
	if err != nil || len(contexto) > 2000 {
		return h.Eid, false
	}

	if h.Tipo == "nota" {
		var n nota
		if json.Unmarshal(bruto, &n) != nil || !formatoID.MatchString(n.Tid) || len(n.Alvo.Notas) > 12 {
			return h.Eid, false
		}
		if n.V != "otimo" && n.V != "bom" && n.V != "erro" {
			return h.Eid, false
		}
		cordas, casas, dedos := []int16{}, []int16{}, []int16{}
		for _, x := range n.Alvo.Notas {
			if x.Corda < 0 || x.Corda > 11 || x.Casa < 0 || x.Casa > 36 || x.Dedo < 0 || x.Dedo > 4 {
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
		lote.Queue(`INSERT INTO notas (conta_id, id, tid, i, t, compasso, tempo, acorde, anterior, cordas, casas, dedos, tecnica, palhetada, veredito, motivo, soou, desvio_ms, bpm, modo, ouvindo, versao)
			VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22) ON CONFLICT DO NOTHING`,
			conta, h.Eid, n.Tid, inteiro(float64(n.I), 0, 1e6), t, inteiro(float64(n.Compasso), 0, 1e6), n.Tempo, nulo(n.Alvo.Acorde, 24), nulo(n.Anterior, 24), cordas, casas, dedos,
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
			de, ate = &x.Trecho[0], &x.Trecho[1]
		}
		lote.Queue(`INSERT INTO tentativas (conta_id, tid, t, sessao, rota, contexto, estilo, modo, bpm, velocidade, compassos, trecho_de, trecho_ate, cabo, entrada, latencia_ms)
			VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) ON CONFLICT DO NOTHING`,
			conta, x.Tid, t, h.Sid, rota, contexto, cortar(x.Estilo, 16), cortar(x.Modo, 16), x.Bpm, x.Velocidade, inteiro(x.Compassos, 0, 1e6), de, ate, x.Cabo, cortar(x.Entrada, 120), inteiro(x.Latencia*1000, 0, 10000))
	case "fim":
		var x fim
		if json.Unmarshal(bruto, &x) != nil || !formatoID.MatchString(x.Tid) {
			return h.Eid, false
		}
		lote.Queue(`UPDATE tentativas SET completa=$3, nota=$4, otimo=$5, bom=$6, erro=$7, sequencia=$8, duracao_ms=$9 WHERE conta_id=$1 AND tid=$2 AND completa IS NULL`,
			conta, x.Tid, x.Completa, x.Nota, x.Otimo, x.Bom, x.Erro, x.Sequencia, inteiro(x.Ms, 0, 1e9))
	}
	lote.Queue(`INSERT INTO eventos (conta_id, id, tipo, versao, t, sessao, rota, contexto, dados) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT DO NOTHING`,
		conta, h.Eid, h.Tipo, h.Versao, t, h.Sid, rota, contexto, limpo)
	return h.Eid, true
}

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
		for k, y := range x {
			x[k] = semNulo(y)
		}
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
	linhas, err := a.db.Query(r.Context(), `
		SELECT habilidade AS k, count(*)::int AS n, count(*) FILTER (WHERE ok)::int AS certas, count(*) FILTER (WHERE quase)::int AS quase,
			string_agg(CASE WHEN ok THEN '1' ELSE '0' END, '' ORDER BY t) FILTER (WHERE pos <= 30) AS ultimas,
			mode() WITHIN GROUP (ORDER BY soou) FILTER (WHERE NOT ok AND soou IS NOT NULL) AS soou,
			coalesce(avg(desvio_ms), 0)::float8 AS desvio,
			(extract(epoch FROM min(t)) * 1000)::bigint AS primeira, (extract(epoch FROM max(t)) * 1000)::bigint AS ultima
		FROM (SELECT *, row_number() OVER (PARTITION BY habilidade ORDER BY t DESC) AS pos FROM golpes WHERE conta_id = $1) g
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

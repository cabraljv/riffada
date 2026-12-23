package main

import (
	"encoding/json"
	"net/http"
	"time"

	"github.com/jackc/pgx/v5"
)

// habilidade tem o mesmo formato de Habilidade em src/log/eventos.ts, para o app usar uma no lugar da outra.
type habilidade struct {
	K        string         `json:"k"`
	N        int            `json:"n"`
	Certas   int            `json:"certas"`
	Quase    int            `json:"quase"`
	Motivos  map[string]int `json:"motivos"`
	Soou     map[string]int `json:"soou"`
	Desvio   float64        `json:"desvio"`
	Medidos  int            `json:"medidos"`
	Ultimas  string         `json:"ultimas"`
	Primeira int64          `json:"primeira"`
	Ultima   int64          `json:"ultima"`
}

const resumoHabilidades = `
	WITH g AS MATERIALIZED (
		SELECT *, row_number() OVER (PARTITION BY habilidade ORDER BY t DESC, tid DESC, i DESC) AS pos FROM golpes WHERE conta_id = $1
	), motivos AS (
		SELECT habilidade, jsonb_object_agg(motivo, n) AS x FROM (SELECT habilidade, motivo, count(*) AS n FROM g WHERE motivo IS NOT NULL GROUP BY 1, 2) m GROUP BY 1
	), soou AS (
		SELECT habilidade, jsonb_object_agg(soou, n) AS x FROM (SELECT habilidade, soou, count(*) AS n FROM g WHERE NOT ok AND soou IS NOT NULL GROUP BY 1, 2) s GROUP BY 1
	), total AS (
		SELECT habilidade, count(*)::int AS n, count(*) FILTER (WHERE ok)::int AS certas, count(*) FILTER (WHERE quase)::int AS quase,
			coalesce(avg(desvio_ms), 0)::float8 AS desvio, count(desvio_ms)::int AS medidos,
			string_agg(CASE WHEN ok THEN '1' ELSE '0' END, '' ORDER BY t, tid, i) FILTER (WHERE pos <= 30) AS ultimas,
			(extract(epoch FROM min(t)) * 1000)::bigint AS primeira, (extract(epoch FROM max(t)) * 1000)::bigint AS ultima
		FROM g GROUP BY habilidade
	)
	SELECT habilidade, n, certas, quase, coalesce(motivos.x, '{}'), coalesce(soou.x, '{}'), desvio, medidos, ultimas, primeira, ultima
	FROM total LEFT JOIN motivos USING (habilidade) LEFT JOIN soou USING (habilidade) ORDER BY habilidade`

// habilidades resume o acerto por acorde, troca, casa, nota, técnica, ritmo e teoria, juntando todos os aparelhos.
func (a *API) habilidades(w http.ResponseWriter, r *http.Request, c Conta) error {
	// Lê o histórico inteiro da conta: uma por vez, para não prender todas as conexões do banco.
	sair, err := a.resumos.entrar(r.Context())
	if err != nil {
		return err
	}
	defer sair()
	linhas, err := a.db.Query(r.Context(), resumoHabilidades, c.ID)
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

const (
	exportarMax   = 15 * time.Minute
	paginaEventos = `SELECT id, 0, to_jsonb(e) - 'conta_id' || '{"tabela":"eventos"}' FROM eventos e
		WHERE conta_id = $1 AND id > $2 AND $3::int IS NOT NULL ORDER BY id LIMIT 500`
	paginaNotas = `SELECT tid, i, to_jsonb(n) - 'conta_id' || '{"tabela":"notas"}' FROM notas n
		WHERE conta_id = $1 AND (tid, i) > ($2, $3) ORDER BY tid, i LIMIT 500`
	paginaProgresso = `SELECT 'fim', 0, to_jsonb(p) - 'conta_id' || '{"tabela":"progresso"}' FROM progresso p
		WHERE conta_id = $1 AND $2::text = '' AND $3::int < 0`
)

// exportar entrega tudo que há da conta, uma linha de JSON por registro. Vai em páginas: quem baixa devagar não
// segura uma conexão do banco enquanto isso.
func (a *API) exportar(w http.ResponseWriter, r *http.Request, c Conta) error {
	sair, err := a.exportas.entrar(r.Context())
	if err != nil {
		return err
	}
	defer sair()
	comecou := false
	prazo := time.Now().Add(exportarMax)
	saida := http.NewResponseController(w)
	for _, pagina := range []string{paginaEventos, paginaNotas, paginaProgresso} {
		chave, i := "", -1
		for {
			linhas, err := a.db.Query(r.Context(), pagina, c.ID, chave, i)
			if err != nil {
				return depoisDe(comecou, err)
			}
			lista, err := pgx.CollectRows(linhas, func(l pgx.CollectableRow) (json.RawMessage, error) {
				var texto json.RawMessage
				return texto, l.Scan(&chave, &i, &texto)
			})
			if err != nil {
				return depoisDe(comecou, err)
			}
			if len(lista) == 0 {
				break
			}
			if !comecou {
				w.Header().Set("Content-Type", "application/x-ndjson; charset=utf-8")
				w.Header().Set("Content-Disposition", `attachment; filename="treino.jsonl"`)
				comecou = true
			}
			// Cada página renova o prazo de escrita: rede lenta demora, mas não prende a vez para sempre.
			if time.Now().After(prazo) {
				panic(http.ErrAbortHandler)
			}
			_ = saida.SetWriteDeadline(time.Now().Add(time.Minute))
			for _, linha := range lista {
				if _, err := w.Write(append(linha, '\n')); err != nil {
					return nil // quem pediu foi embora
				}
			}
		}
	}
	if !comecou {
		w.WriteHeader(http.StatusNoContent)
	}
	return nil
}

// depoisDe corta a conexão se a resposta já começou: um arquivo pela metade não pode parecer completo.
func depoisDe(comecou bool, err error) error {
	if comecou {
		panic(http.ErrAbortHandler)
	}
	return err
}

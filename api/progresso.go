package main

import (
	"encoding/json"
	"errors"
	"net/http"

	"github.com/jackc/pgx/v5"
)

const progressoMax = 4 << 20

type progresso struct {
	Versao int64           `json:"versao"`
	Dados  json.RawMessage `json:"dados"`
}

func (a *API) lerProgresso(w http.ResponseWriter, r *http.Request, c Conta) error {
	var p progresso
	err := a.db.QueryRow(r.Context(), "SELECT versao, dados FROM progresso WHERE conta_id = $1", c.ID).Scan(&p.Versao, &p.Dados)
	if errors.Is(err, pgx.ErrNoRows) {
		responder(w, http.StatusOK, progresso{Dados: json.RawMessage("null")})
		return nil
	}
	if err != nil {
		return err
	}
	responder(w, http.StatusOK, p)
	return nil
}

// gravarProgresso só aceita quem leu a última versão. Quem perdeu a vez recebe 409 com o que está
// guardado, junta com o seu e tenta de novo: dois aparelhos nunca apagam o treino um do outro.
func (a *API) gravarProgresso(w http.ResponseWriter, r *http.Request, c Conta) error {
	var p progresso
	if err := ler(w, r, progressoMax, &p); err != nil {
		return err
	}
	var doc map[string]any
	if json.Unmarshal(p.Dados, &doc) != nil || doc == nil {
		return falha{http.StatusBadRequest, "formato", "O servidor não entendeu o progresso."}
	}
	limpo, err := json.Marshal(semNulo(doc))
	if err != nil {
		return err
	}
	var nova int64
	if p.Versao == 0 {
		err = a.db.QueryRow(r.Context(), "INSERT INTO progresso (conta_id, dados) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING versao", c.ID, limpo).Scan(&nova)
	} else {
		err = a.db.QueryRow(r.Context(), "UPDATE progresso SET dados = $2, versao = versao + 1, atualizado_em = now() WHERE conta_id = $1 AND versao = $3 RETURNING versao", c.ID, limpo, p.Versao).Scan(&nova)
	}
	if errors.Is(err, pgx.ErrNoRows) {
		var atual progresso
		if err := a.db.QueryRow(r.Context(), "SELECT versao, dados FROM progresso WHERE conta_id = $1", c.ID).Scan(&atual.Versao, &atual.Dados); err != nil && !errors.Is(err, pgx.ErrNoRows) {
			return err
		}
		if atual.Dados == nil {
			atual.Dados = json.RawMessage("null")
		}
		responder(w, http.StatusConflict, atual)
		return nil
	}
	if err != nil {
		return err
	}
	responder(w, http.StatusOK, map[string]int64{"versao": nova})
	return nil
}

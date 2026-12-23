package main

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"

	"github.com/jackc/pgx/v5"
)

// Umas trezentas cifras guardadas, além de anos de treino.
const progressoMax = 2 << 20

type progresso struct {
	Versao int64           `json:"versao"`
	Dados  json.RawMessage `json:"dados"`
}

// guardado lê o que está no servidor; conta nova tem versão 0 e dados nulos.
func (a *API) guardado(ctx context.Context, conta string) (progresso, error) {
	p := progresso{Dados: json.RawMessage("null")}
	sair, err := a.leituras.entrar(ctx)
	if err != nil {
		return p, err
	}
	defer sair()
	err = a.db.QueryRow(ctx, "SELECT versao, dados FROM progresso WHERE conta_id = $1", conta).Scan(&p.Versao, &p.Dados)
	if errors.Is(err, pgx.ErrNoRows) {
		err = nil
	}
	return p, err
}

func (a *API) lerProgresso(w http.ResponseWriter, r *http.Request, c Conta) error {
	p, err := a.guardado(r.Context(), c.ID)
	if err != nil {
		return err
	}
	responder(w, http.StatusOK, p)
	return nil
}

var errVersaoVelha = errors.New("outro aparelho gravou antes")

// gravarProgresso só aceita quem leu a última versão. Quem perdeu a vez recebe 409 com o que está
// guardado, junta com o seu e tenta de novo: dois aparelhos nunca apagam o treino um do outro.
func (a *API) gravarProgresso(w http.ResponseWriter, r *http.Request, c Conta) error {
	nova, err := a.trocarProgresso(w, r, c.ID)
	if errors.Is(err, errVersaoVelha) {
		atual, err := a.guardado(r.Context(), c.ID)
		if err != nil {
			return err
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

// trocarProgresso faz a parte pesada. A vez na fila acaba aqui, antes da resposta: cliente lento não segura os outros.
func (a *API) trocarProgresso(w http.ResponseWriter, r *http.Request, conta string) (nova int64, err error) {
	sair, err := a.escritas.entrar(r.Context())
	if err != nil {
		return 0, err
	}
	defer sair()
	torto := falha{http.StatusBadRequest, "formato", "O servidor não entendeu o progresso."}
	var p progresso
	if err := ler(w, r, progressoMax, &p); err != nil {
		return 0, err
	}
	limpo, err := limparDocumento(p.Dados)
	if err != nil {
		return 0, torto
	}
	if p.Versao == 0 {
		err = a.db.QueryRow(r.Context(), "INSERT INTO progresso (conta_id, dados) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING versao", conta, limpo).Scan(&nova)
	} else {
		err = a.db.QueryRow(r.Context(), "UPDATE progresso SET dados = $2, versao = versao + 1, atualizado_em = now() WHERE conta_id = $1 AND versao = $3 RETURNING versao", conta, limpo, p.Versao).Scan(&nova)
	}
	switch {
	case errors.Is(err, pgx.ErrNoRows):
		return 0, errVersaoVelha
	case dadoInvalido(err):
		return 0, torto
	}
	return nova, err
}

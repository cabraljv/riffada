package main

import (
	"errors"
	"io/fs"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
)

// Só o nome de um arquivo: nada de barra nem ponto extra, para o pedido nunca sair da pasta.
var nomeGravacao = regexp.MustCompile(`^[a-z0-9][a-z0-9-]{0,63}(\.(?:opus|ogg|m4a|mp3))$`)

var tipoGravacao = map[string]string{
	".opus": "audio/ogg",
	".ogg":  "audio/ogg",
	".m4a":  "audio/mp4",
	".mp3":  "audio/mpeg",
}

// gravacao entrega o áudio de uma música para as contas que têm acesso.
func (a *API) gravacao(w http.ResponseWriter, r *http.Request, c Conta) error {
	var pode bool
	if err := a.db.QueryRow(r.Context(), "SELECT ouve_gravacoes FROM contas WHERE id = $1", c.ID).Scan(&pode); err != nil {
		return err
	}
	if !pode {
		return falha{http.StatusForbidden, "acesso", "Esta conta não tem acesso às gravações."}
	}
	naoTem := falha{http.StatusNotFound, "gravacao", "Esta gravação não está no servidor."}
	nome := r.PathValue("arquivo")
	m := nomeGravacao.FindStringSubmatch(nome)
	if m == nil {
		return naoTem
	}
	f, err := os.Open(filepath.Join(a.gravacoes, nome))
	if errors.Is(err, fs.ErrNotExist) {
		return naoTem
	}
	if err != nil {
		return err
	}
	defer f.Close()
	info, err := f.Stat()
	if err != nil {
		return err
	}
	w.Header().Set("Content-Type", tipoGravacao[m[1]])
	// O endereço que o app pede muda quando o arquivo muda. "private": a Cloudflare não guarda cópia.
	w.Header().Set("Cache-Control", "private, max-age=2592000")
	http.ServeContent(w, r, nome, info.ModTime(), f)
	return nil
}

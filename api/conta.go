package main

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/base64"
	"errors"
	"fmt"
	"net/http"
	"regexp"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"golang.org/x/crypto/argon2"
)

const (
	cookie    = "guitar_login"
	validade  = 180 * 24 * time.Hour
	maxContas = 100
)

type Conta struct {
	ID   string `json:"id"`
	Nome string `json:"nome"`
	hash []byte
}

var formatoNome = regexp.MustCompile(`^[a-z0-9][a-z0-9._-]{2,31}$`)

type credencial struct {
	Nome     string `json:"nome"`
	Senha    string `json:"senha"`
	Aparelho string `json:"aparelho"`
}

func (c *credencial) conferir() error {
	c.Nome = strings.ToLower(strings.TrimSpace(c.Nome))
	c.Aparelho = cortar(c.Aparelho, 120)
	if !formatoNome.MatchString(c.Nome) {
		return falha{http.StatusBadRequest, "nome", "O nome precisa ter de 3 a 32 letras ou números, sem espaço nem acento."}
	}
	if n := utf8.RuneCountInString(c.Senha); n < 8 || n > 200 {
		return falha{http.StatusBadRequest, "senha", "A senha precisa ter pelo menos 8 caracteres."}
	}
	return nil
}

// Parâmetros mínimos do argon2id recomendados pela OWASP (19 MB, 2 voltas).
const (
	argTempo = 2
	argMem   = 19 * 1024
	argTam   = 32
)

func (a *API) derivar(ctx context.Context, senha string, sal []byte) ([]byte, error) {
	sair, err := a.hashes.entrar(ctx)
	if err != nil {
		return nil, err
	}
	defer sair()
	return argon2.IDKey([]byte(senha), sal, argTempo, argMem, 1, argTam), nil
}

func (a *API) hashSenha(ctx context.Context, senha string) (string, error) {
	sal := make([]byte, 16)
	_, _ = rand.Read(sal)
	h, err := a.derivar(ctx, senha, sal)
	if err != nil {
		return "", err
	}
	b := base64.RawStdEncoding
	return fmt.Sprintf("$argon2id$v=19$m=%d,t=%d,p=1$%s$%s", argMem, argTempo, b.EncodeToString(sal), b.EncodeToString(h)), nil
}

func (a *API) confereSenha(ctx context.Context, senha, guardado string) (bool, error) {
	p := strings.Split(guardado, "$")
	if len(p) != 6 {
		return false, errors.New("hash em formato desconhecido")
	}
	sal, err1 := base64.RawStdEncoding.DecodeString(p[4])
	certo, err2 := base64.RawStdEncoding.DecodeString(p[5])
	if err := errors.Join(err1, err2); err != nil {
		return false, err
	}
	h, err := a.derivar(ctx, senha, sal)
	if err != nil {
		return false, err
	}
	return subtle.ConstantTimeCompare(h, certo) == 1, nil
}

// hashFalso faz o login de um nome que não existe demorar o mesmo que o de um que existe.
const hashFalso = "$argon2id$v=19$m=19456,t=2,p=1$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"

func (a *API) criarConta(w http.ResponseWriter, r *http.Request) {
	var c credencial
	if err := a.entrada.passa(rede(r)); err != nil {
		a.erro(w, r, err)
		return
	}
	if err := ler(w, r, 4<<10, &c); err != nil {
		a.erro(w, r, err)
		return
	}
	if err := c.conferir(); err != nil {
		a.erro(w, r, err)
		return
	}
	hash, err := a.hashSenha(r.Context(), c.Senha)
	if err != nil {
		a.erro(w, r, err)
		return
	}
	if err := a.cadastros.passa(""); err != nil {
		a.erro(w, r, err)
		return
	}
	criou := false
	defer func() {
		if !criou {
			_ = a.cadastros.passaN("", -1) // só conta quem virou conta de verdade
		}
	}()
	conta := Conta{Nome: c.Nome}
	err = a.db.QueryRow(r.Context(), `INSERT INTO contas (nome, senha_hash) SELECT $1, $2 WHERE (SELECT count(*) FROM contas) < $3 RETURNING id`, c.Nome, hash, maxContas).Scan(&conta.ID)
	var pg *pgconn.PgError
	switch {
	case errors.As(err, &pg) && pg.Code == "23505":
		err = falha{http.StatusConflict, "nome_em_uso", "Esse nome já tem dono. Se for você, use Entrar."}
	case errors.Is(err, pgx.ErrNoRows):
		err = falha{http.StatusServiceUnavailable, "lotado", "O servidor não aceita contas novas agora."}
	}
	if criou = err == nil; criou {
		err = a.abrirLogin(w, r, conta, c.Aparelho)
	}
	if err != nil {
		a.erro(w, r, err)
		return
	}
	responder(w, http.StatusCreated, conta)
}

func (a *API) entrar(w http.ResponseWriter, r *http.Request) {
	var c credencial
	if err := a.entrada.passa(rede(r)); err != nil {
		a.erro(w, r, err)
		return
	}
	if err := ler(w, r, 4<<10, &c); err != nil {
		a.erro(w, r, err)
		return
	}
	errado := falha{http.StatusUnauthorized, "credencial", "Nome ou senha não conferem."}
	if c.conferir() != nil {
		a.erro(w, r, errado)
		return
	}
	// Também por nome: trocar de endereço não dá tentativas infinitas numa conta. O limite é folgado para
	// ninguém conseguir trancar a conta de outra pessoa com meia dúzia de senhas erradas.
	if err := a.porNome.passa(c.Nome); err != nil {
		a.erro(w, r, err)
		return
	}
	conta := Conta{Nome: c.Nome}
	guardado := hashFalso
	err := a.db.QueryRow(r.Context(), "SELECT id, senha_hash FROM contas WHERE nome = $1", c.Nome).Scan(&conta.ID, &guardado)
	if err != nil && !errors.Is(err, pgx.ErrNoRows) {
		a.erro(w, r, err)
		return
	}
	ok, err := a.confereSenha(r.Context(), c.Senha, guardado)
	if err == nil && (!ok || conta.ID == "") {
		err = errado
	}
	if err == nil {
		err = a.abrirLogin(w, r, conta, c.Aparelho)
	}
	if err != nil {
		a.erro(w, r, err)
		return
	}
	responder(w, http.StatusOK, conta)
}

func (a *API) abrirLogin(w http.ResponseWriter, r *http.Request, c Conta, aparelho string) error {
	token := make([]byte, 32)
	_, _ = rand.Read(token)
	hash := sha256.Sum256(token)
	if _, err := a.db.Exec(r.Context(), "INSERT INTO logins (token_hash, conta_id, aparelho, expira_em) VALUES ($1, $2, $3, $4)", hash[:], c.ID, aparelho, time.Now().Add(validade)); err != nil {
		return err
	}
	a.marcar(w, r, base64.RawURLEncoding.EncodeToString(token), int(validade.Seconds()))
	return nil
}

func (a *API) marcar(w http.ResponseWriter, r *http.Request, valor string, idade int) {
	http.SetCookie(w, &http.Cookie{
		Name: cookie, Value: valor, Path: "/api", MaxAge: idade, HttpOnly: true, SameSite: http.SameSiteStrictMode,
		// Na rede de casa o endereço é http; pelo público, a Cloudflare avisa que é https.
		Secure: r.Header.Get("X-Forwarded-Proto") == "https",
	})
}

type comContaFn func(http.ResponseWriter, *http.Request, Conta) error

func (a *API) comConta(f comContaFn) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		c, err := a.quem(r)
		if err == nil {
			err = a.uso.passa(c.ID)
		}
		if err == nil {
			err = f(w, r, c)
		}
		if err != nil {
			a.erro(w, r, err)
		}
	}
}

func (a *API) quem(r *http.Request) (Conta, error) {
	fora := falha{http.StatusUnauthorized, "login", "Entre na sua conta."}
	k, err := r.Cookie(cookie)
	if err != nil {
		return Conta{}, fora
	}
	token, err := base64.RawURLEncoding.DecodeString(k.Value)
	if err != nil || len(token) != 32 {
		return Conta{}, fora
	}
	hash := sha256.Sum256(token)
	c := Conta{hash: hash[:]}
	var visto time.Time
	err = a.db.QueryRow(r.Context(), "SELECT c.id, c.nome, l.visto_em FROM logins l JOIN contas c ON c.id = l.conta_id WHERE l.token_hash = $1 AND l.expira_em > now()", c.hash).Scan(&c.ID, &c.Nome, &visto)
	if errors.Is(err, pgx.ErrNoRows) {
		return Conta{}, fora
	}
	if err != nil {
		return Conta{}, err
	}
	// Quem usa continua dentro; uma escrita por dia basta.
	if time.Since(visto) > 24*time.Hour {
		_, err = a.db.Exec(r.Context(), "UPDATE logins SET visto_em = now(), expira_em = $2 WHERE token_hash = $1", c.hash, time.Now().Add(validade))
	}
	return c, err
}

func (a *API) sair(w http.ResponseWriter, r *http.Request, c Conta) error {
	if _, err := a.db.Exec(r.Context(), "DELETE FROM logins WHERE token_hash = $1", c.hash); err != nil {
		return err
	}
	a.marcar(w, r, "", -1)
	w.WriteHeader(http.StatusNoContent)
	return nil
}

// eu responde também a quem não entrou, com nome nulo: é como o app descobre que existe servidor aqui.
func (a *API) eu(w http.ResponseWriter, r *http.Request) {
	c, err := a.quem(r)
	var f falha
	if errors.As(err, &f) && f.status == http.StatusUnauthorized {
		responder(w, http.StatusOK, map[string]any{"nome": nil})
		return
	}
	if err != nil {
		a.erro(w, r, err)
		return
	}
	responder(w, http.StatusOK, c)
}

// apagarConta pede a senha de novo e leva tudo junto (ON DELETE CASCADE).
func (a *API) apagarConta(w http.ResponseWriter, r *http.Request, c Conta) error {
	if err := a.entrada.passa(rede(r)); err != nil {
		return err
	}
	var p struct {
		Senha string `json:"senha"`
	}
	if err := ler(w, r, 4<<10, &p); err != nil {
		return err
	}
	var guardado string
	if err := a.db.QueryRow(r.Context(), "SELECT senha_hash FROM contas WHERE id = $1", c.ID).Scan(&guardado); err != nil {
		return err
	}
	ok, err := a.confereSenha(r.Context(), p.Senha, guardado)
	if err != nil {
		return err
	}
	if !ok {
		return falha{http.StatusForbidden, "credencial", "A senha não confere."}
	}
	if _, err := a.db.Exec(r.Context(), "DELETE FROM contas WHERE id = $1", c.ID); err != nil {
		return err
	}
	a.marcar(w, r, "", -1)
	w.WriteHeader(http.StatusNoContent)
	return nil
}

// semZero tira o caractere que o Postgres não guarda.
func semZero(s string) string { return strings.ReplaceAll(s, "\x00", "") }

func cortar(s string, n int) string {
	s = semZero(strings.ToValidUTF8(s, ""))
	if r := []rune(s); len(r) > n {
		return string(r[:n])
	}
	return s
}

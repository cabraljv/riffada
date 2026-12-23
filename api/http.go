package main

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"net/url"
	"strings"
	"sync"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

type API struct {
	db      *pgxpool.Pool
	origens map[string]bool
	entrada *freio // cadastro e login, por endereço
	uso     *freio // o resto, por conta
	volume  *freio // eventos por dia, por conta
	peso    *freio // bytes de eventos por dia, por conta
	hashes  chan struct{}
	resumos chan struct{}
}

func novaAPI(db *pgxpool.Pool, origens string) *API {
	a := &API{
		db: db, origens: map[string]bool{},
		entrada: novoFreio(10, 10*time.Minute),
		uso:     novoFreio(240, time.Minute),
		volume:  novoFreio(eventosDia, 24*time.Hour),
		peso:    novoFreio(bytesDia, 24*time.Hour),
		// Cada senha conferida usa 19 MB por um instante: duas por vez cabem no container.
		hashes:  make(chan struct{}, 2),
		resumos: make(chan struct{}, 1),
	}
	for _, o := range strings.Split(origens, ",") {
		a.origens[strings.TrimSpace(o)] = true
	}
	return a
}

func (a *API) rotas() http.Handler {
	m := http.NewServeMux()
	m.HandleFunc("GET /healthz", a.healthz)
	m.HandleFunc("POST /api/conta", a.criarConta)
	m.HandleFunc("POST /api/entrar", a.entrar)
	m.HandleFunc("POST /api/sair", a.comConta(a.sair))
	m.HandleFunc("GET /api/eu", a.comConta(a.eu))
	m.HandleFunc("POST /api/conta/apagar", a.comConta(a.apagarConta))
	m.HandleFunc("GET /api/progresso", a.comConta(a.lerProgresso))
	m.HandleFunc("PUT /api/progresso", a.comConta(a.gravarProgresso))
	m.HandleFunc("POST /api/eventos", a.comConta(a.receberEventos))
	m.HandleFunc("GET /api/habilidades", a.comConta(a.habilidades))
	m.HandleFunc("GET /api/exportar", a.comConta(a.exportar))
	return a.proteger(m)
}

// falha é um erro que a pessoa pode ler. Qualquer outro erro vira 500 sem detalhes.
type falha struct {
	status int
	codigo string
	texto  string
}

func (f falha) Error() string { return f.codigo }

func responder(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

func (a *API) erro(w http.ResponseWriter, r *http.Request, err error) {
	var f falha
	if errors.As(err, &f) {
		responder(w, f.status, map[string]string{"erro": f.codigo, "texto": f.texto})
		return
	}
	if errors.Is(err, context.Canceled) {
		return
	}
	slog.Error("falhou", "rota", r.Method+" "+r.URL.Path, "erro", err)
	responder(w, http.StatusInternalServerError, map[string]string{"erro": "interno", "texto": "O servidor falhou. Tente de novo daqui a pouco."})
}

func ler(w http.ResponseWriter, r *http.Request, limite int64, v any) error {
	d := json.NewDecoder(http.MaxBytesReader(w, r.Body, limite))
	if err := d.Decode(v); err != nil {
		var grande *http.MaxBytesError
		if errors.As(err, &grande) {
			return falha{http.StatusRequestEntityTooLarge, "grande", "É dado demais de uma vez."}
		}
		return falha{http.StatusBadRequest, "formato", "O servidor não entendeu o pedido."}
	}
	if _, err := d.Token(); !errors.Is(err, io.EOF) {
		return falha{http.StatusBadRequest, "formato", "O servidor não entendeu o pedido."}
	}
	return nil
}

// proteger recusa escrita vinda de outro site e não deixa resposta com dados pessoais em cache.
func (a *API) proteger(h http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		if r.Method != http.MethodGet && r.Method != http.MethodHead {
			o := r.Header.Get("Origin")
			mesma := false
			if u, err := url.Parse(o); err == nil && o != "" {
				mesma = u.Host == r.Host
			}
			if !mesma && !a.origens[o] {
				a.erro(w, r, falha{http.StatusForbidden, "origem", "Pedido recusado."})
				return
			}
			if !strings.HasPrefix(r.Header.Get("Content-Type"), "application/json") {
				a.erro(w, r, falha{http.StatusUnsupportedMediaType, "formato", "O servidor só aceita JSON."})
				return
			}
		}
		h.ServeHTTP(w, r)
	})
}

// endereco é o de quem pediu. O nginx da stack preenche X-Real-Ip e é a única porta de entrada.
func endereco(r *http.Request) string {
	if ip := r.Header.Get("X-Real-Ip"); ip != "" {
		return ip
	}
	host, _, _ := strings.Cut(r.RemoteAddr, ":")
	return host
}

func (a *API) healthz(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)
	defer cancel()
	if err := a.db.Ping(ctx); err != nil {
		http.Error(w, "banco fora", http.StatusServiceUnavailable)
		return
	}
	_, _ = io.WriteString(w, "ok\n")
}

// freio conta pedidos por chave numa janela fixa. Fica em memória: há uma cópia só da API.
type freio struct {
	mu     sync.Mutex
	max    int
	janela time.Duration
	conta  map[string]*uso
}
type uso struct {
	n   int
	ate time.Time
}

func novoFreio(max int, janela time.Duration) *freio {
	return &freio{max: max, janela: janela, conta: map[string]*uso{}}
}

func (f *freio) passa(chave string) error { return f.passaN(chave, 1) }

func (f *freio) passaN(chave string, n int) error {
	f.mu.Lock()
	defer f.mu.Unlock()
	agora := time.Now()
	u := f.conta[chave]
	if u == nil || agora.After(u.ate) {
		u = &uso{ate: agora.Add(f.janela)}
		f.conta[chave] = u
	}
	u.n += n
	if u.n > f.max {
		return falha{http.StatusTooManyRequests, "calma", "Muitas tentativas seguidas. Espere alguns minutos."}
	}
	return nil
}

func (f *freio) limpar() {
	f.mu.Lock()
	defer f.mu.Unlock()
	agora := time.Now()
	for k, u := range f.conta {
		if agora.After(u.ate) {
			delete(f.conta, k)
		}
	}
}

func (a *API) faxina(ctx context.Context) {
	t := time.NewTicker(10 * time.Minute)
	defer t.Stop()
	for {
		a.entrada.limpar()
		a.uso.limpar()
		a.volume.limpar()
		a.peso.limpar()
		if _, err := a.db.Exec(ctx, "DELETE FROM logins WHERE expira_em < now()"); err != nil && ctx.Err() == nil {
			slog.Error("faxina", "erro", err)
		}
		select {
		case <-ctx.Done():
			return
		case <-t.C:
		}
	}
}

package main

import (
	"context"
	"net"
	"net/http"
	"net/netip"
	"sync"
	"time"
)

// rede é de onde veio o pedido, para contar tentativas. O nginx da stack preenche X-Real-Ip e é a única porta de
// entrada. Em IPv6 cada casa recebe um /64 inteiro: contar endereço por endereço daria tentativas infinitas.
func rede(r *http.Request) string {
	texto := r.Header.Get("X-Real-Ip")
	if texto == "" {
		texto, _, _ = net.SplitHostPort(r.RemoteAddr)
	}
	ip, err := netip.ParseAddr(texto)
	if err != nil {
		return texto
	}
	if ip = ip.Unmap().WithZone(""); ip.Is6() {
		bloco, _ := ip.Prefix(64)
		return bloco.String()
	}
	return ip.String()
}

// fila limita quantos pedidos fazem o mesmo trabalho pesado ao mesmo tempo. Quem espera ainda não leu o corpo.
type fila chan struct{}

func (f fila) entrar(ctx context.Context) (sair func(), err error) {
	select {
	case f <- struct{}{}:
		return func() { <-f }, nil
	case <-ctx.Done():
		return nil, ctx.Err()
	case <-time.After(20 * time.Second):
		return nil, falha{http.StatusServiceUnavailable, "ocupado", "O servidor está ocupado. Tente de novo daqui a pouco."}
	}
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

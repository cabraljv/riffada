package main

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"net/http"
	"sync"
	"time"
)

// passes carry a login from one address of the app to another. A cookie belongs to one host, and widening it to the
// whole domain would hand it to everything else that runs there. Instead, the old address asks for a pass, gives it to
// the new one, and the new one trades it for a login of its own.
type passes struct {
	mu  sync.Mutex
	all map[[32]byte]pass
}
type pass struct {
	account Account
	until   time.Time
}

const passLasts = time.Minute

func (p *passes) issue(c Account) string {
	token := make([]byte, 32)
	_, _ = rand.Read(token)
	p.mu.Lock()
	defer p.mu.Unlock()
	p.clear(time.Now())
	if p.all == nil {
		p.all = map[[32]byte]pass{}
	}
	p.all[sha256.Sum256(token)] = pass{Account{ID: c.ID, Name: c.Name}, time.Now().Add(passLasts)}
	return base64.RawURLEncoding.EncodeToString(token)
}

// use works once: whoever comes second gets nothing.
func (p *passes) use(text string) (Account, bool) {
	token, err := base64.RawURLEncoding.DecodeString(text)
	if err != nil || len(token) != 32 {
		return Account{}, false
	}
	k := sha256.Sum256(token)
	p.mu.Lock()
	defer p.mu.Unlock()
	x, ok := p.all[k]
	delete(p.all, k)
	return x.account, ok && time.Now().Before(x.until)
}

// clear expects the lock to be held.
func (p *passes) clear(now time.Time) {
	for k, x := range p.all {
		if now.After(x.until) {
			delete(p.all, k)
		}
	}
}

func (a *API) issuePass(w http.ResponseWriter, r *http.Request, c Account) error {
	respond(w, http.StatusOK, map[string]string{"pass": a.passes.issue(c)})
	return nil
}

func (a *API) usePass(w http.ResponseWriter, r *http.Request) {
	var p struct {
		Pass   string `json:"pass"`
		Device string `json:"device"`
	}
	err := a.attempts.pass(network(r))
	if err == nil {
		err = read(w, r, 4<<10, &p)
	}
	var c Account
	if err == nil {
		var ok bool
		if c, ok = a.passes.use(p.Pass); !ok {
			err = failure{http.StatusUnauthorized, "login", "Log in to your account."}
		}
	}
	if err == nil {
		err = a.openLogin(w, r, c, truncate(p.Device, 120))
	}
	if err != nil {
		a.fail(w, r, err)
		return
	}
	respond(w, http.StatusOK, c)
}

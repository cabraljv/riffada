package main

import (
	"context"
	"net"
	"net/http"
	"net/netip"
	"sync"
	"time"
)

// network is where the request came from, to count attempts. The nginx of the stack fills X-Real-Ip and is the only way
// in. In IPv6 each home gets a whole /64: counting address by address would give endless attempts.
func network(r *http.Request) string {
	text := r.Header.Get("X-Real-Ip")
	if text == "" {
		text, _, _ = net.SplitHostPort(r.RemoteAddr)
	}
	ip, err := netip.ParseAddr(text)
	if err != nil {
		return text
	}
	if ip = ip.Unmap().WithZone(""); ip.Is6() {
		block, _ := ip.Prefix(64)
		return block.String()
	}
	return ip.String()
}

// queue limits how many requests do the same heavy work at the same time. Whoever waits has not read the body yet.
type queue chan struct{}

func (f queue) enter(ctx context.Context) (leave func(), err error) {
	select {
	case f <- struct{}{}:
		return func() { <-f }, nil
	case <-ctx.Done():
		return nil, ctx.Err()
	case <-time.After(20 * time.Second):
		return nil, failure{http.StatusServiceUnavailable, "busy", "The server is busy. Try again in a little while."}
	}
}

// limiter counts requests by key in a fixed window. It lives in memory: there is a single copy of the API.
type limiter struct {
	mu     sync.Mutex
	max    int
	window time.Duration
	counts map[string]*count
}
type count struct {
	n     int
	until time.Time
}

func newLimiter(max int, window time.Duration) *limiter {
	return &limiter{max: max, window: window, counts: map[string]*count{}}
}

func (f *limiter) pass(key string) error { return f.passN(key, 1) }

func (f *limiter) passN(key string, n int) error {
	f.mu.Lock()
	defer f.mu.Unlock()
	now := time.Now()
	u := f.counts[key]
	if u == nil || now.After(u.until) {
		u = &count{until: now.Add(f.window)}
		f.counts[key] = u
	}
	u.n += n
	if u.n > f.max {
		return failure{http.StatusTooManyRequests, "slow_down", "Too many attempts in a row. Wait a few minutes."}
	}
	return nil
}

func (f *limiter) clean() {
	f.mu.Lock()
	defer f.mu.Unlock()
	now := time.Now()
	for k, u := range f.counts {
		if now.After(u.until) {
			delete(f.counts, k)
		}
	}
}

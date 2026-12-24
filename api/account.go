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
	// The name dates from before the app was called Riffada. Changing it would log everybody out.
	loginCookie = "guitar_login"
	loginLasts  = 180 * 24 * time.Hour
	maxAccounts = 100
)

type Account struct {
	ID   string `json:"id"`
	Name string `json:"name"`
	hash []byte
}

var nameFormat = regexp.MustCompile(`^[a-z0-9][a-z0-9._-]{2,31}$`)

type credentials struct {
	Name     string `json:"name"`
	Password string `json:"password"`
	Device   string `json:"device"`
}

func (c *credentials) check() error {
	c.Name = strings.ToLower(strings.TrimSpace(c.Name))
	c.Device = truncate(c.Device, 120)
	if !nameFormat.MatchString(c.Name) {
		return failure{http.StatusBadRequest, "name", "The name needs 3 to 32 letters or numbers, with no spaces or accents."}
	}
	if n := utf8.RuneCountInString(c.Password); n < 8 || n > 200 {
		return failure{http.StatusBadRequest, "password", "The password needs at least 8 characters."}
	}
	return nil
}

// The minimum argon2id parameters recommended by OWASP (19 MB, 2 passes).
const (
	argTime = 2
	argMem  = 19 * 1024
	argLen  = 32
)

func (a *API) derive(ctx context.Context, password string, salt []byte) ([]byte, error) {
	leave, err := a.hashes.enter(ctx)
	if err != nil {
		return nil, err
	}
	defer leave()
	return argon2.IDKey([]byte(password), salt, argTime, argMem, 1, argLen), nil
}

func (a *API) hashPassword(ctx context.Context, password string) (string, error) {
	salt := make([]byte, 16)
	_, _ = rand.Read(salt)
	h, err := a.derive(ctx, password, salt)
	if err != nil {
		return "", err
	}
	b := base64.RawStdEncoding
	return fmt.Sprintf("$argon2id$v=19$m=%d,t=%d,p=1$%s$%s", argMem, argTime, b.EncodeToString(salt), b.EncodeToString(h)), nil
}

func (a *API) passwordMatches(ctx context.Context, password, stored string) (bool, error) {
	p := strings.Split(stored, "$")
	if len(p) != 6 {
		return false, errors.New("hash in an unknown format")
	}
	salt, err1 := base64.RawStdEncoding.DecodeString(p[4])
	right, err2 := base64.RawStdEncoding.DecodeString(p[5])
	if err := errors.Join(err1, err2); err != nil {
		return false, err
	}
	h, err := a.derive(ctx, password, salt)
	if err != nil {
		return false, err
	}
	return subtle.ConstantTimeCompare(h, right) == 1, nil
}

// fakeHash makes logging in with a name that does not exist take as long as with one that does.
const fakeHash = "$argon2id$v=19$m=19456,t=2,p=1$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"

func (a *API) createAccount(w http.ResponseWriter, r *http.Request) {
	var c credentials
	if err := a.attempts.pass(network(r)); err != nil {
		a.fail(w, r, err)
		return
	}
	if err := read(w, r, 4<<10, &c); err != nil {
		a.fail(w, r, err)
		return
	}
	if err := c.check(); err != nil {
		a.fail(w, r, err)
		return
	}
	hash, err := a.hashPassword(r.Context(), c.Password)
	if err != nil {
		a.fail(w, r, err)
		return
	}
	if err := a.signUps.pass(""); err != nil {
		a.fail(w, r, err)
		return
	}
	created := false
	defer func() {
		if !created {
			_ = a.signUps.passN("", -1) // only the ones that became an account count
		}
	}()
	account := Account{Name: c.Name}
	err = a.db.QueryRow(r.Context(), `INSERT INTO accounts (name, password_hash) SELECT $1, $2 WHERE (SELECT count(*) FROM accounts) < $3 RETURNING id`, c.Name, hash, maxAccounts).Scan(&account.ID)
	var pg *pgconn.PgError
	switch {
	case errors.As(err, &pg) && pg.Code == "23505":
		err = failure{http.StatusConflict, "name_taken", "That name is taken."}
	case errors.Is(err, pgx.ErrNoRows):
		err = failure{http.StatusServiceUnavailable, "full_house", "The server is not taking new accounts right now."}
	}
	if created = err == nil; created {
		err = a.openLogin(w, r, account, c.Device)
	}
	if err != nil {
		a.fail(w, r, err)
		return
	}
	respond(w, http.StatusCreated, account)
}

func (a *API) signIn(w http.ResponseWriter, r *http.Request) {
	var c credentials
	if err := a.attempts.pass(network(r)); err != nil {
		a.fail(w, r, err)
		return
	}
	if err := read(w, r, 4<<10, &c); err != nil {
		a.fail(w, r, err)
		return
	}
	wrong := failure{http.StatusUnauthorized, "credentials", "Wrong name or password."}
	if c.check() != nil {
		a.fail(w, r, wrong)
		return
	}
	// By name too: changing address does not give endless guesses at one account. The limit is loose, so that nobody
	// can lock someone else out with half a dozen wrong passwords.
	if err := a.byName.pass(c.Name); err != nil {
		a.fail(w, r, err)
		return
	}
	account := Account{Name: c.Name}
	stored := fakeHash
	err := a.db.QueryRow(r.Context(), "SELECT id, password_hash FROM accounts WHERE name = $1", c.Name).Scan(&account.ID, &stored)
	if err != nil && !errors.Is(err, pgx.ErrNoRows) {
		a.fail(w, r, err)
		return
	}
	ok, err := a.passwordMatches(r.Context(), c.Password, stored)
	if err == nil && (!ok || account.ID == "") {
		err = wrong
	}
	if err == nil {
		err = a.openLogin(w, r, account, c.Device)
	}
	if err != nil {
		a.fail(w, r, err)
		return
	}
	respond(w, http.StatusOK, account)
}

func (a *API) openLogin(w http.ResponseWriter, r *http.Request, c Account, device string) error {
	token := make([]byte, 32)
	_, _ = rand.Read(token)
	hash := sha256.Sum256(token)
	if _, err := a.db.Exec(r.Context(), "INSERT INTO logins (token_hash, account_id, device, expires_at) VALUES ($1, $2, $3, $4)", hash[:], c.ID, device, time.Now().Add(loginLasts)); err != nil {
		return err
	}
	a.setCookie(w, r, base64.RawURLEncoding.EncodeToString(token), int(loginLasts.Seconds()))
	return nil
}

func (a *API) setCookie(w http.ResponseWriter, r *http.Request, value string, age int) {
	http.SetCookie(w, &http.Cookie{
		Name: loginCookie, Value: value, Path: "/api", MaxAge: age, HttpOnly: true, SameSite: http.SameSiteStrictMode,
		// On a home network the address is plain http; from the internet, the proxy in front says it is https.
		Secure: r.Header.Get("X-Forwarded-Proto") == "https",
	})
}

type accountHandler func(http.ResponseWriter, *http.Request, Account) error

func (a *API) withAccount(f accountHandler) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		c, err := a.who(r)
		if err == nil {
			err = a.usage.pass(c.ID)
		}
		if err == nil {
			err = f(w, r, c)
		}
		if err != nil {
			a.fail(w, r, err)
		}
	}
}

func (a *API) who(r *http.Request) (Account, error) {
	out := failure{http.StatusUnauthorized, "login", "Log in to your account."}
	k, err := r.Cookie(loginCookie)
	if err != nil {
		return Account{}, out
	}
	token, err := base64.RawURLEncoding.DecodeString(k.Value)
	if err != nil || len(token) != 32 {
		return Account{}, out
	}
	hash := sha256.Sum256(token)
	c := Account{hash: hash[:]}
	var seen time.Time
	err = a.db.QueryRow(r.Context(), "SELECT c.id, c.name, l.seen_at FROM logins l JOIN accounts c ON c.id = l.account_id WHERE l.token_hash = $1 AND l.expires_at > now()", c.hash).Scan(&c.ID, &c.Name, &seen)
	if errors.Is(err, pgx.ErrNoRows) {
		return Account{}, out
	}
	if err != nil {
		return Account{}, err
	}
	// Whoever uses the app stays logged in; one write a day is enough.
	if time.Since(seen) > 24*time.Hour {
		_, err = a.db.Exec(r.Context(), "UPDATE logins SET seen_at = now(), expires_at = $2 WHERE token_hash = $1", c.hash, time.Now().Add(loginLasts))
	}
	return c, err
}

func (a *API) signOut(w http.ResponseWriter, r *http.Request, c Account) error {
	if _, err := a.db.Exec(r.Context(), "DELETE FROM logins WHERE token_hash = $1", c.hash); err != nil {
		return err
	}
	a.setCookie(w, r, "", -1)
	w.WriteHeader(http.StatusNoContent)
	return nil
}

// me also answers people who are not logged in, with a null name: it is how the app finds out there is a server here.
func (a *API) me(w http.ResponseWriter, r *http.Request) {
	c, err := a.who(r)
	var f failure
	if errors.As(err, &f) && f.status == http.StatusUnauthorized {
		respond(w, http.StatusOK, map[string]any{"name": nil})
		return
	}
	if err != nil {
		a.fail(w, r, err)
		return
	}
	respond(w, http.StatusOK, c)
}

// deleteAccount asks for the password again and takes everything along (ON DELETE CASCADE).
func (a *API) deleteAccount(w http.ResponseWriter, r *http.Request, c Account) error {
	if err := a.attempts.pass(network(r)); err != nil {
		return err
	}
	var p struct {
		Password string `json:"password"`
	}
	if err := read(w, r, 4<<10, &p); err != nil {
		return err
	}
	var stored string
	if err := a.db.QueryRow(r.Context(), "SELECT password_hash FROM accounts WHERE id = $1", c.ID).Scan(&stored); err != nil {
		return err
	}
	ok, err := a.passwordMatches(r.Context(), p.Password, stored)
	if err != nil {
		return err
	}
	if !ok {
		return failure{http.StatusForbidden, "credentials", "Wrong password."}
	}
	if _, err := a.db.Exec(r.Context(), "DELETE FROM accounts WHERE id = $1", c.ID); err != nil {
		return err
	}
	a.setCookie(w, r, "", -1)
	w.WriteHeader(http.StatusNoContent)
	return nil
}

// noNull removes the one character Postgres does not store.
func noNull(s string) string { return strings.ReplaceAll(s, "\x00", "") }

func truncate(s string, n int) string {
	s = noNull(strings.ToValidUTF8(s, ""))
	if r := []rune(s); len(r) > n {
		return string(r[:n])
	}
	return s
}

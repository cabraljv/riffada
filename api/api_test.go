package main

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/http/cookiejar"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

type cliente struct {
	t    *testing.T
	base string
	http *http.Client
	ip   string
}

func preparar(t *testing.T) (*API, *pgxpool.Pool, func(ip string) cliente) {
	t.Helper()
	url := os.Getenv("TESTE_DATABASE_URL")
	if url == "" {
		t.Skip("defina TESTE_DATABASE_URL")
	}
	ctx := context.Background()
	db, err := abrir(ctx, url)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec(ctx, "DROP SCHEMA public CASCADE; CREATE SCHEMA public"); err != nil {
		t.Fatal(err)
	}
	for range 2 { // a segunda vez não pode refazer nada
		if err := migrar(ctx, db); err != nil {
			t.Fatal(err)
		}
	}
	a := novaAPI(db, "https://guitar.cabraljv.dev")
	s := httptest.NewServer(a.rotas())
	t.Cleanup(func() { s.Close(); db.Close() })
	return a, db, func(ip string) cliente {
		jar, _ := cookiejar.New(nil)
		return cliente{t, s.URL, &http.Client{Jar: jar}, ip}
	}
}

func (c cliente) pedir(metodo, rota string, corpo any, espera int, cab ...string) map[string]any {
	c.t.Helper()
	var b io.Reader
	if corpo != nil {
		j, _ := json.Marshal(corpo)
		b = bytes.NewReader(j)
	}
	r, _ := http.NewRequest(metodo, c.base+rota, b)
	r.Header.Set("Content-Type", "application/json")
	r.Header.Set("Origin", c.base)
	r.Header.Set("X-Real-Ip", c.ip)
	for i := 0; i+1 < len(cab); i += 2 {
		r.Header.Set(cab[i], cab[i+1])
	}
	resp, err := c.http.Do(r)
	if err != nil {
		c.t.Fatal(err)
	}
	defer resp.Body.Close()
	txt, _ := io.ReadAll(resp.Body)
	if resp.StatusCode != espera {
		c.t.Fatalf("%s %s: %d, esperava %d: %s", metodo, rota, resp.StatusCode, espera, txt)
	}
	var m map[string]any
	_ = json.Unmarshal(txt, &m)
	if m == nil {
		m = map[string]any{"texto": string(txt)}
	}
	return m
}

func evento(id, tipo string, extra map[string]any) map[string]any {
	e := map[string]any{"eid": id, "tipo": tipo, "versao": 1, "t": time.Now().UnixMilli(), "sid": "sessao-0001", "em": map[string]any{"rota": "musicas/amazing", "passo": 2}}
	for k, v := range extra {
		e[k] = v
	}
	return e
}

func notaDe(id string, i int, acorde, anterior, v, soou string) map[string]any {
	return evento(id, "nota", map[string]any{
		"tid": "tentativa-01", "i": i, "tempo": i, "compasso": i / 4, "anterior": anterior, "v": v, "soou": soou, "desvio": 12, "bpm": 80, "modo": "mic", "ouvindo": true,
		"alvo": map[string]any{"acorde": acorde, "notas": []any{map[string]any{"corda": 0, "casa": 1, "dedo": 1}}},
	})
}

func TestConta(t *testing.T) {
	_, db, novo := preparar(t)
	a := novo("1.1.1.1")
	fora := func(c cliente) {
		t.Helper()
		if n := c.pedir("GET", "/api/eu", nil, 200)["nome"]; n != nil {
			t.Fatal("devia estar fora:", n)
		}
	}
	fora(a)
	a.pedir("GET", "/api/progresso", nil, 401)
	a.pedir("POST", "/api/conta", map[string]string{"nome": "Jo", "senha": "segredo123"}, 400)
	a.pedir("POST", "/api/conta", map[string]string{"nome": "joao", "senha": "curta"}, 400)
	a.pedir("POST", "/api/conta", map[string]string{"nome": " Joao ", "senha": "segredo123"}, 201)
	if n := a.pedir("GET", "/api/eu", nil, 200)["nome"]; n != "joao" {
		t.Fatal(n)
	}
	b := novo("2.2.2.2")
	b.pedir("POST", "/api/conta", map[string]string{"nome": "joao", "senha": "outrasenha"}, 409)
	b.pedir("POST", "/api/entrar", map[string]string{"nome": "joao", "senha": "errada12345"}, 401)
	b.pedir("POST", "/api/entrar", map[string]string{"nome": "ninguem", "senha": "errada12345"}, 401)
	b.pedir("POST", "/api/entrar", map[string]string{"nome": "JOAO", "senha": "segredo123"}, 200)
	b.pedir("POST", "/api/sair", map[string]string{}, 204)
	fora(b)
	if a.pedir("GET", "/api/eu", nil, 200)["nome"] != "joao" {
		t.Fatal("sair num aparelho derrubou o outro")
	}

	// Nada de senha ou token em claro no banco
	var ruins int
	_ = db.QueryRow(context.Background(), "SELECT count(*) FROM contas WHERE senha_hash NOT LIKE '$argon2id$%' OR senha_hash LIKE '%segredo%'").Scan(&ruins)
	if ruins != 0 {
		t.Fatal("senha guardada errada")
	}
	a.pedir("POST", "/api/eventos", map[string]any{"eventos": []any{notaDe("evento-0001", 0, "F", "", "erro", "")}}, 200)
	a.pedir("PUT", "/api/progresso", map[string]any{"versao": 0, "dados": map[string]any{"fas": 1}}, 200)
	a.pedir("POST", "/api/conta/apagar", map[string]string{"senha": "errada12345"}, 403)
	a.pedir("POST", "/api/conta/apagar", map[string]string{"senha": "segredo123"}, 204)
	fora(a)
	for _, tab := range []string{"contas", "logins", "progresso", "eventos", "tentativas", "notas"} {
		var n int
		if err := db.QueryRow(context.Background(), "SELECT count(*) FROM "+tab).Scan(&n); err != nil || n != 0 {
			t.Fatalf("sobrou %d em %s (%v)", n, tab, err)
		}
	}
}

func TestDefesas(t *testing.T) {
	_, _, novo := preparar(t)
	a := novo("3.3.3.3")
	cred := map[string]string{"nome": "alguem", "senha": "segredo123"}
	a.pedir("POST", "/api/conta", cred, 403, "Origin", "https://site-malvado.com")
	a.pedir("POST", "/api/conta", cred, 415, "Content-Type", "text/plain")
	a.pedir("POST", "/api/conta", cred, 201, "Origin", "https://guitar.cabraljv.dev")
	a.pedir("PUT", "/api/progresso", map[string]any{"versao": 0, "dados": map[string]any{"x": strings.Repeat("a", progressoMax)}}, 413)
	// Força bruta: por endereço e também por nome, mudando de endereço
	for i := range 10 {
		novo(fmt.Sprintf("9.9.9.%d", i)).pedir("POST", "/api/entrar", map[string]string{"nome": "alguem", "senha": "chute-errado"}, 401)
	}
	novo("9.9.9.99").pedir("POST", "/api/entrar", cred, 429)
}

func TestEventos(t *testing.T) {
	_, db, novo := preparar(t)
	a, b := novo("4.4.4.4"), novo("5.5.5.5")
	a.pedir("POST", "/api/eventos", map[string]any{"eventos": []any{}}, 401)
	a.pedir("POST", "/api/conta", map[string]string{"nome": "ana", "senha": "segredo123"}, 201)
	b.pedir("POST", "/api/conta", map[string]string{"nome": "bia", "senha": "segredo123"}, 201)
	inicio := evento("evento-ini1", "tentativa", map[string]any{"tid": "tentativa-01", "estilo": "acordes", "modo": "mic", "bpm": 84, "velocidade": 0.8, "compassos": 32, "entrada": "Cube Baby", "cabo": true, "latencia": 0.03, "trecho": []int{2, 4}})
	fim := evento("evento-fim1", "fim", map[string]any{"tid": "tentativa-01", "completa": true, "nota": 0.8, "otimo": 8, "bom": 0, "erro": 2, "sequencia": 5, "ms": 61000.4})
	lote := []any{inicio}
	for i := range 10 {
		v, soou := "otimo", ""
		if i%5 == 4 {
			v, soou = "erro", "Fm"
		}
		ac, ant := "F", "C"
		if i%2 == 1 {
			ac, ant = "C", "F"
		}
		lote = append(lote, notaDe(fmt.Sprintf("evento-n%03d", i), i, ac, ant, v, soou))
	}
	lote = append(lote, fim,
		evento("evento-teo1", "teoria", map[string]any{"licao": "t-maior", "habilidade": "t-maior#0", "certa": true, "pergunta": "zero \x00 aqui", "ms": 900}),
		evento("evento-futu", "tela", map[string]any{"t": time.Now().Add(72 * time.Hour).UnixMilli(), "ms": 5}),
		evento("curto", "tela", nil), map[string]any{"lixo": true}, evento("evento-ruim", "nota", map[string]any{"tid": "tentativa-01", "v": "talvez"}))
	r := a.pedir("POST", "/api/eventos", map[string]any{"eventos": lote}, 200)
	if r["recebidos"] != 14.0 || len(r["recusados"].([]any)) != 3 {
		t.Fatal(r)
	}
	a.pedir("POST", "/api/eventos", map[string]any{"eventos": lote}, 200) // reenvio
	b.pedir("POST", "/api/eventos", map[string]any{"eventos": lote[:3]}, 200)

	ctx := context.Background()
	var notas, eventos, futuro int
	var nota float64
	var dur, lat int
	if err := db.QueryRow(ctx, `SELECT (SELECT count(*) FROM notas n JOIN contas c ON c.id=n.conta_id WHERE c.nome='ana'), (SELECT count(*) FROM eventos e JOIN contas c ON c.id=e.conta_id WHERE c.nome='ana'),
		(SELECT count(*) FROM eventos WHERE t > now()), t.nota, t.duracao_ms, t.latencia_ms FROM tentativas t JOIN contas c ON c.id=t.conta_id WHERE c.nome='ana'`).Scan(&notas, &eventos, &futuro, &nota, &dur, &lat); err != nil {
		t.Fatal(err)
	}
	if notas != 10 || eventos != 4 || futuro != 0 || nota < 0.79 || dur != 61000 || lat != 30 {
		t.Fatal(notas, eventos, futuro, nota, dur, lat)
	}
	lista := a.pedir("GET", "/api/habilidades", nil, 200)["texto"].(string)
	var hs []habilidade
	if err := json.Unmarshal([]byte(lista), &hs); err != nil {
		t.Fatal(err)
	}
	k := map[string]habilidade{}
	for _, h := range hs {
		k[h.K] = h
	}
	if f := k["acorde:F"]; f.N != 5 || f.Certas != 4 || f.Ultimas != "11011" {
		t.Fatal(f)
	}
	if c := k["acorde:C"]; c.N != 5 || c.Certas != 4 || c.Ultimas != "11110" || c.Soou == nil || *c.Soou != "Fm" {
		t.Fatal(c)
	}
	if k["troca:C>F"].N != 5 || k["ritmo:guitarra"].N != 10 || k["teoria:t-maior#0"].Certas != 1 {
		t.Fatal(k)
	}
	exp := a.pedir("GET", "/api/exportar", nil, 200)["texto"].(string)
	if n := strings.Count(exp, "\n"); n != 14 || strings.Contains(exp, "conta_id") {
		t.Fatal(n)
	}
	muitos := make([]any, loteMax+1)
	for i := range muitos {
		muitos[i] = inicio
	}
	a.pedir("POST", "/api/eventos", map[string]any{"eventos": muitos}, 400)
}

// Casos achados na revisão do banco: cada um já derrubou a API ou estragou dado.
func TestEventosTortos(t *testing.T) {
	_, db, novo := preparar(t)
	a := novo("8.8.8.8")
	a.pedir("POST", "/api/conta", map[string]string{"nome": "torto", "senha": "segredo123"}, 201)
	manda := func(extra map[string]any, es ...any) map[string]any {
		corpo := map[string]any{"eventos": es}
		for k, v := range extra {
			corpo[k] = v
		}
		return a.pedir("POST", "/api/eventos", corpo, 200)
	}
	um := func(sql string, destino ...any) {
		t.Helper()
		if err := db.QueryRow(context.Background(), sql).Scan(destino...); err != nil {
			t.Fatal(err)
		}
	}
	// "fim" antes da "tentativa"
	manda(nil, evento("fim-antes-1", "fim", map[string]any{"tid": "tentativa-xx", "completa": true, "nota": 0.5, "otimo": 1, "bom": 0, "erro": 1, "sequencia": 1, "ms": 10}))
	manda(nil, evento("ini-depois1", "tentativa", map[string]any{"tid": "tentativa-xx", "estilo": "riff", "modo": "mic", "bpm": 100, "velocidade": 0.8, "compassos": 2}))
	var completa bool
	var andamento float64
	um("SELECT completa, andamento FROM tentativas WHERE velocidade = 0.8", &completa, &andamento)
	if !completa || andamento != 80 {
		t.Fatal(completa, andamento)
	}
	// Tipo errado num campo não pode derrubar o resumo
	manda(nil, evento("teoria-ruim", "teoria", map[string]any{"habilidade": "x#0", "certa": "talvez"}))
	// Caractere nulo, número gigante e corda que não existe: só o culpado fica de fora
	r := manda(nil, evento("nulo-no-em1", "tela", map[string]any{"em": map[string]any{"rota": "a", "li\x00cao": "b\x00"}}),
		evento("fim-gigante", "fim", map[string]any{"tid": "tentativa-yy", "otimo": 3e9}),
		evento("trecho-enorme", "tentativa", map[string]any{"tid": "tentativa-zz", "trecho": []float64{3e9, 3e9}}),
		evento("corda-nove1", "nota", map[string]any{"tid": "tentativa-xx", "v": "otimo", "alvo": map[string]any{"notas": []any{map[string]any{"corda": 9, "casa": 1, "dedo": 1}}}}),
		evento("nota-no-fim1", "tela", nil))
	if r["recebidos"] != 3.0 {
		t.Fatal(r)
	}
	// Relógio 2 h adiantado: 5 erros e depois 5 acertos precisam continuar nessa ordem, e no passado
	var es []any
	base := time.Now().Add(2 * time.Hour)
	for i := range 10 {
		v := "erro"
		if i > 4 {
			v = "otimo"
		}
		n := notaDe(fmt.Sprintf("relogio-%03d", i), i, "G", "", v, "")
		n["t"], n["tid"] = base.Add(time.Duration(i-10)*time.Second).UnixMilli(), "tentativa-rr"
		es = append(es, n)
	}
	manda(map[string]any{"agora": base.UnixMilli()}, es...)
	var futuro int
	var ordem string
	um("SELECT count(*) FILTER (WHERE t > now()), string_agg(CASE WHEN ok THEN '1' ELSE '0' END, '' ORDER BY t, tid, i) FROM golpes WHERE habilidade = 'acorde:G'", &futuro, &ordem)
	if futuro != 0 || ordem != "0000011111" {
		t.Fatal(futuro, ordem)
	}
	a.pedir("GET", "/api/habilidades", nil, 200)
}

func TestProgresso(t *testing.T) {
	_, _, novo := preparar(t)
	a, b := novo("6.6.6.6"), novo("7.7.7.7")
	cred := map[string]string{"nome": "duo", "senha": "segredo123"}
	a.pedir("POST", "/api/conta", cred, 201)
	b.pedir("POST", "/api/entrar", cred, 200)
	if p := a.pedir("GET", "/api/progresso", nil, 200); p["versao"] != 0.0 || p["dados"] != nil {
		t.Fatal(p)
	}
	a.pedir("PUT", "/api/progresso", map[string]any{"versao": 0, "dados": map[string]any{"fas": 10}}, 200)
	// O outro aparelho não leu a versão 1: recebe o que está guardado, não sobrescreve
	c := b.pedir("PUT", "/api/progresso", map[string]any{"versao": 0, "dados": map[string]any{"fas": 5}}, 409)
	if c["versao"] != 1.0 || c["dados"].(map[string]any)["fas"] != 10.0 {
		t.Fatal(c)
	}
	if v := b.pedir("PUT", "/api/progresso", map[string]any{"versao": 1, "dados": map[string]any{"fas": 15}}, 200)["versao"]; v != 2.0 {
		t.Fatal(v)
	}
	a.pedir("PUT", "/api/progresso", map[string]any{"versao": 1, "dados": map[string]any{"fas": 11}}, 409)
	a.pedir("PUT", "/api/progresso", map[string]any{"versao": 2, "dados": []int{1}}, 400)
}

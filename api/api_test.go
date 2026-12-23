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
	"path/filepath"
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
	a := novaAPI(db, "https://riffada.cabraljv.dev", 1<<30)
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
	api, _, novo := preparar(t)
	api.porNome.max = 10
	a := novo("3.3.3.3")
	cred := map[string]string{"nome": "alguem", "senha": "segredo123"}
	a.pedir("POST", "/api/conta", cred, 403, "Origin", "https://site-malvado.com")
	a.pedir("POST", "/api/conta", cred, 415, "Content-Type", "text/plain")
	a.pedir("POST", "/api/conta", cred, 201, "Origin", "https://riffada.cabraljv.dev")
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
	if c := k["acorde:C"]; c.N != 5 || c.Certas != 4 || c.Ultimas != "11110" || c.Soou["Fm"] == 0 {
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

func (c cliente) lista(rota string) []map[string]any {
	c.t.Helper()
	r, err := c.http.Get(c.base + rota)
	if err != nil {
		c.t.Fatal(err)
	}
	defer r.Body.Close()
	var l []map[string]any
	if err := json.NewDecoder(r.Body).Decode(&l); err != nil {
		c.t.Fatal(err)
	}
	return l
}

// A regra do que cada evento exercita existe no app (golpes, em src/log/eventos.ts) e na view do banco. Os dois
// testes leem os mesmos arquivos: se um lado mudar sozinho, este ou tests/log.test.ts falha.
func TestHabilidadesIguaisAsDoApp(t *testing.T) {
	_, _, novo := preparar(t)
	a := novo("6.6.6.6")
	a.pedir("POST", "/api/conta", map[string]string{"nome": "paridade", "senha": "segredo123"}, 201)
	var eventos, quer []map[string]any
	for arquivo, v := range map[string]any{"testdata/golpes.json": &eventos, "testdata/habilidades.json": &quer} {
		b, err := os.ReadFile(arquivo)
		if err != nil {
			t.Fatal(err)
		}
		if err := json.Unmarshal(b, v); err != nil {
			t.Fatal(err)
		}
	}
	t0 := time.Now().Add(-time.Minute).UnixMilli()
	for i, e := range eventos {
		e["t"] = t0 + int64(i)
	}
	if n := a.pedir("POST", "/api/eventos", map[string]any{"agora": time.Now().UnixMilli(), "eventos": eventos}, 200)["recebidos"]; n != float64(len(eventos)) {
		t.Fatal("recebidos:", n)
	}
	tem := a.lista("/api/habilidades")
	for _, h := range tem {
		delete(h, "primeira")
		delete(h, "ultima")
	}
	x, _ := json.MarshalIndent(tem, "", " ")
	y, _ := json.MarshalIndent(quer, "", " ")
	if !bytes.Equal(x, y) {
		t.Fatalf("banco:\n%s\napp:\n%s", x, y)
	}
}

func TestLimites(t *testing.T) {
	api, db, novo := preparar(t)
	api.cadastros.max = 12
	conta := func(i int) map[string]string {
		return map[string]string{"nome": fmt.Sprintf("conta%d", i), "senha": "segredo123"}
	}
	// Um /64 inteiro é a mesma casa
	for i := range 10 {
		novo(fmt.Sprintf("2001:db8:1:1::%x", i+1)).pedir("POST", "/api/conta", conta(i), 201)
	}
	novo("2001:db8:1:1:ffff::1").pedir("POST", "/api/conta", conta(10), 429)
	// Nome já usado não gasta a vez de quem quer entrar
	for range 5 {
		novo("8.8.8.8").pedir("POST", "/api/conta", conta(1), 409)
	}
	// Trocar de rede não abre contas sem fim
	novo("2001:db8:1:2::1").pedir("POST", "/api/conta", conta(11), 201)
	novo("2001:db8:1:3::1").pedir("POST", "/api/conta", conta(12), 201)
	novo("2001:db8:1:4::1").pedir("POST", "/api/conta", conta(13), 429)
	// Senhas erradas de um lugar não trancam o dono em outro
	chato := novo("3.3.3.3")
	for range 10 {
		chato.pedir("POST", "/api/entrar", map[string]string{"nome": "conta1", "senha": "errada12345"}, 401)
	}
	chato.pedir("POST", "/api/entrar", map[string]string{"nome": "conta1", "senha": "errada12345"}, 429)
	dono := novo("4.4.4.4")
	dono.pedir("POST", "/api/entrar", conta(1), 200)

	// A cota é da conta inteira, não do dia
	lote := func(n int) map[string]any {
		return map[string]any{"eventos": []any{evento(fmt.Sprintf("evento-cota-%d", n), "tela", map[string]any{"x": strings.Repeat("a", 3000)})}}
	}
	api.cota = 7000
	dono.pedir("POST", "/api/eventos", lote(1), 200)
	dono.pedir("POST", "/api/eventos", lote(2), 200)
	if e := dono.pedir("POST", "/api/eventos", lote(3), 507); e["erro"] != "cheio" {
		t.Fatal(e)
	}
	// Evento gigante fica de fora sem derrubar o lote
	api.cota = 1 << 30
	r := dono.pedir("POST", "/api/eventos", map[string]any{"eventos": []any{evento("evento-gigante", "tela", map[string]any{"x": strings.Repeat("a", 30_000)}), evento("evento-normal", "tela", nil)}}, 200)
	if r["recebidos"] != 1.0 {
		t.Fatal(r)
	}
	var n int
	_ = db.QueryRow(context.Background(), "SELECT count(*) FROM eventos").Scan(&n)
	if n != 3 {
		t.Fatal("eventos guardados:", n)
	}
}

func TestDocumento(t *testing.T) {
	for entra, sai := range map[string]string{
		`{}`: `{}`,
		` {"a" : [1, 2.50, {"b":null}, [], {}, true], "c":{"d":"x"} } `: `{"a":[1,2.5,{"b":null},[],{},true],"c":{"d":"x"}}`,
		`{"a\u0000b":"c\u0000d","e":"\ud800"}`:                          `{"ab":"cd","e":"\ufffd"}`,
		`[]`:                                                            "", `null`: "", `5`: "", ``: "", `{"a":1}{}`: "", `{"a":`: "",
		`{"a":` + strings.Repeat("[", 20) + strings.Repeat("]", 20) + `}`: "",
		`{"a":[` + strings.Repeat("{},", itensMax/2) + `{}]}`:             "",
	} {
		tem, err := limparDocumento([]byte(entra))
		if string(tem) != sai && strings.ReplaceAll(string(tem), "\ufffd", `\ufffd`) != sai || (err != nil) != (sai == "") {
			t.Errorf("%.60s: %s %v", entra, tem, err)
		}
	}
}

func TestExportarEmPaginas(t *testing.T) {
	_, db, novo := preparar(t)
	a := novo("5.5.5.5")
	a.pedir("POST", "/api/conta", map[string]string{"nome": "expo", "senha": "segredo123"}, 201)
	a.pedir("GET", "/api/exportar", nil, 204)
	// Cifra longa não pode ser cortada
	texto := strings.Repeat("Am C D F\n", 2000)
	a.pedir("PUT", "/api/progresso", map[string]any{"versao": 0, "dados": map[string]any{"musicas": []any{map[string]any{"texto": texto}}}}, 200)
	ctx := context.Background()
	for _, sql := range []string{
		`INSERT INTO eventos (conta_id, id, tipo, versao, t, sessao, rota, dados) SELECT id, 'evento-' || g, 'tela', 1, now(), 'sessao-0001', 'a', '{}' FROM contas, generate_series(1, 1203) g`,
		`INSERT INTO notas (conta_id, tid, i, t, compasso, tempo, bpm, versao, ouvindo, cordas, casas, dedos, veredito, modo) SELECT id, 'tentativa-' || g % 7, g, now(), 0, 0, 80, 1, true, '{1}', '{1}', '{1}', 'otimo', 'mic' FROM contas, generate_series(1, 1001) g`,
	} {
		if _, err := db.Exec(ctx, sql); err != nil {
			t.Fatal(err)
		}
	}
	linhas := strings.Split(strings.TrimSpace(a.pedir("GET", "/api/exportar", nil, 200)["texto"].(string)), "\n")
	vistas := map[string]bool{}
	for _, l := range linhas {
		vistas[l] = true
	}
	if len(linhas) != 1203+1001+1 || len(vistas) != len(linhas) {
		t.Fatal(len(linhas), len(vistas))
	}
	var fim struct {
		Tabela string
		Dados  struct{ Musicas []struct{ Texto string } }
	}
	if err := json.Unmarshal([]byte(linhas[len(linhas)-1]), &fim); err != nil || fim.Tabela != "progresso" || fim.Dados.Musicas[0].Texto != texto {
		t.Fatal("progresso no fim do arquivo:", err)
	}
}

// O que entra pequeno não pode sair gigante.
func TestNumerosNaoIncham(t *testing.T) {
	_, _, novo := preparar(t)
	a := novo("7.7.7.7")
	a.pedir("POST", "/api/conta", map[string]string{"nome": "numeros", "senha": "segredo123"}, 201)
	cru := func(s string) json.RawMessage { return json.RawMessage(s) }
	a.pedir("PUT", "/api/progresso", map[string]any{"versao": 0, "dados": cru(`{"a":[` + strings.Repeat("1e131000,", 18) + `1]}`)}, 400)
	a.pedir("PUT", "/api/progresso", map[string]any{"versao": 0, "dados": cru(`{"a":[` + strings.Repeat("1e14,", 2000) + `1]}`)}, 200)
	if n := len(a.pedir("GET", "/api/progresso", nil, 200)["dados"].(map[string]any)["a"].([]any)); n != 2001 {
		t.Fatal(n)
	}
	e := evento("evento-inchado", "tela", map[string]any{"x": cru("[" + strings.Repeat("1e300,", 2000) + "1]")})
	e["em"] = map[string]any{"rota": "treino", "n": cru("1e300")}
	a.pedir("POST", "/api/eventos", map[string]any{"eventos": []any{e}}, 200)
	if n := len(a.pedir("GET", "/api/exportar", nil, 200)["texto"].(string)); n > 50_000 {
		t.Fatal("exportou", n, "bytes")
	}
}

func TestGravacoes(t *testing.T) {
	a, db, novo := preparar(t)
	a.gravacoes = t.TempDir()
	if err := os.WriteFile(filepath.Join(a.gravacoes, "zombie.opus"), []byte("som"), 0o644); err != nil {
		t.Fatal(err)
	}
	c := novo("203.0.113.70")
	c.pedir("GET", "/api/gravacoes/zombie.opus", nil, 401)
	c.pedir("POST", "/api/conta", map[string]any{"nome": "ouvinte", "senha": "uma senha comprida"}, 201)
	c.pedir("GET", "/api/gravacoes/zombie.opus", nil, 403)
	if _, err := db.Exec(context.Background(), "UPDATE contas SET ouve_gravacoes = true WHERE nome = 'ouvinte'"); err != nil {
		t.Fatal(err)
	}
	if m := c.pedir("GET", "/api/gravacoes/zombie.opus", nil, 200); m["texto"] != "som" {
		t.Fatalf("veio %v", m)
	}
	for _, nome := range []string{"outra.opus", "..%2Fzombie.opus", "zombie.txt"} {
		c.pedir("GET", "/api/gravacoes/"+nome, nil, 404)
	}
}

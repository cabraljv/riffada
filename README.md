# Riffada

App de navegador para aprender guitarra com cara de rock e metal. O roadmap é uma turnê, da garagem ao festival, e cada lição aprendida vira um patch no seu colete.

**https://riffada.cabraljv.dev**

![Roadmap: patches costurados no colete jeans](docs/turne.webp)

| Tocar | Cifra |
| --- | --- |
| ![Pista de seis cordas com público e multiplicador](docs/estrada.webp) | ![Letra com acordes, tom, rolagem e metrônomo](docs/cifra.webp) |
| **Teoria** | **Lição** |
| ![Escala desenhada como polígono num relógio de doze notas](docs/teoria.webp) | ![Acorde montado dedo por dedo na guitarra 3D](docs/licao.webp) |

<img src="docs/celular.webp" alt="Três telas no celular: tocar, teoria e turnê" width="100%">

## O que tem

- **Turnê**: 50 lições em 6 palcos. Na primeira visita você marca o que já sabe.
- **Tocar**: as notas vêm na sua direção numa pista de seis cordas. O app ouve a guitarra pelo microfone ou por uma pedaleira ou placa USB e diz se cada nota saiu certa, fora do tempo ou trocada e, no acorde, qual corda falhou. No fim, oferece treinar só o trecho que falhou.
- **Do seu jeito**: a pista pode ser vertical ou horizontal, e o acorde pode aparecer com o número das casas ou só com o nome. Dez notas em cheio seguidas e a pista pega fogo. Tudo se escolhe no Colete ou na própria tela de tocar.
- **Som da guitarra**: com cabo ou USB, o app devolve a guitarra no fone, com 12 pedaleiras prontas ou a que você montar com 12 pedais (overdrive, fuzz, chorus, eco, reverb e outros).
- **Antes da música**: o afinador confere as seis cordas (vale 30 minutos, ou até a música pedir outra afinação) e vem uma carta para cada acorde. A música só abre depois que cada um soou duas vezes.
- **Linha do tempo**: tocando, clique, arraste ou use as setas para voltar ou avançar a qualquer compasso.
- **Músicas**: 58 prontas, por nível. Para uma nova, traga a cifra do Cifra Club: troca de tom, capotraste, metrônomo, rolagem, letra com os acordes, versão fácil com o que você já sabe e tablaturas tocáveis.
- **Treino**: setlist do dia e 18 exercícios para repetir, cada um com histórico, recorde e próximo alvo. Volta limpa sobe 5 bpm na escada de velocidade; nas cartas de acorde, a carta vira quando o app reconhece o que você tocou. Também tem afinador e metrônomo.
- **Teoria**: 30 lições sobre notas, escalas, tons, acordes, progressões, ritmo e ouvido, com a matemática por trás e exercícios gerados na hora (piano, relógio de doze notas, contas, montagem e escuta).
- **Pontos fracos**: cada nota vira dado. O app mostra o que você mais erra e leva direto para o treino.
- **Entrada**: crie uma conta só com usuário e senha, entre na sua ou continue como convidado. A conta guarda tudo no servidor e sincroniza entre aparelhos; como convidado, nada sai do navegador.

## Rodar

```bash
npm install
npm run dev      # http://localhost:5173
npm test
npm run build
```

O microfone só funciona em `https` ou `localhost`, por regra dos navegadores. O app inteiro funciona sem a API.

Com a API (Go e Postgres):

```bash
docker run -d --name guitar-db -p 5432:5432 -e POSTGRES_USER=guitar -e POSTGRES_PASSWORD=guitar postgres:17-alpine
cd api
DATABASE_URL="postgres://guitar:guitar@localhost:5432/guitar?sslmode=disable" ORIGENS=http://localhost:5173 PORTA=8088 go run .
TESTE_DATABASE_URL="postgres://guitar:guitar@localhost:5432/teste?sslmode=disable" go test ./...   # apaga e recria o banco "teste"
```

O `npm run dev` encaminha `/api` para a porta 8088. As migrações ficam em `api/migracoes` e rodam sozinhas quando a API sobe.

## Gravações

Uma música pronta pode tocar com a gravação de verdade. No repositório fica só onde a cifra cai nela; o áudio fica no servidor, para as contas com acesso. Para ligar músicas novas, crie um `.env.local`:

```bash
RIFFADA_GRAVACOES=C:/Users/voce/Music/Pasta   # o nome de cada arquivo precisa ter o título da música
RIFFADA_SERVIDOR=usuario@maquina
RIFFADA_SSH=wsl -e ssh                        # só se a chave estiver no WSL
```

Com o `npm run dev` aberto, vá em http://localhost:5173/dev/ligar.html e clique em **Ligar todas**. Depois:

```bash
npm run gravacoes            # mostra o que falta no servidor
npm run gravacoes -- --vai   # envia
docker exec guitar-db psql -U guitar guitar -c "UPDATE contas SET ouve_gravacoes = true WHERE nome = '...'"   # no servidor
```

`dev/alinhar.html` toca qualquer música com um clique em cima, para conferir de ouvido.

## Publicar

Uma release publica o site e a API em https://riffada.cabraljv.dev:

```bash
gh release create v0.2.0 --target main --generate-notes
gh workflow run deploy.yml -f ref=v0.1.0      # voltar para uma versão anterior
```

Todo push passa pelo `verificar.yml` (testes, build e as imagens, num runner do GitHub). O `deploy.yml` roda o mesmo e entrega ao servidor, onde a stack fica descrita em [cabraljv/homelab](https://github.com/cabraljv/homelab) (`home/guitar`).

## Onde mexer

Como o código se organiza está em [docs/arquitetura.md](docs/arquitetura.md), os termos no [glossário](docs/glossario.md) e o porquê das escolhas nas [decisões](docs/adr/README.md). Antes de abrir um PR, rode `npm run verificar`.

| Quero | Arquivo |
| --- | --- |
| Criar ou editar lições | `src/data/curriculum` (um arquivo por palco) |
| Lições e perguntas de teoria | `src/data/teoria` (um arquivo por tema) |
| Adicionar músicas prontas | `src/data/songs` (um arquivo por grupo) |
| Exercícios do treino | `src/data/exercicios.ts` |
| Guitarras, níveis e troféus | `src/data/rewards.ts` (a lista), `src/regras/premios.ts` (quando saem) |
| Quantos fãs cada coisa rende | `src/regras/ganhos.ts` |
| O treino do dia | `src/regras/setlist.ts` |
| Acordes e posições | `src/music/chords.ts` |
| Leitura de cifra e tablatura | `src/music/cifra.ts` |
| Afinação e acordes antes da música | `src/pages/musicas/Preparo.tsx`, `src/pages/musicas/Aquecimento.tsx`, `src/music/afinacao.ts` |
| Linha do tempo | `src/ui/hud/Linha.tsx` |
| Gravação das músicas | `src/data/gravacoes` (onde a cifra cai), `src/music/gravada.ts`, `src/audio/gravacao.ts`, `dev/alinhar` |
| O que conta como certo ou errado | `src/audio/judge.ts`, `src/audio/detect.ts`, `src/audio/parcial.ts` |
| O que acontece ao tocar, do começo ao resultado | `src/tocar/sessao.ts` |
| Tela de tocar | `src/ui/hud/Estrada.tsx` |
| Pista vertical e horizontal, fogo e faíscas | `src/ui/hud/pista`, `src/music/pista.ts` |
| Afinador | `src/audio/afinador.ts` (o que decide), `src/ui/Tuner.tsx`, `src/ui/afinador` |
| Sons e animações da teoria | `src/audio/teoria-sons.ts`, `src/ui/teoria` |
| Qual entrada é a guitarra | `src/audio/mic.ts` |
| Guitarra e ícones 3D | `src/three/guitar-model.ts`, `src/three/icons.ts` |
| O que é registrado do treino | `src/log/eventos.ts` |
| Tela de entrada (login, cadastro, convidado) | `src/pages/Entrada.tsx`, `src/ui/FormularioConta.tsx` |
| Sincronização entre aparelhos | `src/conta` |

Riffs usam um texto curto, `corda:casa*tempos`. Por exemplo, `6:0. 6:3*1 5:2+4:2*2` é Mi grave abafado, casa 3 por um tempo e duas notas juntas por dois tempos.

Os testes conferem se todo acorde soa como o nome dele, se nenhuma lição usa acorde que ainda não foi ensinado, se toda pergunta gerada tem resposta certa e se um guitarrista simulado, limpo ou com distorção, é avaliado direito.

As músicas de bandas trazem só a sequência de acordes simplificada, sem letra nem solo. As melodias são de domínio público ou originais.

# 11. Gravações no servidor, ligações no repositório

Situação: aceita
Data: 2026-12-23

## Contexto

As músicas prontas tinham só a banda do app. Tocar com a gravação pede saber em que segundo cai cada batida, porque banda nenhuma mantém o andamento: com bpm fixo, "Knockin' on Heaven's Door" termina 0,7 s fora.

Os áudios têm dono, o site é público e o cadastro é aberto.

## Decisão

- **O alinhamento é feito uma vez, no computador de quem mantém o app** (`dev/ligar.html`), sem IA: batidas por programação dinâmica, notas por FFT e Viterbi entre as notas e a cifra. O mesmo áudio dá sempre o mesmo resultado. O que sai é um JSON por música em `src/data/gravacoes`, com o nome e o sha256 do arquivo.
- **O áudio não entra no git.** Fica em `/srv/appdata/guitar/gravacoes`, e a API entrega só para contas com `ouve_gravacoes`. Ninguém nasce com acesso.
- **Sem acesso, sem aviso:** a música toca com a banda do app, como antes.
- **O relógio continua sendo o do áudio** ([ADR 2](0002-relogio-do-audio.md)). `Chart.marcas` diz o segundo de cada tempo, e `music/relogio.ts` converte. Pista, juiz e metrônomo não sabem que há gravação.
- **Velocidade e tom** mudam esticando o som antes de tocar (`audio/estica.ts`), e não com `playbackRate` num `<audio>`, que larga fora do relógio do app. A gravação vai para o tom da guitarra da pessoa.

## Consequências

- Ligação só entra se o som sustentar a cifra. Melodia de uma nota precisa ganhar com folga das outras melodias, porque numa orquestra uma melodia errada pontua quase igual: por isso quase nenhum clássico está ligado.
- A cifra pronta costuma ser só o verso ou o refrão. No resto a pista fica vazia e a música segue.
- Mudar os acordes ou os compassos de uma música ligada exige ligar de novo. `tests/gravacao.test.ts` falha se a ligação apontar para um trecho que não existe.

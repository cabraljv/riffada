# Riffada

App de navegador para aprender guitarra. React 19, TypeScript, three.js, Zustand e Vite; a API opcional é em Go com Postgres. O que o app faz e como rodar está no [README](README.md).

## Comandos

```bash
npm run dev         # http://localhost:5173
npm run verificar   # lint, typecheck, build e testes: rode antes de dizer que terminou
npm run lint
npx vitest run --dir tests afinador judge   # só os arquivos com esses nomes
```

A suíte completa leva perto de um minuto, quase todo em `licoes` e `treino-audio`, que tocam as músicas inteiras com um guitarrista simulado. Os testes da API precisam de Go e Postgres (ver README) e rodam no CI.

## Antes de mexer

- [docs/arquitetura.md](docs/arquitetura.md): camadas, fluxo do som e onde cada coisa mora.
- [docs/glossario.md](docs/glossario.md): o vocabulário do código. Leia antes de mexer em cordas, tempos ou avaliação.
- [docs/testes.md](docs/testes.md): como testar áudio e telas.
- [docs/adr](docs/adr/README.md): por que as coisas são assim. Decisão nova que alguém poderia desfazer sem saber o motivo ganha um ADR.
- [docs/plano-refactoring.md](docs/plano-refactoring.md): o refactoring em andamento, por fases.

## Regras

- **Camadas:** cada pasta de `src` só importa das que estão abaixo dela. `tests/arquitetura.test.ts` cobra. A lista `DIVIDA` dele está vazia: não acrescente.
- **`src/music` é puro:** sem React, navegador, Zustand ou relógio escondido. Regra nova nasce ali, com teste, e não dentro de um componente.
- **`src/regras` decide, o store guarda:** fãs, troféus, memória dos acordes e treino do dia. Mesma pureza de `music`, e a hora chega por parâmetro.
- **Tocar é `Sessao`** (`src/tocar/sessao.ts`), sem React. O que ela usa do navegador entra pelo construtor.
- **Microfone em componente é `useEscuta`** (`src/ui/useEscuta.ts`). Não chame `mic.listen` direto.
- **O tempo da música é `engine.now`**, o relógio do áudio. Nunca `Date.now()` ou `setTimeout` para decidir se uma nota saiu na hora.
- **Cordas:** no código o índice é de 0 (Mi grave) a 5 (Mi agudo); para a pessoa é de 6ª a 1ª. Converta com `stringNumber`.
- **Pelo microfone o app se ouve.** Depois de tocar um som, ignore a entrada por um instante, a não ser que `cabo` esteja ligado.

## Não quebrar

- As chaves em `src/state/chaves.ts` e as rotas `#/...`: mudar apaga o progresso de quem usa ou quebra links.
- O formato de `Save` (`src/tipos/salvo.ts`): campo novo precisa de valor em `EMPTY` (`src/state/progress.ts`), e a junção entre aparelhos (`src/conta/juntar.ts`) precisa saber o que fazer com ele.
- Os eventos (`src/log/eventos.ts`): só acrescente. Mudou o formato, aumente `VERSAO` e confira `api/eventos.go`, que lê os mesmos campos.
- Migrações aplicadas em `api/migracoes`: crie outra em vez de editar.

## Estilo

- Nomes de domínio, textos e comentários em português; `use` e `on` seguem o costume do React.
- Comentário explica o porquê, não o que a linha faz.
- Texto na tela é curto e diz o que fazer agora.
- Desktop em tela cheia vem primeiro (confira em 1920x1000); o celular não pode quebrar.
- Som sintético esconde problemas de guitarra real. Mudança no ouvido do app precisa de alguém tocando antes de ser dada como pronta: diga isso em vez de supor.

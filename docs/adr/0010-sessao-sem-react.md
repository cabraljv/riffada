# 10. Tocar é uma sessão sem React

Situação: aceita
Data: 2026-12-23

## Contexto

`ui/usePlayer.ts` abria o microfone, criava o juiz e a banda, registrava, contava os quadros e ainda cuidava de teclado, tela cheia e câmera, com o estado espalhado em quinze `useState` e `useRef`. Provar que uma volta terminava com a nota certa pedia happy-dom e trocar `engine` com `vi.mock`, então quase nada disso tinha teste.

## Decisão

`Sessao`, em `src/tocar`, é uma classe que vai do começar ao resultado. Ela recebe do mundo, pelo construtor, tudo que usa (`Fora`): o som, que também é o relógio, a entrada, o registro, a hora do computador e os avisos. `Transport` recebe o som do mesmo jeito.

- O que muda de vez em quando fica no `Painel`, um objeto imutável que a tela lê com `useSyncExternalStore`.
- O que muda a cada quadro sai por `Signal`, sem renderizar.
- Quem conta os quadros é a tela, chamando `quadro()`. A avaliação não depende disso.
- `usePlayer` guarda os ajustes e liga as duas pontas. A barra de espaço é `useTeclaTocar`, e o que a câmera mostra é `useVista`.

`src/tocar` fica acima de `log`, porque registra, e abaixo de `ui`. Não cabe em `audio`, que não sabe do registro.

## Consequências

- `tests/sessao.test.ts` toca uma música inteira em Node, com som de guitarra, em menos de um segundo.
- `mic.listen` não é mais chamado por `usePlayer`: a exceção do [ADR 8](0008-um-caminho-para-o-microfone.md) ficou só com `useRetorno`.
- Coisa nova que a sessão precise do navegador entra em `Fora`. `tests/arquitetura.test.ts` falha se `tocar` usar React, navegador ou `Date.now`.
- Várias mudanças seguidas viram uma renderização só.

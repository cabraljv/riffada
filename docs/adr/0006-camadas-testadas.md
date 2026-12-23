# 6. Camadas cobradas por teste

Situação: aceita
Data: 2026-12-23

## Contexto

As pastas já sugeriam camadas, mas nada impedia uma regra de música de importar o estado do app, e isso já acontecia em alguns pontos.

## Decisão

`tests/arquitetura.test.ts` lê os imports e diz quem pode importar quem. Import só de tipo também conta. As exceções que já existiam estão na lista `DIVIDA`, comparada por igualdade: criar uma nova falha, e consertar uma obriga a apagar a linha.

Preferimos um teste a uma ferramenta de grafo porque são poucas linhas, roda com o resto e a mensagem é nossa.

## Consequências

- A dívida é visível e só diminui.
- Pasta nova em `src` precisa ser declarada.

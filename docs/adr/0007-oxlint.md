# 7. oxlint em vez de ESLint

Situação: aceita
Data: 2026-12-23

## Contexto

O projeto usa TypeScript 7. O `typescript-eslint` 8.77 exige TypeScript abaixo de 6.1, então o ESLint não leria o código sem um segundo compilador instalado.

## Decisão

oxlint, com as regras de correção, as de hooks do React, a de ciclos e a que proíbe `any`.

Ficam desligadas as regras `react/refs`, `set-state-in-effect`, `immutability`, `purity`, `use-memo` e `preserve-manual-memoization`. Elas existem para o React Compiler, que não usamos, e reclamam de padrões propositais daqui, como o de guardar a última função num ref.

## Consequências

- Roda em menos de um segundo e entra no `npm run verificar` e no CI.
- Não há regra que dependa de tipos. O `tsc` em modo estrito cobre boa parte.
- Se o React Compiler for adotado, essas regras voltam antes.

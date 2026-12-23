# 1. O app funciona sem servidor

Situação: aceita, registrada depois
Data: 2026-12-23

## Contexto

Dá para aprender guitarra sem criar conta, e o app também roda como site puro. Quem tem conta treina em mais de um aparelho, às vezes sem rede.

## Decisão

O navegador é a fonte do treino. A conta é uma cópia opcional: o app junta em três vias (última cópia comum, a daqui, a do servidor) e o servidor só aceita quem leu a última versão dele.

## Consequências

- Nada na tela espera a rede.
- Cada campo novo de `Save` precisa de uma regra em `conta/juntar.ts`. O que é do aparelho (entrada, som no fone, modo de avaliar) fica fora da conta.
- Limpar os dados do navegador sem ter conta apaga o treino. O backup em arquivo cobre isso.

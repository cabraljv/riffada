# 9. Regras de progresso fora do store, e tipos no fundo

Situação: aceita
Data: 2026-12-23

## Contexto

`state/store.ts` decidia quantos fãs cada coisa rende, quais troféus saem e quando um acorde enferruja, no meio do código que guarda. Para testar uma regra era preciso montar o store e esperar que o relógio ajudasse.

Os tipos do que é guardado (`Save`, `Mode`) moravam em `state` e `audio`, no alto. Por isso `music`, que é a base, importava de cima, e o treino do dia vivia em `music` mesmo precisando do catálogo de lições e músicas.

## Decisão

Duas camadas novas:

- `src/tipos`, abaixo de todas, só com tipos: `Save` e as partes dele, `Mode`, `Juiz`, `Tone`, `AudioInput`, `IconName`. O valor inicial (`EMPTY`) e a leitura de backup continuam em `state/progress.ts`.
- `src/regras`, entre `data` e `state`, com funções puras que recebem o progresso e a hora e devolvem o que muda. Fica acima de `data` porque troféu e treino do dia dependem do catálogo. Por isso não cabe em `music`.

O store lê o relógio uma vez por ação, chama a regra e grava tudo num `set` só. Antes eram dois, e entre um e outro a lição estava feita sem os fãs.

A hora é parâmetro obrigatório em `regras`, sem `= Date.now()`: o valor padrão deixava esquecer de passar, e `pairForToday` esquecia.

## Consequências

- Regra se testa com uma data qualquer e sem store (`tests/regras.test.ts`).
- `tests/arquitetura.test.ts` falha se `tipos` tiver código, ou se `regras` olhar o relógio.
- Cada tipo tem um endereço só. Não há reexportação nos lugares antigos, então uma branch aberta que importe `Save` de `state/progress` precisa trocar o caminho ao juntar.

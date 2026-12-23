# 4. O registro de treino só acrescenta

Situação: aceita, registrada depois
Data: 2026-12-23

## Contexto

O app mostra os pontos fracos a partir de cada nota tocada. O histórico vale mais com o tempo, e as perguntas futuras ainda não são conhecidas.

## Decisão

Cada nota, tentativa e resposta vira um evento no IndexedDB, com `eid` próprio e versão do formato. Evento nunca é reescrito. Um resumo por habilidade é somado junto, para a tela não ler tudo.

Notas soltas podem ser apagadas depois de 400 dias; o resumo fica.

## Consequências

- Reenviar ao servidor não duplica.
- O formato existe em TypeScript e em Go. `api/testdata` mantém os dois iguais.
- Mudar um campo exige aumentar `VERSAO` e ler as duas formas.

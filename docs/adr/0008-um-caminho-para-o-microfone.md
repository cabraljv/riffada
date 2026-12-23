# 8. Um caminho só para o microfone

Situação: aceita
Data: 2026-12-23

## Contexto

Abrir a entrada é cheio de casos: a pessoa sai da tela enquanto o navegador pede permissão, o aparelho some no meio, o cabo volta. `useEscuta` já resolvia isso, mas `Tuner`, `ChordStep` e `InputPicker` tinham cada um a sua cópia.

O aviso de cabo desconectado era um campo único, `mic.onLost`. Quem escrevesse por último ficava com ele, e quem esquecesse não era avisado: na lição de montar acorde, soltar o cabo deixava a tela esperando um som que não viria.

## Decisão

- O aviso é de cada ouvinte: `mic.listen(onFrame, onPerda)`.
- Componentes escutam por `useEscuta`, que repassa por `onErro` tanto a falha ao abrir quanto a desconexão.
- Interpretar uma nota numa corda pedida (acertou? o que soou? onde fica no braço?) é `OuvidoDeCorda`, em `audio/corda.ts`, e não código de componente.

`useRetorno` continua chamando `mic.listen`, porque só mantém a entrada aberta e tenta de novo a cada clique. `usePlayer` também chamava, até tocar virar uma sessão sem React ([ADR 10](0010-sessao-sem-react.md)), que recebe a entrada de fora.

## Consequências

- Esquecer do cabo solto deixou de ser possível: `onErro` é obrigatório em `useEscuta`.
- `tests/arquitetura.test.ts` falha se outro arquivo de tela chamar `mic.listen`.

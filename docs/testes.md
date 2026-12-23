# Testes

Ficam em `tests/` e rodam no Vitest. Escolha o tipo mais barato que prova o que você quer.

| Quero provar | Como | Exemplo |
| --- | --- | --- |
| Uma regra | Função pura, sem mock | `braco.test.ts`, `treino.test.ts` |
| Que o app ouve certo | Fita sintetizada com `grava` e `escuta` | `judge.test.ts`, `parcial.test.ts` |
| Que uma lição é tocável | O guitarrista simulado toca o chart inteiro | `licoes.test.ts` |
| O comportamento de uma tela | happy-dom com o áudio trocado | `preparo.test.tsx`, `linha.test.tsx` |
| Sincronização | `fetch` de mentira e `fake-indexeddb` | `sincronia.test.ts` |
| As camadas | Leitura dos imports | `arquitetura.test.ts` |

## Som

`tests/guitarrista.ts` grava palhetadas numa fita, com chiado e, se quiser, distorção, e entrega quadro a quadro como o microfone:

```ts
const fita = grava([{ at: 0.5, notes: [{ string: 0, fret: 3 }] }], 2)
escuta(fita, (f) => juiz.hear(f.samples, f.rate, f.at))
```

A fita é limpa demais: não tem zumbido de rede, ruído da mão nem corda que começa desafinada. Ela pega regressão, mas não prova que funciona com uma guitarra. Isso só alguém tocando prova.

## Telas

- Comece o arquivo com `// @vitest-environment happy-dom`.
- Não há Web Audio no happy-dom: troque `src/audio/engine` com `vi.mock`. Para a entrada, troque `mic.listen` com `vi.spyOn`, como em `escuta-tela.test.tsx`.
- Procure pelo texto que a pessoa lê, não por classe de CSS.
- Zere o progresso com `useStore.getState().restore({ ...EMPTY, comecou: true })`.

## O que ainda falta

Não há teste num navegador de verdade: WebGL, Web Audio e permissão do microfone só são conferidos à mão. É a fase 5 do [plano](plano-refactoring.md).

# Testes

Ficam em `tests/` e rodam no Vitest. Escolha o tipo mais barato que prova o que você quer.

| Quero provar | Como | Exemplo |
| --- | --- | --- |
| Uma regra | Função pura, sem mock | `braco.test.ts`, `regras.test.ts` |
| Quanto o app paga por cada ação | O store com o relógio parado | `premios-store.test.ts` |
| Que o app ouve certo | Fita sintetizada com `grava` e `escuta` | `judge.test.ts`, `parcial.test.ts` |
| Que ele ouve certo uma guitarra de verdade | Recortes gravados, em `tests/reais` | `som-real.test.ts` |
| Que uma lição é tocável | O guitarrista simulado toca o chart inteiro | `licoes.test.ts` |
| Uma volta do começo ao resultado | `Sessao` em Node, com som, entrada e registro de mentira | `sessao.test.ts` |
| O comportamento de uma tela | happy-dom com o áudio trocado | `preparo.test.tsx`, `linha.test.tsx` |
| O que acontece quando o cabo sai | Aparelho de mentira | `cabo-solto.test.tsx`, `microfone.test.ts` |
| Sincronização | `fetch` de mentira e `fake-indexeddb` | `sincronia.test.ts` |
| As camadas | Leitura dos imports | `arquitetura.test.ts` |

## Som

`tests/guitarrista.ts` grava palhetadas numa fita, com chiado e, se quiser, distorção, e entrega quadro a quadro como o microfone:

```ts
const fita = grava([{ at: 0.5, notes: [{ string: 0, fret: 3 }] }], 2)
escuta(fita, (f) => juiz.hear(f.samples, f.rate, f.at))
```

A fita é limpa demais: não tem zumbido de rede, ruído da mão nem corda que começa desafinada. Ela pega regressão, mas não prova que funciona com uma guitarra.

Para isso existe `som-real.test.ts`, com guitarra elétrica gravada direto no cabo ([de onde veio e como recortar mais](../tests/reais/LEIA.md)). Mexeu em `detect.ts`, `judge.ts`, `parcial.ts` ou `afinador.ts`, os dois precisam passar. Os limites dele são o que o app consegue hoje: melhorou, aperte.

Ele ainda não cobre acorde aberto de seis cordas, distorção de pedal de verdade, microfone nem mão de iniciante. Isso só alguém tocando prova.

## Telas

- Comece o arquivo com `// @vitest-environment happy-dom`.
- Não há Web Audio no happy-dom: troque `src/audio/engine` com `vi.mock`. Para a entrada, use `tests/aparelho.ts`: uma placa de som de mentira que liga, toca e perde o cabo, por baixo do `Mic` de verdade. Exemplo em `cabo-solto.test.tsx`.
- Procure pelo texto que a pessoa lê, não por classe de CSS.
- Zere o progresso com `useStore.getState().restore({ ...EMPTY, comecou: true })`.

## O que ainda falta

Não há teste num navegador de verdade: WebGL, Web Audio e permissão do microfone só são conferidos à mão. É a fase 5 do [plano](plano-refactoring.md).

# Plano do refactoring

Começou em 23 de dezembro de 2026. A base é boa (sem ciclos, regras testadas), então nada é reescrito: cada fase é um PR que deixa o app funcionando igual e os testes passando.

| Fase | O que muda | Estado |
| --- | --- | --- |
| 0 | Documentação, lint e teste de camadas | feita |
| 1 | Um caminho só para escutar a guitarra | feita, falta conferir com guitarra |
| 2 | Regras fora do store e camadas sem dívida | feita |
| 3 | Sessão de tocar separada do React | feita, falta conferir com guitarra |
| 4 | Telas grandes divididas, pastas por funcionalidade | a fazer |
| 5 | Testes num navegador de verdade | a fazer |

## 2. Domínio

`state/store.ts` misturava guardar com decidir. As regras viraram funções puras em `src/regras`, com a hora recebida por parâmetro: prêmios, quanto cada coisa rende, memória dos acordes e o treino do dia, que estava em `music`. `Save` e os tipos dele desceram para `src/tipos`, que `music` pode usar. `DIVIDA` ficou vazia. O porquê está no [ADR 9](adr/0009-regras-fora-do-store.md).

`tests/premios-store.test.ts` foi escrito antes da mudança e passa igual depois dela.

## 3. Tocar

`ui/usePlayer.ts` cuidava de microfone, juiz, transporte, registro, teclado, tela cheia e câmera. Começar, ouvir, avaliar e terminar viraram a classe `Sessao`, em `src/tocar`, que recebe o som, a entrada e o registro de fora. `usePlayer` só a liga à tela, a barra de espaço é `useTeclaTocar`, e a câmera é `useVista`. O porquê está no [ADR 10](adr/0010-sessao-sem-react.md).

`tests/sessao.test.ts` toca uma volta inteira sem happy-dom e sem `vi.mock`. `tests/player.test.tsx` foi escrito antes da mudança e confere a ligação com a tela.

## 4. Telas

`LessonPage`, `Practice`, `Theory` e `teoria/Exercicio` guardam vários componentes no mesmo arquivo. Dividir primeiro, mover depois:

```
src/
  app/              rotas e inicialização
  funcionalidades/  licao, tocar, treino, musicas, teoria, afinador, acordes, colete
  dominio/          o que hoje é tipos e music
  conteudo/         o que hoje é data
  regras/           fica: precisa do conteúdo, então não cabe em dominio
  plataforma/       audio, log, conta, armazenamento
  tocar/            fica: a sessão não é tela
  ui/  three/       peças usadas por mais de uma funcionalidade
```

Mover arquivo briga com qualquer trabalho aberto. Esta fase espera as outras branches entrarem.

## 5. Navegador

Playwright com uma entrada de áudio falsa, em poucos fluxos: primeira visita, uma lição até o fim, afinar, importar uma cifra e tocar.

## Fora do plano

- A API: está bem dividida e testada.
- Trocar Zustand, CSS global ou roteador: nenhum deles é o que atrapalha hoje.
- Formatador automático: mudaria quase todas as linhas. Só depois da fase 4.

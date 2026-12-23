# Plano do refactoring

Começou em 23 de dezembro de 2026. A base é boa (sem ciclos, regras testadas), então nada é reescrito: cada fase é um PR que deixa o app funcionando igual e os testes passando.

| Fase | O que muda | Estado |
| --- | --- | --- |
| 0 | Documentação, lint e teste de camadas | feita |
| 1 | Um caminho só para escutar a guitarra | feita, falta conferir com guitarra |
| 2 | Regras fora do store e camadas sem dívida | a fazer |
| 3 | Sessão de tocar separada do React | a fazer |
| 4 | Telas grandes divididas, pastas por funcionalidade | a fazer |
| 5 | Testes num navegador de verdade | a fazer |

## 2. Domínio

`state/store.ts` mistura guardar com decidir. Saem dele para funções puras, com a hora recebida por parâmetro:

- fãs, níveis, guitarras e troféus (`award`);
- o que uma lição, música ou aula de teoria rende;
- a memória dos acordes (`practiced`, `rust`).

No mesmo passo, `Save` e os tipos dele descem para uma camada que `music` possa usar, e `music/setlist.ts`, que é planejamento e não música, sai de lá. Pronto quando `DIVIDA` estiver vazia.

## 3. Tocar

`ui/usePlayer.ts` cuida de microfone, juiz, transporte, registro, teclado, tela cheia e câmera. A sequência começar, ouvir, avaliar e terminar vira uma classe sem React, que recebe relógio, entrada e registro de fora. Sobra um hook que a liga à tela, e o teclado vira outro.

Pronto quando der para testar uma volta inteira sem happy-dom e sem `vi.mock`.

## 4. Telas

`LessonPage`, `Practice`, `Theory` e `teoria/Exercicio` guardam vários componentes no mesmo arquivo. Dividir primeiro, mover depois:

```
src/
  app/              rotas e inicialização
  funcionalidades/  licao, tocar, treino, musicas, teoria, afinador, acordes, colete
  dominio/          o que hoje é music, mais as regras da fase 2
  conteudo/         o que hoje é data
  plataforma/       audio, log, conta, armazenamento
  ui/  three/       peças usadas por mais de uma funcionalidade
```

Mover arquivo briga com qualquer trabalho aberto. Esta fase espera as outras branches entrarem.

## 5. Navegador

Playwright com uma entrada de áudio falsa, em poucos fluxos: primeira visita, uma lição até o fim, afinar, importar uma cifra e tocar.

## Fora do plano

- A API: está bem dividida e testada.
- Trocar Zustand, CSS global ou roteador: nenhum deles é o que atrapalha hoje.
- Formatador automático: mudaria quase todas as linhas. Só depois da fase 4.

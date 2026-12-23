# Arquitetura

O app roda inteiro no navegador. A API guarda uma cópia do treino para quem cria conta; sem ela, tudo continua funcionando.

## Camadas

Cada pasta só importa das que estão abaixo dela.

```
main.tsx, App.tsx        abre o app, escolhe a tela, adota a guitarra ligada no cabo
  pages/                 uma tela por rota
    ui/                  componentes e hooks
      three/             guitarra e ícones 3D
      conta/             login e sincronização
      tocar/             uma volta, do começar ao resultado, sem React
        log/             registro de treino (IndexedDB)
          state/         guarda o progresso (Zustand + localStorage)
            regras/      fãs, troféus, memória dos acordes, treino do dia
              data/      lições, músicas, exercícios, prêmios
            audio/       som, microfone, avaliação
              music/     notas, acordes, cifra, evolução: regra pura
                tipos/   o formato do que fica guardado e o vocabulário comum
```

O que cada uma pode importar está em `tests/arquitetura.test.ts`, que falha se alguém furar. A lista `DIVIDA`, de exceções, está vazia e deve continuar assim.

| Pasta | Pode | Não pode |
| --- | --- | --- |
| `tipos` | só tipos: `Save`, `Mode`, `Tone`, `IconName` | ter código que roda |
| `music` | funções puras sobre notas, tempo e evolução | React, navegador, Zustand |
| `data` | conteúdo escrito à mão e buscas nele | guardar estado |
| `regras` | decidir o que o treino rende e o que treinar hoje, com a hora recebida por parâmetro | olhar o relógio, guardar |
| `audio` | Web Audio, detecção e avaliação | saber que tela está aberta |
| `tocar` | conduzir uma volta, do começar ao resultado | conhecer React ou navegador |
| `state` | guardar e ler o progresso | desenhar, decidir quanto algo vale |
| `ui` | desenhar e reagir | conter regra que daria para testar sem tela |
| `pages` | montar a tela da rota | ser importada por `ui` |

## Do dedo ao resultado

```
guitarra ─► mic ─► quadros de 8192 amostras ─► Judge ─► Outcome ─► tela
             │     com nível e palhetada         ▲          └────► log
             └─► retorno (som no fone)           │
Chart ─► Transport ─► engine (banda e guia) ─────┘
          relógio do áudio
```

1. `audio/mic.ts` abre a entrada uma vez e a divide entre quem estiver ouvindo. Um AudioWorklet entrega blocos seguidos de 1024 amostras, cada um com o horário exato.
2. `audio/transport.ts` agenda a banda e diz em que tempo da música estamos, sempre pelo relógio do áudio ([ADR 2](adr/0002-relogio-do-audio.md)).
3. `audio/judge.ts` compara o que soou com o `Chart` e aprende o atraso do aparelho. Não sabe de onde vem o som: nos testes, vem de uma fita sintetizada.
4. `tocar/sessao.ts` junta tudo: abre a entrada, liga a banda, avalia, registra e chega ao resultado. Recebe o som, a entrada e o registro de fora, e não conhece a tela ([ADR 10](adr/0010-sessao-sem-react.md)).
5. `ui/usePlayer.ts` liga a sessão à tela.

O que muda a cada quadro (posição da música, medidor) passa por `Signal` ou direto no DOM, sem renderizar o React.

### Escutar a guitarra

Componentes usam `useEscuta(on, onFrame, onErro)`, que abre a entrada, fecha ao sair e avisa por `onErro` se ela não abrir ou se o cabo sair no meio. Para tocar uma música inteira, quem abre a entrada é a `Sessao`. Só `useRetorno` fala direto com `mic`, porque apenas mantém a entrada aberta para o som no fone. Ver [ADR 8](adr/0008-um-caminho-para-o-microfone.md).

## Do treino ao troféu

```
tela ─► store.finishLesson(id, nota)
          ├─ ganhos.licao(save, lição, nota, agora) ─► o que muda e quantos fãs rende
          ├─ premios.premiar(save, fãs, agora) ──────► fãs, troféus e avisos novos
          └─ grava tudo de uma vez
```

O store lê o relógio uma vez por ação, chama as regras e grava. `regras/ganhos.ts` diz quanto cada coisa rende, `regras/premios.ts` soma os fãs e confere troféus, níveis e guitarras, e `regras/memoria.ts` cuida da ferrugem dos acordes. Ver [ADR 9](adr/0009-regras-fora-do-store.md).

## Onde o treino fica

| O quê | Onde | Quem cuida |
| --- | --- | --- |
| Progresso (`Save`) | `localStorage` | `state/store.ts` |
| Cada nota tocada e o resumo por habilidade | IndexedDB | `log/log.ts` |
| Afinação conferida | `localStorage`, só deste aparelho | `state/afinacao.ts` |
| Vínculo com a conta, ou a escolha de ser convidado | `localStorage` | `conta/conta.ts` ([ADR 12](adr/0012-porta-de-entrada.md)) |
| Áudio das gravações | servidor, fora do git | `api/gravacoes.go`; onde a cifra cai em cada uma, `src/data/gravacoes` ([ADR 11](adr/0011-gravacoes-no-servidor.md)) |

Com conta, `conta.ts` junta o progresso em três vias (a última cópia comum, a daqui e a do servidor) e manda os eventos em lotes. O servidor recusa quem não leu a última versão, e o app junta de novo ([ADR 1](adr/0001-funciona-sem-servidor.md)).

`mudanca.ts` traz o treino do endereço antigo antes de o app carregar.

## API

Um pacote Go só, em `api/`, com um arquivo por assunto: `conta.go`, `progresso.go`, `eventos.go`, `leitura.go`, `limites.go`. O formato dos eventos existe nos dois lados; `api/testdata` tem os casos que os testes do app e da API conferem.

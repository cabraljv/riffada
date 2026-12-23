# Decisões de arquitetura

Um arquivo por decisão que alguém poderia desfazer sem saber o motivo. Decisão que mudou não se apaga: marque como substituída e aponte para a nova.

| Nº | Decisão | Situação |
| --- | --- | --- |
| [1](0001-funciona-sem-servidor.md) | O app funciona sem servidor | Aceita, registrada depois |
| [2](0002-relogio-do-audio.md) | O relógio do áudio é a verdade do tempo | Aceita, registrada depois |
| [3](0003-ouvido-proprio.md) | A avaliação usa a nota esperada e é testada com som sintético | Aceita, registrada depois |
| [4](0004-registro-so-acrescenta.md) | O registro de treino só acrescenta | Aceita, registrada depois |
| [5](0005-nomes-em-portugues.md) | Nomes em português e chaves antigas congeladas | Aceita, registrada depois |
| [6](0006-camadas-testadas.md) | Camadas cobradas por teste | Aceita |
| [7](0007-oxlint.md) | oxlint em vez de ESLint | Aceita |
| [8](0008-um-caminho-para-o-microfone.md) | Um caminho só para o microfone | Aceita |
| [9](0009-regras-fora-do-store.md) | Regras de progresso fora do store, e tipos no fundo | Aceita |
| [10](0010-sessao-sem-react.md) | Tocar é uma sessão sem React | Aceita |
| [11](0011-gravacoes-no-servidor.md) | Gravações no servidor, ligações no repositório | Aceita |
| [12](0012-porta-de-entrada.md) | O app abre numa porta, e convidado sempre passa | Aceita |

"Registrada depois" quer dizer que a decisão já estava no código e foi escrita em 23 de dezembro de 2026, a partir dele e dos comentários. Se o motivo original for outro, corrija.

## Modelo

```markdown
# N. A decisão, em uma frase

Situação: proposta | aceita | substituída pela N
Data: AAAA-MM-DD

## Contexto
O problema e o que limitava a escolha.

## Decisão
O que fazemos.

## Consequências
O que ficou melhor, o que ficou pior e o que passa a ser obrigatório.
```

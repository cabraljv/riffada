# 5. Nomes em português e chaves antigas congeladas

Situação: aceita, registrada depois
Data: 2026-12-23

## Contexto

O domínio é em português (palheta, casa, pestana, batida), e a maior parte do código já está assim. Uma parte mais antiga usa inglês (`strum`, `fret`, `finishLesson`). O app também já mudou de nome.

## Decisão

Nome novo é em português, com `use` e `on` do React. O que está em inglês só muda quando o arquivo for mexido por outro motivo.

As chaves do navegador (`state/chaves.ts`) guardam o primeiro nome do app e não mudam. O mesmo vale para rotas, campos de `Save` e campos de eventos.

## Consequências

- Os dois idiomas convivem por um tempo. O [glossário](../glossario.md) faz a ponte.
- Nome estranho numa chave ou campo salvo costuma ser proposital.

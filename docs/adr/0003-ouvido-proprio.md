# 3. A avaliação usa a nota esperada e é testada com som sintético

Situação: aceita, registrada depois
Data: 2026-12-23

## Contexto

Descobrir do zero quais notas soam numa guitarra com distorção e cordas ainda vibrando é difícil. Mas o app sempre sabe o que pediu.

## Decisão

O app não transcreve: compara o espectro antes e depois da palhetada e pergunta se a nota pedida nasceu ali. É código próprio em `audio/detect.ts`, `judge.ts` e `parcial.ts`, sem biblioteca. Na dúvida, não acusa: reclamar de quem tocou certo é pior do que deixar passar um deslize.

Os limites são conferidos por um guitarrista simulado que toca todas as lições.

## Consequências

- Mudar um limite mostra na hora quais lições deixam de passar.
- A suíte fica mais lenta: os testes de som são quase todo o tempo dela.
- Som sintético é limpo demais. Mudança aqui precisa ser conferida com guitarra de verdade: `tests/som-real.test.ts` faz isso com gravações, e o que ele não cobre está em [testes](../testes.md).

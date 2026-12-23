# 2. O relógio do áudio é a verdade do tempo

Situação: aceita, registrada depois
Data: 2026-12-23

## Contexto

Uma nota é "em cheio" com até 75 ms de desvio. `setTimeout` e `requestAnimationFrame` atrasam mais do que isso quando a tela engasga, e o som é agendado antes de sair.

## Decisão

A posição da música sai sempre de `engine.now` (o `currentTime` do AudioContext). O microfone carimba cada bloco com o mesmo relógio, dentro da thread de áudio. A tela só lê.

## Consequências

- A banda não atravessa e a avaliação não depende da taxa de quadros.
- Em segundo plano o navegador segura os temporizadores que agendam a banda, então a música para quando a aba some.
- Testes precisam controlar `engine.now`.

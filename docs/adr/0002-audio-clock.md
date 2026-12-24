# 2. The audio clock is the truth about time

Status: accepted, recorded afterwards
Date: 2026-12-23

## Context

A note is "perfect" up to 75 ms off. `setTimeout` and `requestAnimationFrame` are late by more than that when the screen stutters, and sound is scheduled before it comes out.

## Decision

The position in the song always comes from `engine.now` (the `currentTime` of the AudioContext). The microphone stamps each block with the same clock, inside the audio thread. The screen only reads it.

## Consequences

- The band never drifts, and judging does not depend on the frame rate.
- In the background, browsers hold back the timers that schedule the band, so the song stops when the tab is hidden.
- Tests need to control `engine.now`.

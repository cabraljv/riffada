# 8. A single path to the microphone

Status: accepted
Date: 2026-12-23

## Context

Opening the input is full of cases: the person leaves the screen while the browser asks for permission, the device disappears halfway, the cable comes back. `useListen` already handled that, but `Tuner`, `ChordStep` and `InputPicker` each had their own copy.

The warning about a disconnected cable was a single field, `mic.onLost`. Whoever wrote to it last owned it, and whoever forgot was never told: in the lesson that builds a chord, pulling the cable left the screen waiting for a sound that would never come.

## Decision

- The warning belongs to each listener: `mic.listen(onFrame, onLost)`.
- Components listen through `useListen`, which reports both a failure to open and a disconnection through `onError`.
- Making sense of a note on a requested string (was it right? what sounded? where is it on the neck?) is the job of `StringEar`, in `audio/string-ear.ts`, not of component code.

`useMonitor` still calls `mic.listen`, because it only keeps the input open and tries again on every click. `usePlayer` also did, until playing became a session without React ([ADR 10](0010-session-without-react.md)), which receives the input from outside.

## Consequences

- Forgetting about the loose cable is no longer possible: `onError` is required in `useListen`.
- `tests/architecture.test.ts` fails if another screen file calls `mic.listen`.

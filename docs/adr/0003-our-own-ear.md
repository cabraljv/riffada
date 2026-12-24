# 3. Judging uses the expected note and is tested with synthetic sound

Status: accepted, recorded afterwards
Date: 2026-12-23

## Context

Finding out from scratch which notes are ringing on a distorted guitar, with strings still vibrating, is hard. But the app always knows what it asked for.

## Decision

The app does not transcribe: it compares the spectrum before and after the stroke and asks whether the requested note was born there. It is our own code, in `audio/detect.ts`, `judge.ts` and `slip.ts`, with no library. When in doubt it does not accuse: complaining about someone who played it right is worse than letting a slip go.

The limits are checked by a simulated guitarist who plays every lesson.

## Consequences

- Changing a limit shows right away which lessons stop passing.
- The test suite is slower: sound tests take almost all of its time.
- Synthetic sound is too clean. A change here has to be checked with a real guitar: `tests/real-sound.test.ts` does that with recordings, and what it does not cover is in [testing](../testing.md).

# 9. Progress rules outside the store, and types at the bottom

Status: accepted
Date: 2026-12-23

## Context

`state/store.ts` decided how many fans each thing earns, which trophies come out and when a chord gets rusty, in the middle of the code that saves. To test one rule you had to set up the store and hope the clock helped.

The types of what is saved (`Save`, `Mode`) lived in `state` and `audio`, near the top. So `music`, which is the base, imported from above, and the practice of the day lived in `music` even though it needed the catalog of lessons and songs.

## Decision

Two new layers:

- `src/types`, below all others, with nothing but types: `Save` and its parts, `Mode`, `JudgedBy`, `Tone`, `AudioInput`, `IconName`. The initial value (`EMPTY`) and reading a backup stay in `state/progress.ts`.
- `src/rules`, between `data` and `state`, with pure functions that receive the progress and the time and return what changes. It sits above `data` because trophies and the practice of the day depend on the catalog. That is why it does not fit in `music`.

The store reads the clock once per action, calls the rule and writes everything in a single `set`. There used to be two, and between them the lesson was done but its fans were missing.

The time is a required parameter in `rules`, with no `= Date.now()`: the default let callers forget to pass it, and `pairForToday` did.

## Consequences

- A rule can be tested with any date and no store (`tests/rules.test.ts`).
- `tests/architecture.test.ts` fails if `types` contains code, or if `rules` looks at the clock.
- Each type has a single address. Nothing is re-exported from the old places.

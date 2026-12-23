# 14. Texts live in typed language files, not in the code

Status: accepted
Date: 2026-12-23

## Context

Everything the person reads was written inside components, lessons and rules, in Portuguese. The app needs to speak other languages, and most of its text is content (lessons, theory with generated questions), not labels.

## Decision

No library. A language is a folder in `src/i18n` with plain TypeScript objects, in the shape of the English one:

- `Texts = typeof en`. A key that is missing, or a function with the wrong parameters, does not pass the typecheck.
- `t` is a live binding to the texts of the current language. Sentences with values are functions, so each language decides its own word order and plurals.
- Changing the language draws the whole app from scratch (`Root` uses the language as `key`). It is rare, and nothing needs to subscribe to each text.
- Each language is downloaded only by who uses it.
- `music`, `rules`, `audio`, `play` and `data` hand out ids and values. The words come in at the last moment, in `ui` and `pages`.

The choice belongs to the browser (`riffada-language`), not to the account. Without one, the app goes by the browser and falls back to English.

Chord names are data and always the same (`Fmaj7`). How they are written is part of the language: in Portuguese, `chordLabel` shows `F7M`.

## Consequences

- `t` cannot be read in a constant at the top of a file: it would keep the language the app opened with.
- A new lesson needs its text in every language before it compiles. `tests/languages.test.ts` checks that the counts match (quiz options, steps, tips).
- The API answers with error codes, and the app translates them.

How to add a language is in [docs/i18n.md](../i18n.md).

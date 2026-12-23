# Riffada

Browser app to learn guitar. React 19, TypeScript, three.js, Zustand and Vite; the optional API is Go with Postgres. What the app does and how to run it is in the [README](README.md).

## Commands

```bash
npm run dev         # http://localhost:5173
npm run check       # lint, typecheck, build and tests: run it before saying you are done
npm run lint
npx vitest run --dir tests tuner judge   # only the files with these names
```

The whole suite takes about a minute, almost all of it in `lessons` and `practice-audio`, which play entire songs with a simulated guitarist. The API tests need Go and Postgres (see the README) and run in CI.

## Before you change something

- [docs/architecture.md](docs/architecture.md): layers, the path of the sound and where each thing lives.
- [docs/glossary.md](docs/glossary.md): the vocabulary of the code. Read it before touching strings, beats or judging.
- [docs/testing.md](docs/testing.md): how to test audio and screens.
- [docs/i18n.md](docs/i18n.md): where the texts are and how to add one.
- [docs/adr](docs/adr/README.md): why things are the way they are. A new decision that someone could undo without knowing the reason gets an ADR.
- [docs/refactoring-plan.md](docs/refactoring-plan.md): the refactoring under way, by phases.

## Rules

- **Layers:** each folder in `src` only imports from the ones below it. `tests/architecture.test.ts` enforces it. Its `DEBT` list is empty: do not add to it.
- **`src/music` is pure:** no React, browser, Zustand or hidden clock. A new rule is born there, with a test, and not inside a component.
- **`src/rules` decides, the store saves:** fans, trophies, chord memory and the practice of the day. As pure as `music`, and the time comes as a parameter.
- **Playing is `Session`** (`src/play/session.ts`), without React. What it uses from the browser comes in through the constructor.
- **The microphone in a component is `useListen`** (`src/ui/useListen.ts`). Do not call `mic.listen` directly.
- **The time of the song is `engine.now`**, the audio clock. Never `Date.now()` or `setTimeout` to decide whether a note was on time.
- **Strings:** in the code the index goes from 0 (low E) to 5 (high E); for the person it goes from 6th to 1st. Convert with `stringNumber`.
- **Through the microphone the app hears itself.** After making a sound, ignore the input for a moment, unless `cable` is on.
- **No text in the code.** What the person reads goes in `src/i18n`, in every language. Never read `t` at the top of a file.

## Do not break

- The keys in `src/state/keys.ts` and the `#/...` routes: changing them erases people's progress or breaks links.
- The shape of `Save` (`src/types/save.ts`): a new field needs a value in `EMPTY` (`src/state/progress.ts`), and the merge between devices (`src/account/merge.ts`) has to know what to do with it.
- The events (`src/log/events.ts`): only add. If the format changes, raise `EVENT_VERSION` and check `api/events.go`, which reads the same fields.
- `src/legacy`: it converts data stored before the app was in English. Entries are never edited or removed.
- Ids of lessons, steps, songs, exercises and trophies: they are in the history of the people who use the app.
- Applied migrations in `api/migrations`: create another one instead of editing.

## Style

- Everything in English: names, comments, tests, docs, commits. Portuguese only in `src/i18n/pt`, `src/legacy` and the old data in the tests.
- A comment explains why, not what the line does.
- Text on screen is short and says what to do now.
- Full-screen desktop comes first (check at 1920x1000); the phone must not break.
- Synthetic sound hides the problems of a real guitar. After a change to the app's ear, `tests/real-sound.test.ts` has to pass too, and someone has to play before it is called done: say so instead of assuming.

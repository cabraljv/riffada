# Testing

Tests live in `tests/` and run on Vitest. Pick the cheapest kind that proves what you want.

| I want to prove | How | Example |
| --- | --- | --- |
| A rule | Pure function, no mocks | `fretboard.test.ts`, `rules.test.ts` |
| How much the app pays for each action | The store with a stopped clock | `awards-store.test.ts` |
| That the app hears right | A synthesized tape, with `recordTape` and `listenTo` | `judge.test.ts`, `slip.test.ts` |
| That it hears a real guitar right | Recorded clips, in `tests/real` | `real-sound.test.ts` |
| That a lesson can be played | The simulated guitarist plays the whole chart | `lessons.test.ts` |
| One run from start to result | `Session` in Node, with fake sound, input and log | `session.test.ts` |
| How a screen behaves | happy-dom with the audio replaced | `setup-screen.test.tsx`, `timeline.test.tsx` |
| What happens when the cable comes out | A fake device | `cable-unplugged.test.tsx`, `microphone.test.ts` |
| Sync | Fake `fetch` and `fake-indexeddb` | `sync.test.ts` |
| That old data survives | Data written by the old code, in `tests/fixtures` | `old-data.test.ts`, `api/migration_test.go` |
| That every language is complete | Goes through all the content in each one | `languages.test.ts` |
| The layers | Reads the imports | `architecture.test.ts` |

The whole suite takes about a minute, almost all of it in `lessons` and `practice-audio`, which play every song. While you work, run only what you need: `npx vitest run --dir tests tuner judge`.

## Sound

`tests/guitarist.ts` records strokes on a tape, with hiss and, if you want, distortion, and delivers it frame by frame like the microphone:

```ts
const tape = recordTape([{ at: 0.5, notes: [{ string: 0, fret: 3 }] }], 2)
listenTo(tape, (f) => judge.hear(f.samples, f.rate, f.at))
```

The tape is too clean: no mains hum, no hand noise, no string that starts out of tune. It catches regressions, but it does not prove that something works with a guitar.

That is what `real-sound.test.ts` is for, with an electric guitar recorded straight from the cable ([where it came from and how to clip more](../tests/real/README.md)). If you touched `detect.ts`, `judge.ts`, `slip.ts` or `tuner-ear.ts`, both have to pass. Its limits are what the app manages today: if you made it better, tighten them.

It does not cover open six-string chords, distortion from a real pedal, a microphone or the hand of a beginner. Only someone playing proves that.

## Screens

- Start the file with `// @vitest-environment happy-dom`.
- There is no Web Audio in happy-dom: replace `src/audio/engine` with `vi.mock`. For the input, use `tests/device.ts`: a fake sound card that connects, plays and loses its cable, underneath the real `Mic`. There is an example in `cable-unplugged.test.tsx`.
- `tests/setup.ts` puts the app in English. Use `setLanguage` in a test that needs another language.
- Look for the text the person reads, not for a CSS class.
- Reset the progress with `useStore.getState().restore({ ...EMPTY, started: true })`.

## API

The Go tests need a Postgres, and they erase the database they are given:

```bash
TEST_DATABASE_URL="postgres://guitar:guitar@localhost:5432/test?sslmode=disable" go test ./...
```

Without the variable they are skipped. CI runs them on every push.

Without Go installed, Docker is enough. With the `guitar-db` container of the [README](../README.md) running, from the root of the repository:

```bash
docker exec guitar-db createdb -U guitar test
docker run --rm --network container:guitar-db -v "$PWD:/src" -w /src/api -e TEST_DATABASE_URL="postgres://guitar:guitar@localhost:5432/test?sslmode=disable" golang:1.27 go test ./...
```

## What is missing

There is no test in a real browser: WebGL, Web Audio and the microphone permission are only checked by hand. That is phase 5 of the [plan](refactoring-plan.md).

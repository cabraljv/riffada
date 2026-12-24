# Architecture

The app runs entirely in the browser. The API keeps a copy of the practice data for people who create an account; without it, everything still works.

## Layers

Each folder only imports from the ones below it.

```
main.tsx, App.tsx        opens the app, picks the screen, adopts the guitar plugged in
  pages/                 one screen per route
    ui/                  components and hooks
      three/             3D guitar and icons
      account/           login and sync
      play/              one run, from start to result, without React
        log/             practice log (IndexedDB)
          state/         keeps the progress (Zustand + localStorage)
            rules/       fans, trophies, chord memory, practice of the day
              data/      lessons, songs, exercises, rewards
                i18n/    every text the person reads, one folder per language
            audio/       sound, microphone, judging
              music/     notes, chords, chord sheets, progress: pure rules
                legacy/  words of the data stored before the app was in English
                types/   the shape of what is stored and the shared vocabulary
```

What each one may import is in `tests/architecture.test.ts`, which fails if someone breaks it. The list of exceptions, `DEBT`, is empty and should stay that way.

| Folder | Does | Does not |
| --- | --- | --- |
| `types` | types only: `Save`, `Mode`, `Tone`, `IconName` | contain code that runs |
| `legacy` | turn data stored in Portuguese into the current shape ([ADR 13](adr/0013-english-names-and-old-data.md)) | get new words |
| `music` | pure functions about notes, time and progress | use React, the browser or Zustand |
| `i18n` | hold the texts and the language in use ([how to add one](i18n.md)) | decide anything |
| `data` | handwritten content and lookups in it | keep state |
| `rules` | decide what practice earns and what to practice today, with the time as a parameter | look at the clock, save |
| `audio` | Web Audio, detection and judging | know which screen is open |
| `play` | lead one run, from start to result | know React or the browser |
| `state` | save and read the progress | draw, decide how much something is worth |
| `ui` | draw and react | hold a rule that could be tested without a screen |
| `pages` | put together the screen of a route | be imported by `ui` |

`music`, `rules`, `audio` and `play` hand out ids and values, never sentences. The words come in at the last moment, in `ui` and `pages`, through `src/ui/content.ts` and `t`.

## From the finger to the result

```
guitar ─► mic ─► frames of 8192 samples ─► Judge ─► Outcome ─► screen
           │     with level and stroke       ▲         └─────► log
           └─► monitor (sound in the         │
               headphones)                   │
Chart ─► Transport ─► engine (band, guide) ──┘
          audio clock
```

1. `audio/mic.ts` opens the input once and shares it with whoever is listening. An AudioWorklet delivers consecutive blocks of 1024 samples, each with its exact time.
2. `audio/transport.ts` schedules the band and tells which beat of the song we are on, always by the audio clock ([ADR 2](adr/0002-audio-clock.md)).
3. `audio/judge.ts` compares what sounded with the `Chart` and learns the delay of the device. It does not know where the sound comes from: in the tests, it comes from a synthesized tape.
4. `play/session.ts` puts it all together: opens the input, starts the band, judges, logs and reaches the result. It receives the sound, the input and the log from outside, and does not know the screen ([ADR 10](adr/0010-session-without-react.md)).
5. `ui/usePlayer.ts` connects the session to the screen.

What changes on every frame (position in the song, meter) goes through `Signal` or straight to the DOM, without rendering React.

### Listening to the guitar

Components use `useListen(on, onFrame, onError)`, which opens the input, closes it on the way out and calls `onError` if it does not open or if the cable comes out. To play a whole song, `Session` is the one that opens the input. Only `useMonitor` talks straight to `mic`, because it just keeps the input open for the sound in the headphones. See [ADR 8](adr/0008-one-path-to-the-microphone.md).

## From practice to trophy

```
screen ─► store.finishLesson(id, score)
            ├─ earnings.lesson(save, lesson, score, now) ─► what changes and how many fans it earns
            ├─ awards.grantAwards(save, fans, now) ───────► new fans, trophies and notices
            └─ saves everything at once
```

The store reads the clock once per action, calls the rules and saves. `rules/earnings.ts` says how much each thing earns, `rules/awards.ts` adds up the fans and checks trophies, levels and guitars, and `rules/memory.ts` takes care of chords getting rusty. See [ADR 9](adr/0009-rules-outside-the-store.md).

## Where the practice data lives

| What | Where | Who takes care of it |
| --- | --- | --- |
| Progress (`Save`) | `localStorage` | `state/store.ts` |
| Every note played and the summary by skill | IndexedDB | `log/log.ts` |
| Tuning already checked | `localStorage`, this device only | `state/tuning.ts` |
| Language | `localStorage`, this device only | `i18n/index.ts` |
| Link to the account, or the choice to be a guest | `localStorage` | `account/account.ts` ([ADR 12](adr/0012-front-door.md)) |
| Audio of the recordings | server, outside git | `api/recordings.go`; where the chord sheet falls in each one, `src/data/recordings` ([ADR 11](adr/0011-recordings-on-the-server.md)) |

With an account, `account.ts` does a three-way merge of the progress (last common copy, the one here, the one on the server) and sends the events in batches. The server refuses whoever has not read the latest version, and the app merges again ([ADR 1](adr/0001-works-without-a-server.md)).

`take-old-data.ts` converts what was stored in Portuguese, and `old-address.ts` brings the practice and the login from the addresses where the app used to be ([ADR 16](adr/0016-app-at-its-own-address.md)). Both run before the app loads.

## Landing page

`landing/` is a second page of the same build. nginx serves it at riffada.cabraljv.dev, and in development it is at `/landing/`. It has no React and borrows the real pieces of the app: the 3D guitar, the sound, the highway, the microphone and the icons. Visitors can play their own guitar there: `landing/ear.ts` names the note or chord without knowing what to expect, and stays quiet when in doubt. Its texts are in `landing/copy.ts`, so nothing it imports may read `t`: `tests/landing.test.ts` checks that, and that the numbers it states match the content.

## API

A single Go package in `api/`, with one file per subject: `account.go`, `progress.go`, `events.go`, `read.go`, `recordings.go`, `limits.go`. The format of the events exists on both sides; `api/testdata` has the cases that both the app tests and the API tests check.

Errors come as `{ "error": code, "message": text }`. The app translates the code; the message is for whoever calls the API directly.

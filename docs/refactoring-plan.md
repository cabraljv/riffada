# Refactoring plan

It started on 23 December 2026. The base is good (no cycles, rules with tests), so nothing gets rewritten: each phase is a PR that leaves the app working the same and the tests passing.

| Phase | What changes | State |
| --- | --- | --- |
| 0 | Documentation, lint and the layers test | done |
| 1 | A single path to listen to the guitar | done, still to be checked with a guitar |
| 2 | Rules outside the store, and layers without debt | done |
| 3 | Playing session separated from React | done, still to be checked with a guitar |
| - | Code, data and docs in English, texts in language files | done ([ADR 13](adr/0013-english-names-and-old-data.md), [ADR 14](adr/0014-texts-in-language-files.md)) |
| 4 | Big screens split, folders by feature | to do |
| 5 | Tests in a real browser | to do |

## 2. Domain

`state/store.ts` mixed saving with deciding. The rules became pure functions in `src/rules`, with the time as a parameter: awards, how much each thing earns, chord memory and the practice of the day, which was in `music`. `Save` and its types went down to `src/types`, which `music` may use. `DEBT` became empty. The reason is in [ADR 9](adr/0009-rules-outside-the-store.md).

`tests/awards-store.test.ts` was written before the change and passes the same after it.

## 3. Playing

`ui/usePlayer.ts` took care of microphone, judge, transport, log, keyboard, full screen and camera. Starting, listening, judging and finishing became the `Session` class, in `src/play`, which receives the sound, the input and the log from outside. `usePlayer` only connects it to the screen, the space bar is `usePlayKey`, and the camera is `useGuitarView`. The reason is in [ADR 10](adr/0010-session-without-react.md).

`tests/session.test.ts` plays a whole run without happy-dom and without `vi.mock`. `tests/player.test.tsx` was written before the change and checks the connection to the screen.

## 4. Screens

`LessonPage`, `Practice`, `Theory` and `theory/Exercise` keep several components in the same file. Split first, move later:

```
src/
  app/        routes and startup
  features/   lesson, player, practice, songs, theory, tuner, chords, vest
  domain/     what is types and music today
  content/    what is data today
  rules/      stays: it needs the content, so it does not fit in domain
  platform/   audio, log, account, storage
  play/       stays: the session is not a screen
  i18n/       stays
  ui/ three/  pieces used by more than one feature
```

Moving files clashes with any open work. This phase waits for the other branches to land.

## 5. Browser

Playwright with a fake audio input, in a few flows: first visit, one lesson to the end, tuning, importing a chord sheet and playing.

## Out of the plan

- The API: it is well divided and tested.
- Replacing Zustand, global CSS or the router: none of them is what gets in the way today.
- An automatic formatter: it would change almost every line. Only after phase 4.

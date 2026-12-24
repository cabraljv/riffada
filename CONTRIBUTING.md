# Contributing

Thank you for wanting to help. Riffada gets better with code, lessons, songs, translations and, above all, with people who play and say what the app got wrong.

## Report a problem

Open an [issue](https://github.com/cabraljv/riffada/issues/new/choose). If the app judged a note wrong, say which song or lesson it was, how the guitar was connected (microphone, audio interface, multi-effects) and what you played. That is what we need to reproduce it.

Found a security problem? Open an issue saying only that you found one, without the details, and we will set up a private way to talk.

## Send a change

1. For anything bigger than a fix, open an issue first, so nobody works for nothing.
2. Install [Node](https://nodejs.org) 22 or newer, fork the repository and run `npm install` and `npm run dev`.
3. Make the change on a branch. Keep it about one thing.
4. Run `npm run check`. It runs lint, typecheck, build and tests.
5. Open the pull request and fill in the template. Screens need a screenshot.

Riffada is under the [AGPL-3.0](LICENSE). By sending a change you agree to publish it under the same license, and you say that it is yours to give. You keep the copyright of what you wrote.

You do not need Go or Postgres unless you touch `api/`. CI runs those tests on every pull request.

## Where to start

- [Architecture](docs/architecture.md): how the code is organized.
- [Glossary](docs/glossary.md): what the words in the code mean.
- [Testing](docs/testing.md): how to test audio and screens without a guitar.
- [Decisions](docs/adr/README.md): why things are the way they are.

The rules that the tests enforce are short: each folder only imports from the ones below it, `src/music` and `src/rules` are pure, and every text is in `src/i18n`.

### Translate

You do not need to know how to program. See [how to add a language](docs/i18n.md).

### Add songs and lessons

- **Songs** go in `src/data/songs`. Send only the chords and the structure of the song, simplified. No lyrics, no note-by-note solos and no audio: they belong to someone. Melodies have to be in the public domain or yours.
- **Lessons** go in `src/data/curriculum`, with the texts in `src/i18n`. A lesson only uses chords taught before it, and the tests check that a simulated guitarist can play it.

### Touch the ear of the app

What decides whether a note was right is in `src/audio`. The tests use synthetic strings and [real recordings](tests/real/README.md), but no test replaces a guitar. Say in the pull request what you played, on which guitar and with which input. If you could not play, say that too.

## Style

- Code, comments, commits and issues in English.
- A comment explains why, not what the line does.
- Follow the file you are in. There is no automatic formatter yet.

# Riffada

**Learn rock and metal guitar in your browser. Plug in, play, and the app tells you which notes were right.**

[![check](https://github.com/cabraljv/riffada/actions/workflows/check.yml/badge.svg)](https://github.com/cabraljv/riffada/actions/workflows/check.yml)

Riffada is a free, open alternative to paid apps like Yousician and Rocksmith. It listens to a real guitar, through the microphone or a cable, and there is nothing to install. In English and Portuguese.

**[Play now](https://app-riffada.cabraljv.dev)** · [See what it does](https://riffada.cabraljv.dev) · [Contribute](CONTRIBUTING.md) · [Translate](docs/i18n.md)

![The highway on fire: chords coming from the right, with their names, and the fingers shown on a 3D guitar](docs/images/play.webp)

## What you can do

| | |
| --- | --- |
| ![A dashed line joining the patches of the lessons in the Garage stage](docs/images/tour.webp) | ![A G chord built finger by finger on a 3D guitar, with a red mark on the string that did not sound](docs/images/lesson.webp) |
| **Follow the tour.** 50 lessons on 6 stages, from the garage to the festival. Each one becomes a patch on your vest. Already play? Mark what you know and skip it. | **Learn each chord by ear.** Place one finger at a time on a 3D guitar. The app listens string by string and tells you which one is muffled. |
| ![Twelve pedals, with overdrive, chorus and echo turned on](docs/images/tone.webp) | ![The headstock of a guitar, asking to tighten the peg of the low E string](docs/images/tuner.webp) |
| **Get your sound.** With a cable, your guitar comes back in the headphones through an amp and 12 pedals. Pick one of 12 ready-made pedalboards or build your own. | **Tune up.** The tuner shows which peg to turn, and which way. |
| ![The major scale drawn as a shape on a clock with twelve notes](docs/images/theory.webp) | ![The practice screen of an exercise, with a chart that climbs from 60 to 90 bpm](docs/images/practice.webp) |
| **Understand the why.** 30 theory lessons, with the math behind the music and exercises generated on the spot. | **Practice what matters.** 17 exercises with history, records and the next target, and a setlist for each day built from what you miss the most. |

There is also:

- **58 songs**, sorted by what you can already play. Bring any other by pasting a chord sheet or a tab: change the key, use a capo, or play an easy version with the chords you know.
- **Real judging.** Each note is right, early, late, or another note. In a chord, the app says which string failed. At the end, it offers to practice only the part that went wrong.
- **Your own highway.** Vertical or horizontal, with frets or chord names. Ten perfect notes in a row set it on fire.
- **Playing along with the recording** of a song, at any speed, in the key of your guitar. You bring the audio: [see below](#play-along-with-recordings).
- **An optional account** that syncs your practice between devices. As a guest, nothing leaves your browser.

It works on phones too:

![The tour, a theory lesson and the tuner on a phone](docs/images/phone.webp)

## Connect your guitar

| You have | What works |
| --- | --- |
| Only a microphone | Everything except hearing your guitar with effects. Use headphones, so the app does not hear itself |
| An audio interface, or a multi-effects or amp with USB | Everything. It is also more precise |
| No guitar right now | Theory, and playing songs by tapping the rhythm |

Browsers only allow the microphone on `https` or `localhost`.

## Run it on your computer

You need [Node](https://nodejs.org) 22 or newer.

```bash
git clone https://github.com/cabraljv/riffada.git
cd riffada
npm install
npm run dev      # http://localhost:5173
```

That is the whole app. `npm run build` leaves a static site in `dist`, which works on any host and in any folder.

### With accounts

Accounts and sync need the API, in Go, and a Postgres:

```bash
docker run -d --name guitar-db -p 5432:5432 -e POSTGRES_USER=guitar -e POSTGRES_PASSWORD=guitar postgres:17-alpine
cd api
DATABASE_URL="postgres://guitar:guitar@localhost:5432/guitar?sslmode=disable" ORIGINS=http://localhost:5173 PORT=8088 go run .
```

`npm run dev` forwards `/api` to port 8088. The migrations run by themselves when the API starts.

| Variable | What it is | Default |
| --- | --- | --- |
| `DATABASE_URL` | The Postgres to use | Required |
| `ORIGINS` | Other addresses that may call the API, separated by commas | `https://app-riffada.cabraljv.dev` |
| `PORT` | Port of the API | `8080` |
| `QUOTA_MB` | Practice log each account can store | `512` |
| `RECORDINGS_DIR` | Folder with the audio of the songs | `/gravacoes` |

### Play along with recordings

The repository only says where each chord falls in a recording. The audio stays with you, because it belongs to whoever made it. To link recordings you own, create a `.env.local`:

```bash
RIFFADA_RECORDINGS=C:/Users/you/Music/Folder   # the name of each file needs the title of the song
```

With `npm run dev` running, open http://localhost:5173/dev/link.html and link the songs. `dev/align.html` plays any of them with a click on top, to check by ear.

If you run a server, `npm run recordings` shows which files are missing there and `npm run recordings -- --send` sends them, over SSH. It reads `RIFFADA_SERVER=user@machine` from the same file. Only accounts you allow can listen:

```sql
UPDATE accounts SET hears_recordings = true WHERE name = '...';
```

## How it is built

React 19, TypeScript, three.js, Zustand and Vite. The sound is Web Audio, and the code that listens to the guitar was written for this app, without a library: it compares what it hears with the note it expects. The API is Go with Postgres.

| I want to change | Look at |
| --- | --- |
| Lessons, songs, exercises, trophies | `src/data` |
| What is written on the screen | `src/i18n` |
| What counts as right or wrong | `src/audio/judge.ts`, `src/audio/detect.ts`, `src/audio/slip.ts` |
| What happens while playing, from start to result | `src/play/session.ts` |
| The highway | `src/ui/hud/highway`, `src/music/highway.ts` |
| Chords, chord sheets and tabs | `src/music/chords.ts`, `src/music/sheet.ts` |
| Fans, trophies and the practice of the day | `src/rules` |
| Pedals and amp | `src/audio/pedals.ts`, `src/data/pedalboards.ts` |
| The 3D guitar and icons | `src/three` |
| Accounts and sync | `src/account`, `api` |
| The landing page, at `/landing/` in development | `landing` |

More in [architecture](docs/architecture.md), [glossary](docs/glossary.md), [testing](docs/testing.md) and [decisions](docs/adr/README.md).

Riffs are written in a short text, `string:fret*beats`. For example, `6:0. 6:3*1 5:2+4:2*2` is a muted low E, fret 3 for one beat, and two notes together for two beats.

```bash
npm run check    # lint, typecheck, build and tests
```

The tests play every lesson and song with a simulated guitarist, clean and distorted, and check the ear of the app against [recordings of a real guitar](tests/real/README.md).

## Contributing

Code, lessons, songs and translations are welcome, and so are people who play and say what the app got wrong. Start with [CONTRIBUTING.md](CONTRIBUTING.md).

## Releases

Every push goes through `check.yml`. A release publishes the landing page at riffada.cabraljv.dev and the app at app-riffada.cabraljv.dev, through `deploy.yml` and a runner on the maintainer's server. In a fork, only the checks run.

## Credits

- Songs by bands have only a simplified sequence of chords, with no lyrics or solos. Melodies are in the public domain or original.
- Test recordings are from [Guitar-TECHS](https://zenodo.org/records/14963133), CC BY 4.0.
- Fonts: Grenze Gotisch and Sofia Sans, from [Fontsource](https://fontsource.org), under the SIL Open Font License 1.1.

## License

Copyright (C) 2026 João Victor Cabral and the Riffada contributors.

Riffada is free software under the [GNU Affero General Public License, version 3](LICENSE). You can use it, change it and share it. If you give someone a changed version, or let people use one over the network, you have to offer them its source code under the same license. In a fork, point `SOURCE_URL`, in `src/ui/version.ts`, and the links in `landing/` to your own repository.

The fonts and the test recordings, listed in the credits, keep their own licenses. The reasons for the choice are in [ADR 15](docs/adr/0015-agpl-license.md).

# 11. Recordings on the server, links in the repository

Status: accepted
Date: 2026-12-23

## Context

The songs in the app only had the app's own band. Playing along with the recording means knowing the second where each beat falls, because no band keeps a perfect tempo: with a fixed bpm, "Knockin' on Heaven's Door" ends 0.7 s off.

The audio has owners, the site is public and anyone can sign up.

## Decision

- **The alignment is done once, on the computer of whoever maintains the app** (`dev/link.html`), without AI: beats by dynamic programming, notes by FFT, and Viterbi between the notes and the chord sheet. The same audio always gives the same result. What comes out is one JSON per song in `src/data/recordings`, with the name and the sha256 of the file.
- **The audio never goes into git.** It lives in a folder on the server, and the API only delivers it to accounts with `hears_recordings`. Nobody is born with access.
- **No access, no warning:** the song plays with the app's band, as before.
- **The clock is still the audio clock** ([ADR 2](0002-audio-clock.md)). `Chart.beatTimes` tells the second of each beat, and `music/clock.ts` converts. Highway, judge and metronome do not know there is a recording.
- **Speed and key** change by stretching the sound before playing (`audio/stretch.ts`), not with `playbackRate` on an `<audio>`, which starts outside the app's clock. The recording moves to the key of the person's guitar.

## Consequences

- A link only gets in if the sound supports the chord sheet. A single-note melody has to beat the other melodies by a clear margin, because in an orchestra a wrong melody scores almost the same: that is why hardly any classical piece is linked.
- A built-in chord sheet is usually just the verse or the chorus. Everywhere else the highway is empty and the song goes on.
- Changing the chords or bars of a linked song requires linking it again. `tests/recording.test.ts` fails if the link points to a section that does not exist.

# Usage review

A review made on 23 December 2026 by using the whole app in a browser, at 1920x1000 and 375x812, on the `entrada-com-conta` branch. The microphone was blocked, so nothing that depends on hearing a guitar was judged. File names are the ones from before the move to English.

## Bugs

Reproduced in the browser. "Read" means the cause was also confirmed in the code. Numbers 1, 4 and 5 were fixed on 23 December 2026, on the `fix-play-bugs` branch; number 4 also affected the speed ladder.

| # | What happens | Where | Read |
| --- | --- | --- | --- |
| 1 | Microphone denied: the song plays on, scoring turns off and stays off, and the explanation is hidden under the full-screen highway | `src/tocar/sessao.ts`, `src/ui/Player.tsx`, `src/styles/tela.css` | Yes |
| 2 | The tap box covers the strike line on the vertical highway | `src/styles/tela.css`, `src/styles/pista.css` | |
| 3 | On a phone, the song opens with the highway off screen | `src/pages/musicas/Aquecimento.tsx` | |
| 4 | One scoring preference for everything: marking chord cards yourself also turns off scoring in songs | `src/ui/useEscuta.ts` | Yes |
| 5 | After drilling the failed bars at 60%, the whole song stays at 60% | `src/ui/Player.tsx` | Yes |
| 6 | With one known chord, the card deck says 3 chords and shows 1 | `src/ui/treino/Cartas.tsx` | |
| 7 | Theory answers with a single note draw a blank bar | `src/ui/teoria/partes.tsx` | |
| 8 | The roadmap opens scrolled down after the first visit | | |

Suspected, not reproduced: `src/ui/useGravacao.ts` asks for `/api/...` while the rest of the app uses `./api/...`, so recordings would fail if the app moved to a subfolder.

## Experience

1. The first sound comes too late, as in the [onboarding plan](onboarding.md). The denied microphone should be part of its phase 1.
2. The setlist of the first day asks for chord changes and a band jam from someone who marked nothing as known.
3. Songs keep no best result or history.
4. Without a USB input, the amp page shows no pedals at all.
5. The scale lab has no fretboard, only a clock and a piano.
6. A theory lesson can be finished with 1 right answer out of 8.
7. Buttons cover the first frets while the player is stopped.
8. The easy version of an imported song can still contain barre chords.
9. Keyboard focus is lost after each lesson step.

## Worth building next

By value for effort: licence and contributor guide, the short onboarding, best score per song, Guitar Pro or MusicXML import, more complete public domain songs, and a published detection test with real guitars.

## What we can say in public

- True: 50 lessons on 6 stages, 58 songs (24 public domain or traditional), 17 exercises, 30 theory lessons, 12 pedals, works without an account.
- Not true or not proven: full songs (they last 15 to 83 seconds and the band songs are simplified chord loops), real recordings (the audio is private), offline use, detection accuracy or latency figures.
- Not until there is a licence: "open source".

# Onboarding plan

Status: proposal, nothing here is built yet. Written on 23 December 2026.

The goal: someone opens Riffada for the first time and, within five minutes, has a guitar the app can hear, in tune, and has played a riff with a band behind it. Everything else can wait until it is needed.

## Where we are

| Step today | What happens | Problem |
| --- | --- | --- |
| Entry screen | Create account, log in or continue as guest | Fine |
| "What can you already play?" | A grid with all 50 lessons to tick | A beginner does not know what most of them mean |
| Roadmap | First lesson: name the parts of the guitar | No playing. The first open string comes in lesson 3, after about 9 minutes. The first riff is lesson 10, after almost an hour |
| Audio input | Detected when a USB device looks like a guitar; otherwise a small button in the header | The first time the app needs to hear you, the browser asks for the microphone with no explanation |
| Left-handed, capo, daily goal, pedals, highway style | Settings at the bottom of the Vest page, or inside the player | Left-handed changes every 3D guitar and is found by accident |

The good news is that most pieces exist: the guided tuner, the input test, the left-handed switch, one-finger riffs, the band, the highway and the "already know it" roadmap. The work is mostly order, not new features.

### What others do

- Yousician starts with [a few questions about you and your goals](https://americansongwriter.com/yousician-review/), and early lessons can be [skipped if they are too easy](https://support.yousician.com/hc/en-us/articles/204738362-Get-started-with-Yousician-guitar).
- Rocksmith+ opens with [a short setup: pick the instrument, tune it, check that the app can hear it](https://www.rollingstone.com/product-recommendations/electronics/rocksmith-plus-ubisoft-pc-review-1234595472/).

This comes from reviews and support pages, not from using the apps side by side. Worth doing before building phase 2.

## Proposal

### First run: from the door to the first riff

One full-screen step at a time, one decision each. Every step can be skipped and picked up later.

1. **How much do you play?** Never touched one / know a few chords / play already. Only the last two see the lesson grid, already ticked up to their level.
2. **Which hand?** Right or left. The 3D guitar flips on the spot.
3. **Plug in.** Three choices: USB pedal or interface, microphone, no guitar right now. Explain why the browser will ask for the microphone *before* it asks. Then "play any string", with the level bars moving. Success is the app naming the note.
4. **Tune.** The existing guided tuner.
5. **Your first riff.** One string, two or three frets, slow, drums on. The highway is explained while it plays, one idea at a time: this line is now, this number is the fret, this colour is the finger.
6. **First patch.** Sewn on the vest, then the roadmap opens with lesson 1.

"No guitar right now" skips 3 and 4 and plays the riff by tapping the rhythm, so the person still sees what the app is.

### Learning the rest when it matters

No tour of the interface. Each tip shows once, at the moment it helps, and never covers a song that is playing.

| Moment | Tip |
| --- | --- |
| First song with chords | A block with a name is a chord; the arrow is the strum direction |
| First bad run | Lower the speed, or practise only the part that failed |
| Guitar plugged in by cable for the first time | You can hear yourself through the computer, with pedals |
| Third day in a row | What the streak and the daily goal are |
| Chord not played for a while | What rust means |
| Guest after the first patch | Your practice lives only in this browser: create an account |

### Settings in one place

- A settings page of its own, reachable from the navigation: sound, playing, me, data. Today they share the Vest page with trophies.
- "Set up my guitar again" there, reopening steps 2 to 4.
- A plain answer when the app cannot hear anything: permission denied, wrong device, volume at zero.

## What it needs

- **State:** which steps were done and which tips were seen. The guitar setup belongs to the device; level and seen tips belong to the account, with a merge rule.
- **Text:** born inside the translation system, in Portuguese and English.
- **Measuring:** the training log already records screens and lessons. Add one event per onboarding step (started, finished, skipped) to see where people give up. Guests' data stays in their browser, so this only shows people with an account.

## Phases

| Phase | Delivers | Depends on |
| --- | --- | --- |
| 1 | Level, hand, plug in, tune, first riff | English codebase and translations merged |
| 2 | Highway explained during the first riff, first patch | Phase 1, and a test with a real guitar |
| 3 | One-time tips | Phase 1 |
| 4 | Settings page and "cannot hear you" help | Can go in parallel with 3 |

Phase 1 is worth shipping alone: it fixes the hour before the first riff and the microphone prompt nobody expects.

## How we know it worked

- A person who has never used it plays the first riff within five minutes, without help. Watch three people do it.
- Nobody reaches a song without the app having heard one note, unless they chose to play without a guitar.
- Synthetic sound cannot prove steps 3 to 5. They need a real guitar, both by cable and by microphone.

## Open decisions

1. **Is the first riff before or after the parts of the guitar?** Proposed: before. Playing first is the point.
2. **What is the first riff?** Proposed: an original one on the 6th string, shorter than "Portão aberto", so there are no rights to worry about.
3. **Do existing players see it?** Proposed: no, only the one-time tips.

# Glossary

The names below have one meaning in this code. Use them instead of a synonym. The Portuguese column helps to follow old issues and the Portuguese texts.

## Music

| Term | Portuguese | Means |
| --- | --- | --- |
| **Chart** | chart | A song or riff ready to play: events, meter, tempo, drums and tone (`music/chart.ts`). |
| **Event** (of a chart) | evento | An expected note or strum. Not to be confused with a log event. |
| **Beat** | tempo | Position in the song, in beats. Seconds appear as `at` or `s`. |
| **Bar** | compasso | A measure. |
| **String** | corda | In the code, an index from 0 (low E) to 5 (high E). For the person, from 6th to 1st. Convert with `stringNumber`. |
| **Fret** | casa | 0 is an open string. In a chord, below 0 is a string you do not play. |
| **Stroke** | palhetada | One pick movement: `d` down, `u` up. |
| **Strum** | batida | The pattern of strokes in a bar (`STRUMS`). |
| **Chord sheet**, `sheet` | cifra | Lyrics with the chords above them, as on Cifra Club or Ultimate Guitar. |
| **Tuning** | afinação | The six notes of the open strings, in MIDI. `offsets` is how far each string is from standard. |
| **Version** | versão | `easy`, `power` or `original`: the arrangement of an imported song. |

> **Careful with strings in the log.** In `note`, `target.notes[].string` is the index from 0 to 5. In `chord`, in `fretboard` and in `Slip`, `string` is the number from 1 to 6. That is how existing data is stored, so it cannot be made uniform without raising `EVENT_VERSION`.

## Playing and judging

| Term | Portuguese | Means |
| --- | --- | --- |
| **Mode** | avaliar | How the person is judged: `free` (not at all), `tap` (tapping the rhythm) or `mic` (the app listens). |
| **Judging**, `useJudging` | quem avalia | The mode chosen for songs (`judging`) and the one for practice (`judgingPractice`), which follows the songs while it is `auto`. |
| **Judge** | juiz | What compares the sound with the chart. |
| **Outcome** | resultado da nota | The answer for one note: `perfect`, `good` or `miss`, with the reason. |
| **Slip** | deslize | One string failed in a strum that, overall, was right. |
| **Lag** | atraso | The delay of the device, learned while the person plays. |
| **Cable** | cabo | The guitar comes in through a cable or USB: the app can make sound without hearing itself. |
| **Monitor** | retorno | The sound of the guitar back in the headphones. |
| **Pedal**, `Pedals` | pedal | An effect of the monitor and how much of it, from 0 to 1 (`audio/pedals.ts`). It does not change what the app hears to judge. |
| **Pedalboard** | pedaleira | In `data/pedalboards.ts`, an amp and pedals already set. |
| **Session** | sessão | Who leads one run, from start to result (`play/session.ts`). In the log, `session` is another thing: a period of using the app. |
| **Board** | painel | What the session tells the screen: whether it is playing, the count-in, the score, the result. |
| **Guide** | guia | The guitar the app plays along with you. |
| **Highway** | pista | Where the notes come from. `direction` is vertical or horizontal, and `chord` says whether it shows the frets or the name. It is a choice of this device. |
| **Fire** | fogo | Ten `perfect` notes in a row set the highway on fire. A `good` one already resets it, unlike the combo. |

## Progress

| Term | Portuguese | Means |
| --- | --- | --- |
| **Tour**, **stage** | turnê, palco | The roadmap of lessons and each group of it. |
| **Vest**, **patch** | colete, patch | The screen of achievements and the emblem of each lesson. |
| **Picks** | palhetas | The rating of a lesson or song, from 1 to 3. |
| **Fans** | fãs | The points. They raise your level and unlock guitars. |
| **Setlist** | setlist | The practice suggested for the day. The plan stays fixed until the day turns. |
| **Attempt** | tentativa | In the history, one run of an exercise. In the log, each time someone presses Play; `tid` links the notes to it. |
| **Paces** | ritmos | Average time to answer each chord card. Nothing to do with rhythm. |
| **Skill** | habilidade | The count of hits of one single thing: `chord:F`, `change:C>F`, `fret:5/2`. |
| **Strike** | golpe | One hit or miss of one skill. A note can give several. |
| **Log** | registro | The database with everything that was played. |
| **Door** | porta | The entry screen: account, login or guest. |
| **Link** | vínculo | Which account this browser is linked to and how far it has synced. In `data/recordings`, where a chord sheet falls in a recording. |

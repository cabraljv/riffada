# A real guitar

Clips from **Guitar-TECHS**, recorded with an electric guitar straight into the cable, with no amp and no effects, by professional musicians. It is the same kind of sound that comes from an audio interface or a multi-effects unit.

> Hegel Pedroza, Wallace Abreu, Ryan M. Corey and Iran R. Roman. *Guitar-TECHS: An Electric Guitar Dataset Covering Techniques, Musical Excerpts, Chords and Scales Using a Diverse Array of Hardware*. ICASSP 2025. <https://zenodo.org/records/14963133>

License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes made here: clipping, first channel only, 16 bits and half a second of silence at the start. The volume is the original one.

| File | What it is |
| --- | --- |
| `notes` | Four frets on each string, from open to the 19th |
| `chords` | Major triads on the three high strings, on two guitars, strummed slowly |
| `scale` | C scale, two notes per second |
| `fingerpicking` | A musical excerpt with strings ringing over each other |

The `.json` gives the time, string and fret of each stroke. It comes from a MIDI pickup, which notices the note 20 to 80 ms after the stroke: it is no good for checking timing precisely.

To make them again or to clip other parts, download the `directinput_*.wav` and `midi_*.mid` files from Zenodo, one folder per pack, and run `node dev/clip-real.mjs <folder>`.

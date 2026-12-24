import { CHORD_OK, chordMatch, chroma, spectrum } from '../src/audio/detect'
import { hearString } from '../src/audio/tuner-ear'
import { freqToMidi, NOTES, TUNING } from '../src/music/theory'

export type Frame = { samples: Float32Array; rate: number; onset: boolean; at: number }
/** What the visitor played: one note, or a whole chord by its name. */
export type Heard = { midi: number } | { chord: string }

const CHORDS = NOTES.flatMap((n) => [n, `${n}m`])
/** The attack is noise and still carries the previous note: wait for it to settle. */
const SETTLE = 0.2
const GIVE_UP = 0.7

/**
 * Three high notes of a chord repeat together at the period of a much lower note that nobody played. In a real note, one
 * of the first harmonics is strong.
 */
function rings(samples: Float32Array, rate: number, freq: number) {
  const mag = spectrum(samples)
  const hz = rate / samples.length
  const around = (f: number) => Math.max(...mag.subarray(Math.floor((f * 0.97) / hz), Math.ceil((f * 1.03) / hz) + 1))
  return Math.max(around(freq), around(freq * 2)) > 0.12 * mag.reduce((a, b) => Math.max(a, b), 0)
}

/**
 * Names what someone plays without knowing what to expect. The app itself is always asked "was this the right note?",
 * which is easier; here it only speaks when the sound is clear, and says nothing when in doubt.
 */
export class FreeEar {
  private since: number | null = null
  private last = ''

  /** One answer per stroke, or null while there is none. */
  feed(f: Frame): Heard | null {
    if (f.onset) {
      this.since = f.at
      this.last = ''
    }
    if (this.since === null) return null
    const age = f.at - this.since
    if (age < SETTLE) return null
    if (age > GIVE_UP) return (this.since = null)
    const heard = this.name(f)
    // The same answer twice in a row, or it was just a passing sound.
    const key = JSON.stringify(heard)
    const sure = heard && key === this.last
    this.last = key
    if (!sure) return null
    this.since = null
    return heard
  }

  private name({ samples, rate }: Frame): Heard | null {
    const note = hearString(samples, rate, 1250)
    const midi = note ? Math.round(freqToMidi(note.freq)) : 0
    if (note && note.clarity > 0.93 && midi >= TUNING[0] && rings(samples, rate, note.freq)) return { midi }
    const c = chroma(samples, rate)
    const [best, second] = CHORDS.map((name) => ({ name, m: chordMatch(c, name) })).sort((a, b) => b.m - a.m)
    return best.m > CHORD_OK && best.m - second.m > 0.2 ? { chord: best.name } : null
  }
}

/** The easiest place to play a note: the closest to the nut. null when it is off the neck. */
export function placeOf(midi: number): { string: number; fret: number } | null {
  const places = TUNING.map((open, string) => ({ string, fret: midi - open })).filter((p) => p.fret >= 0 && p.fret <= 19)
  return places.sort((a, b) => a.fret - b.fret)[0] ?? null
}

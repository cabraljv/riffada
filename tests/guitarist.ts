import { OnsetDetector } from '../src/audio/detect'
import { pluckSamples } from '../src/audio/engine'
import { noteMidi, type Note, type Technique } from '../src/music/chart'

export const RATE = 48000
export type Touch = { at: number; notes: Pick<Note, 'string' | 'fret'>[]; tech?: Technique; semis?: number }

/**
 * Records strokes on a tape: each string rings until it is played again, as on a guitar.
 * With `muted`, the hand mutes the strings between one chord and the next.
 */
export function recordTape(strokes: Touch[], seconds: number, drive = 0, muted = false): Float32Array {
  const tape = new Float32Array(Math.ceil(seconds * RATE))
  const cut = (string: number, at: number) => Math.min(tape.length, ...strokes.filter((t) => t.at > at + 1e-6 && (muted || t.notes.some((n) => n.string === string))).map((t) => Math.round(t.at * RATE)))
  for (const t of strokes) t.notes.forEach((n, k) => {
    const from = Math.round(t.at * RATE) + k * 480
    const s = pluckSamples(noteMidi(n) + (t.semis ?? 0), RATE, 2.5)
    const end = cut(n.string, t.at)
    const decay = t.tech === 'pm' ? 0.09 : Infinity
    for (let j = 0; j < s.length && from + j < end; j++) tape[from + j] += (s[j] * Math.exp(-j / RATE / decay)) / Math.sqrt(t.notes.length)
  })
  let seed = 3
  return tape.map((x) => {
    seed = (seed * 16807) % 2147483647
    const hiss = ((seed / 2147483647) * 2 - 1) * 0.0015
    return drive ? Math.tanh((x + hiss) * drive) * 0.5 : x * 0.4 + hiss
  })
}

/** Delivers the tape frame by frame, as the audio input does. */
export function listenTo(tape: Float32Array, on: (f: { samples: Float32Array; rate: number; onset: boolean; at: number }) => void) {
  const ear = new OnsetDetector()
  for (let end = 8192; end < tape.length; end += 1024) {
    const at = end / RATE
    on({ samples: tape.subarray(end - 8192, end), rate: RATE, onset: ear.feed(tape.subarray(end - 1024, end), at), at })
  }
}

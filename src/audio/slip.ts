import { noteMidi, type Note } from '../music/chart'
import { SNAP } from './detect'

/** What went wrong in a strum that, overall, was right. String from 1 (high E) to 6 (low E). */
export type Slip = { string: number; how: 'fret' | 'muted' | 'extra' }

const hz = (m: number) => 440 * 2 ** ((m - 69) / 12)
const CEILING = 1600
/**
 * Loose limits on purpose: in a right chord, clean or with a lot of distortion, the foreign sound stays below 0.47 and
 * the weakest string above 0.39. Complaining about someone who played it right is worse than letting a small slip go.
 */
const FOREIGN_LIMIT = 0.5
/** A note on its own has fewer strings to compare with, and its own attack is messier. */
const FOREIGN_LIMIT_SINGLE = 0.6
const WEAK_LIMIT = 0.3

/** Harmonics of this note that none of the others also produces: only they prove that it sounded. */
function ownHarmonics(midi: number, others: number[]): number[] {
  const out: number[] = []
  for (let h = 1; h <= 10 && hz(midi) * h < CEILING; h++) {
    const f = hz(midi) * h
    const shared = (o: number) => {
      const k = Math.round(f / hz(o))
      return k >= 1 && k <= 14 && Math.abs(f - k * hz(o)) <= Math.max(13, f * 0.02)
    }
    if (!others.some(shared)) out.push(f)
  }
  return out
}
const mean = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length
const median = (x: number[]) => [...x].sort((a, b) => a - b)[Math.floor((x.length - 1) / 2)]

/**
 * Looks for a muted string, a finger one fret off or a string that does not belong. `before` and `now` are snapshots of
 * the sound right before the strum and after it. A string that doubles the note of another cannot be checked: say
 * nothing.
 */
export function slip(notes: Pick<Note, 'string' | 'fret'>[], before: Float32Array, now: Float32Array, rate: number): Slip | null {
  const peak = (mag: Float32Array, f: number) => {
    const i = Math.floor((f * SNAP) / rate)
    return Math.sqrt(Math.max(mag[i] ?? 0, mag[i + 1] ?? 0))
  }
  // What was already ringing before the strum is not its fault.
  const fresh = now.map((v, i) => Math.max(0, v - 1.5 * before[i]))
  const midis = notes.map((n) => noteMidi(n))
  const ref = mean(midis.flatMap((m) => [1, 2, 3].map((h) => peak(now, hz(m) * h)))) || 1e-9
  const used = new Set(notes.map((n) => n.string))
  const frets = notes.map((n) => n.fret).filter((f) => f > 0)
  const near = frets.length > 1 ? [...new Set([-1, 0, 1].map((d) => Math.min(...frets) + d))].filter((f) => f > 0) : []
  const suspects = [
    ...notes.flatMap((n) => [-2, -1, 1, 2].filter((d) => n.fret + d >= 0).map((d) => ({ string: n.string, fret: n.fret + d, how: 'fret' as const }))),
    // A string outside the shape: open, or held by a finger that is nearby.
    ...[0, 1, 2, 3, 4, 5].filter((s) => !used.has(s)).flatMap((string) => [0, ...near].map((fret) => ({ string, fret, how: 'extra' as const }))),
  ].flatMap((x) => {
    const midi = noteMidi(x)
    if (midis.some((m) => (m - midi) % 12 === 0)) return []
    const f = ownHarmonics(midi, midis)
    return f.length < 2 ? [] : [{ ...x, midi, strength: median(f.slice(0, 5).map((y) => peak(fresh, y))) / ref }]
  })
  const strong = Math.max(0, ...suspects.map((x) => x.strength))
  if (strong > (notes.length > 1 ? FOREIGN_LIMIT : FOREIGN_LIMIT_SINGLE)) {
    // The low note brings along the harmonics of the high one; the opposite does not happen. Among the strong ones, it
    // is the lowest.
    const x = suspects.filter((s) => s.strength > strong * 0.7).reduce((a, b) => (b.midi < a.midi ? b : a))
    return { string: 6 - x.string, how: x.how }
  }
  const weak = notes.flatMap((n, i) => {
    const f = ownHarmonics(midis[i], midis.filter((_, k) => k !== i))
    return f.length ? [{ string: 6 - n.string, v: mean(f.slice(0, 4).map((y) => peak(now, y))) / ref }] : []
  })
  const worst = weak.length ? weak.reduce((a, b) => (b.v < a.v ? b : a)) : null
  return worst && worst.v < WEAK_LIMIT ? { string: worst.string, how: 'muted' } : null
}

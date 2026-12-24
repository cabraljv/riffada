import type { RecordingLink } from '../../src/types/recording'
import { align, type Sheet, type Match, type Sound } from './align'

/** Points per second of recording. Below this, sheets of other songs score about the same. */
const MIN_SCORE = 0.2
/** A melody on its own looks like a lot of things: it has to beat the others by a good margin. */
const MARGIN_OVER_RIVALS = 1.8

export type Result = { ok: boolean; points: number; map: Match; link: Omit<RecordingLink, 'file' | 'source' | 'sha256'> }

/** Aligns and decides whether the result can be trusted. `rivals` are melodies that are certainly not this one. */
export function recognize(sound: Sound, sheet: Sheet, rivals: Sheet[] = []): Result {
  const m = align(sound, sheet)
  const round = (t: number) => Math.round(t * 1000) / 1000
  const halfAt = (t: number) => {
    let i = 0
    for (let k = 1; k < m.beats.length; k++) if (Math.abs(m.beats[k] - t) < Math.abs(m.beats[i] - t)) i = k
    const d = t - m.beats[i]
    return 2 * i + (Math.abs(d) < 0.02 ? 0 : d > 0 ? 1 : -1)
  }
  const coverage = m.matched.reduce((s, c) => s + c.to - c.from, 0) / sound.seconds
  const points = m.points / sound.seconds
  let ok = m.matched.length > 3 && points >= MIN_SCORE
  if (ok && sheet.sections.some((t) => t.profile)) ok = coverage > 0.4 && rivals.every((r) => m.points > MARGIN_OVER_RIVALS * align(sound, r).points)
  return {
    ok, points, map: m,
    link: { seconds: round(sound.seconds), shift: m.shift, detune: round(m.detune), coverage: Math.round(coverage * 100) / 100, beats: m.beats.map(round), sections: m.matched.map((c) => [c.section, halfAt(c.from), halfAt(c.to)]) },
  }
}

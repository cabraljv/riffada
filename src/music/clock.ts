import type { Chart } from './chart'

type Timing = Pick<Chart, 'beats' | 'bpm' | 'beatTimes'>

/**
 * The second where a beat of the song falls, at normal speed. With a recording it follows its beats, which are never
 * perfectly even. Before the start, the tempo of the first beat applies; after the end, another lap begins.
 */
export function secondsAt(c: Timing, beat: number): number {
  const m = c.beatTimes
  if (!m) return (beat * 60) / c.bpm
  if (beat <= 0) return m[0] + beat * (m[1] - m[0])
  const lap = Math.floor(beat / c.beats)
  const local = beat - lap * c.beats
  const i = Math.min(c.beats - 1, Math.floor(local))
  return lap * (m[c.beats] - m[0]) + m[i] + (local - i) * (m[i + 1] - m[i])
}

/** The inverse: which beat of the song sounds at a given second. */
export function beatAt(c: Timing, sec: number): number {
  const m = c.beatTimes
  if (!m) return (sec * c.bpm) / 60
  if (sec <= m[0]) return (sec - m[0]) / (m[1] - m[0])
  const duration = m[c.beats] - m[0]
  const lap = Math.floor((sec - m[0]) / duration)
  const s = sec - lap * duration
  let a = 0
  let b = c.beats
  while (b - a > 1) {
    const k = (a + b) >> 1
    if (m[k] <= s) a = k
    else b = k
  }
  return lap * c.beats + a + (s - m[a]) / (m[a + 1] - m[a])
}

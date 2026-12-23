import type { Chart } from './chart'

type Timing = Pick<Chart, 'beats' | 'bpm' | 'beatTimes'>

/**
 * Em que segundo cai um tempo da música, na velocidade normal. Com gravação, segue as batidas dela, que nunca são
 * perfeitamente iguais. Antes do começo vale o andamento da primeira batida; depois do fim, começa outra volta.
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

/** O inverso: que tempo da música soa num segundo. */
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

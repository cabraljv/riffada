import type { Chart } from './chart'

type Tempo = Pick<Chart, 'beats' | 'bpm' | 'marcas'>

/**
 * Em que segundo cai um tempo da música, na velocidade normal. Com gravação, segue as batidas dela, que nunca são
 * perfeitamente iguais. Antes do começo vale o andamento da primeira batida; depois do fim, começa outra volta.
 */
export function segundosEm(c: Tempo, tempo: number): number {
  const m = c.marcas
  if (!m) return (tempo * 60) / c.bpm
  if (tempo <= 0) return m[0] + tempo * (m[1] - m[0])
  const volta = Math.floor(tempo / c.beats)
  const local = tempo - volta * c.beats
  const i = Math.min(c.beats - 1, Math.floor(local))
  return volta * (m[c.beats] - m[0]) + m[i] + (local - i) * (m[i + 1] - m[i])
}

/** O inverso: que tempo da música soa num segundo. */
export function tempoEm(c: Tempo, seg: number): number {
  const m = c.marcas
  if (!m) return (seg * c.bpm) / 60
  if (seg <= m[0]) return (seg - m[0]) / (m[1] - m[0])
  const dura = m[c.beats] - m[0]
  const volta = Math.floor((seg - m[0]) / dura)
  const s = seg - volta * dura
  let a = 0
  let b = c.beats
  while (b - a > 1) {
    const k = (a + b) >> 1
    if (m[k] <= s) a = k
    else b = k
  }
  return volta * c.beats + a + (s - m[a]) / (m[a + 1] - m[a])
}

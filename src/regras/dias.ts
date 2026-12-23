import type { Save } from '../tipos/salvo'

/** O dia pelo relógio da pessoa. */
export const dayKey = (t: number) => {
  const d = new Date(t)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
/** Soma dias pelo calendário, sem errar em mudança de horário. */
export const shiftDay = (t: number, n: number) => {
  const d = new Date(t)
  d.setHours(12, 0, 0, 0)
  d.setDate(d.getDate() + n)
  return d.getTime()
}

/** Dias seguidos com pelo menos 1 minuto. Hoje ainda sem treino não quebra a sequência. */
export function streak(dias: Save['dias'], now: number): number {
  const ok = (n: number) => (dias[dayKey(shiftDay(now, n))] ?? 0) >= 60
  let n = 0
  let at = ok(0) ? 0 : -1
  while (ok(at)) {
    n++
    at--
  }
  return n
}

export const totalSeconds = (s: Pick<Save, 'dias'>) => Object.values(s.dias).reduce((a, b) => a + b, 0)

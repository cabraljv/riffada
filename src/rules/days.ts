import type { Save } from '../types/save'

/** The day by the person's own clock. */
export const dayKey = (t: number) => {
  const d = new Date(t)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
/** Adds days by the calendar, without slipping when daylight saving changes. */
export const shiftDay = (t: number, n: number) => {
  const d = new Date(t)
  d.setHours(12, 0, 0, 0)
  d.setDate(d.getDate() + n)
  return d.getTime()
}

/** Days in a row with at least 1 minute. No practice yet today does not break the streak. */
export function streak(days: Save['days'], now: number): number {
  const ok = (n: number) => (days[dayKey(shiftDay(now, n))] ?? 0) >= 60
  let n = 0
  let at = ok(0) ? 0 : -1
  while (ok(at)) {
    n++
    at--
  }
  return n
}

export const totalSeconds = (s: Pick<Save, 'days'>) => Object.values(s.days).reduce((a, b) => a + b, 0)

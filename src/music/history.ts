import type { Goal, Unit } from '../types/goal'
import type { JudgedBy } from '../types/mode'
import type { Attempt, Drills } from '../types/save'

export type { Goal }
export type Measure = { unit: Unit; start: number; goal: number }

export const LIMIT = 40
export const JUDGES: JudgedBy[] = ['mic', 'tap', 'screen', 'free']

const best = (list: Attempt[], judgedBy: JudgedBy) =>
  list.reduce<Attempt | null>((b, t) => (t.judgedBy === judgedBy && t.v > 0 && t.v > (b?.v ?? 0) ? t : b), null)

/** Stores the attempt. Past the limit the oldest ones leave, but never a record. */
export function keepAttempt(list: Attempt[], t: Attempt): Attempt[] {
  let out = [...list, t]
  while (out.length > LIMIT) {
    const keep = new Set(JUDGES.map((j) => best(out, j)))
    const drop = out.findIndex((x) => !keep.has(x))
    out = out.filter((_, i) => i !== drop)
  }
  return out
}

export type Summary = { judgedBy: JudgedBy; best: Attempt | null; last: Attempt | null; total: number }
/** Compares only what was judged the same way: a self-given score does not beat the record of a guitar that was heard. */
export function summary(list: Attempt[], judgedBy: JudgedBy = list[list.length - 1]?.judgedBy ?? 'free'): Summary {
  const own = list.filter((t) => t.judgedBy === judgedBy)
  return { judgedBy, best: best(list, judgedBy), last: own[own.length - 1] ?? null, total: own.length }
}

export type Feat = 'first' | 'record' | null
export function feat(before: Attempt[], t: Attempt): Feat {
  if (t.v <= 0) return null
  const b = best(before, t.judgedBy)
  return !b ? 'first' : t.v > b.v ? 'record' : null
}

/** The next mark to go after. */
export function nextGoal(m: Measure, list: Attempt[], judgedBy?: JudgedBy): Goal {
  const { best, last } = summary(list, judgedBy)
  const { unit } = m
  if (!best) {
    if (!last) return { t: 'first', v: m.start, unit }
    return { t: 'nothingClean', v: unit === 'bpm' ? Math.max(40, m.start - 10) : Math.max(1, Math.round(m.start / 2)), unit }
  }
  const b = best.v
  // Fell a lot since the best: recover first, climb later.
  if (last && last.v < b * 0.85) return { t: 'recover', v: b, unit, best: b, last: last.v }
  if (unit === 'pct' && b >= 100) return { t: 'allRight', v: 100, unit }
  const v = unit === 'bpm' ? b + 5 : unit === 'pct' ? Math.min(100, b + 5) : b + Math.max(1, Math.round(b * 0.1))
  return { t: 'next', v, unit, best: b, reached: b >= m.goal }
}

/** A ladder starts a little below what already comes out clean. */
export const startingBpm = (m: Measure, list: Attempt[], judgedBy?: JudgedBy) => {
  const { best, last } = summary(list, judgedBy)
  if (best) return Math.max(40, Math.round((best.v - 10) / 5) * 5)
  return last ? Math.max(40, m.start - 10) : m.start
}

const DAY = 86_400_000
/** What needs practice the most: idle for longest and furthest from the goal. Something never done comes in early. */
export function urgency(m: Measure, list: Attempt[], now = Date.now()): number {
  if (!list.length) return 1.5
  const last = list[list.length - 1]
  const { best } = summary(list, last.judgedBy)
  const still = Math.min(14, Math.max(0, (now - last.at) / DAY))
  const missing = 1 - Math.min(1, (best?.v ?? 0) / m.goal)
  return still / 7 + missing
}

const okTry = (t: unknown): t is Attempt => {
  const x = t as Attempt
  return !!x && typeof x === 'object' && Number.isFinite(x.at) && Number.isFinite(x.v) && JUDGES.includes(x.judgedBy) && (x.hits === undefined || (Array.isArray(x.hits) && x.hits.length === 2 && x.hits.every(Number.isFinite))) && (x.detail === undefined || (!!x.detail && typeof x.detail === 'object'))
}
/** A backup edited by hand or damaged: whatever can be read stays. */
export const cleanDrills = (raw: unknown): Drills =>
  Object.fromEntries(Object.entries((raw ?? {}) as Record<string, unknown>).flatMap(([k, l]) => {
    const ok = Array.isArray(l) ? l.filter(okTry) : []
    return ok.length ? [[k, ok.reduce<Attempt[]>(keepAttempt, [])]] : []
  }))

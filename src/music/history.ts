import type { JudgedBy } from '../types/mode'
import type { Attempt, Drills } from '../types/save'

export type Measure = { unit: 'bpm' | 'min' | 'pct'; start: number; goal: number }

export const LIMIT = 40
export const JUDGE_TEXT: Record<JudgedBy, string> = {
  mic: 'ouvindo a guitarra',
  tap: 'batendo no ritmo',
  screen: 'apontando na tela',
  free: 'marcado por você',
}

const best = (list: Attempt[], judgedBy: JudgedBy) =>
  list.reduce<Attempt | null>((b, t) => (t.judgedBy === judgedBy && t.v > 0 && t.v > (b?.v ?? 0) ? t : b), null)

/** Guarda a tentativa. Passando do limite saem as mais antigas, mas nunca um recorde. */
export function keepAttempt(list: Attempt[], t: Attempt): Attempt[] {
  let out = [...list, t]
  while (out.length > LIMIT) {
    const keep = new Set((Object.keys(JUDGE_TEXT) as JudgedBy[]).map((j) => best(out, j)))
    const drop = out.findIndex((x) => !keep.has(x))
    out = out.filter((_, i) => i !== drop)
  }
  return out
}

export type Summary = { judgedBy: JudgedBy; best: Attempt | null; last: Attempt | null; total: number }
/** Compara só o que foi avaliado do mesmo jeito: nota própria não bate recorde de guitarra ouvida. */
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

export const withUnit = (v: number, u: Measure['unit']) => (u === 'bpm' ? `${v} bpm` : u === 'pct' ? `${v}%` : `${v} por minuto`)

/** A próxima marca a buscar, em número e em frase. */
export function nextGoal(m: Measure, list: Attempt[], judgedBy?: JudgedBy): { v: number; text: string } {
  const { best, last } = summary(list, judgedBy)
  const u = m.unit
  if (!best) {
    if (!last) return { v: m.start, text: u === 'bpm' ? `Primeira vez: comece a ${m.start} bpm.` : `Primeira vez. Uma boa largada é ${withUnit(m.start, u)}.` }
    const v = u === 'bpm' ? Math.max(40, m.start - 10) : Math.max(1, Math.round(m.start / 2))
    return { v, text: u === 'bpm' ? `Ainda sem volta limpa. Tente a ${v} bpm, bem devagar.` : `Busque ${withUnit(v, u)}.` }
  }
  const b = best.v
  const did = u === 'bpm' ? `Limpo a ${b} bpm` : `Seu melhor é ${withUnit(b, u)}`
  // Caiu bastante desde o recorde: primeiro recuperar, depois subir.
  if (last && last.v < b * 0.85) return { v: b, text: `${did}, e a última ficou ${last.v ? `em ${last.v}` : 'sem volta limpa'}. Volte aos ${b}${u === 'pct' ? '%' : ''}.` }
  if (u === 'pct' && b >= 100) return { v: 100, text: 'Você já acertou tudo. Aumente a velocidade.' }
  const v = u === 'bpm' ? b + 5 : u === 'pct' ? Math.min(100, b + 5) : b + Math.max(1, Math.round(b * 0.1))
  return { v, text: `${did}${b >= m.goal ? ', meta batida' : ''}. Tente ${v}${u === 'pct' ? '%' : ''}.` }
}

/** Uma escada começa um pouco abaixo do que já sai limpo. */
export const startingBpm = (m: Measure, list: Attempt[], judgedBy?: JudgedBy) => {
  const { best, last } = summary(list, judgedBy)
  if (best) return Math.max(40, Math.round((best.v - 10) / 5) * 5)
  return last ? Math.max(40, m.start - 10) : m.start
}

const DAY = 86_400_000
/** O que mais precisa de treino: parado há mais tempo e mais longe da meta. Nunca feito entra cedo. */
export function urgency(m: Measure, list: Attempt[], now = Date.now()): number {
  if (!list.length) return 1.5
  const last = list[list.length - 1]
  const { best } = summary(list, last.judgedBy)
  const still = Math.min(14, Math.max(0, (now - last.at) / DAY))
  const missing = 1 - Math.min(1, (best?.v ?? 0) / m.goal)
  return still / 7 + missing
}

const JUDGES = Object.keys(JUDGE_TEXT)
const okTry = (t: unknown): t is Attempt => {
  const x = t as Attempt
  return !!x && typeof x === 'object' && Number.isFinite(x.at) && Number.isFinite(x.v) && JUDGES.includes(x.judgedBy) && (x.hits === undefined || (Array.isArray(x.hits) && x.hits.length === 2 && x.hits.every(Number.isFinite))) && (x.detail === undefined || (!!x.detail && typeof x.detail === 'object'))
}
/** Backup editado à mão ou estragado: fica o que dá para ler. */
export const cleanDrills = (raw: unknown): Drills =>
  Object.fromEntries(Object.entries((raw ?? {}) as Record<string, unknown>).flatMap(([k, l]) => {
    const ok = Array.isArray(l) ? l.filter(okTry) : []
    return ok.length ? [[k, ok.reduce<Attempt[]>(keepAttempt, [])]] : []
  }))

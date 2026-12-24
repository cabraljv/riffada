import type { Paces } from '../types/save'

/** A card forgotten on the table must not become an average of minutes. */
export const CEILING = 12

/** Moving average: what you did just now weighs more than last month. */
export function recordPace(r: Paces, key: string, seconds: number): Paces {
  const s = Math.min(CEILING, Math.max(0.2, seconds))
  const old = r[key]
  return { ...r, [key]: { s: Math.round((old ? old.s + (s - old.s) * 0.4 : s) * 100) / 100, n: Math.min(999, (old?.n ?? 0) + 1) } }
}

/** Weight of each card in the draw: slow ones come up more, up to five times as often; a new one counts as slow. */
export function weights(deck: string[], r: Paces): number[] {
  const seen = deck.flatMap((c) => (r[c] ? [r[c].s] : []))
  const mean = seen.length ? seen.reduce((a, b) => a + b, 0) / seen.length : 1
  return deck.map((c) => {
    if (!r[c]) return 1.8
    return Math.min(3, Math.max(0.6, (r[c].s / mean) ** 1.6))
  })
}

/** Draws the next card without repeating the current one or, when there are cards to spare, the one before it. */
export function draw(deck: string[], r: Paces, lastDrawn: string[] = [], rnd: () => number = Math.random): string {
  const recent = lastDrawn.slice(deck.length >= 4 ? -2 : -1)
  const pool = deck.filter((c) => !recent.includes(c))
  const from = pool.length ? pool : deck
  const all = weights(deck, r)
  const w = from.map((c) => all[deck.indexOf(c)])
  let x = rnd() * w.reduce((a, b) => a + b, 0)
  for (let i = 0; i < from.length; i++) {
    x -= w[i]
    if (x < 0) return from[i]
  }
  return from[from.length - 1]
}

/** The slowest cards of this round, with the average time of each one. */
export function slowest(plays: { key: string; s: number }[], howMany = 3): { key: string; s: number }[] {
  const by = new Map<string, number[]>()
  for (const j of plays) by.set(j.key, [...(by.get(j.key) ?? []), j.s])
  return [...by].map(([key, l]) => ({ key, s: l.reduce((a, b) => a + b, 0) / l.length })).sort((a, b) => b.s - a.s).slice(0, howMany)
}

export const cleanPaces = (raw: unknown): Paces =>
  Object.fromEntries(Object.entries((raw ?? {}) as Paces).filter(([, x]) => !!x && Number.isFinite(x.s) && Number.isFinite(x.n)))

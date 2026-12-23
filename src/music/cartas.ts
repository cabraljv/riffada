/** Quanto tempo cada carta costuma levar, em segundos. A chave é o acorde ou `nota:corda:nome`. */
export type Ritmos = Record<string, { s: number; n: number }>

/** Carta esquecida na mesa não vira uma média de minutos. */
export const TETO = 12

/** Média móvel: o que você fez agora pesa mais do que o mês passado. */
export function anota(r: Ritmos, chave: string, segundos: number): Ritmos {
  const s = Math.min(TETO, Math.max(0.2, segundos))
  const old = r[chave]
  return { ...r, [chave]: { s: Math.round((old ? old.s + (s - old.s) * 0.4 : s) * 100) / 100, n: Math.min(999, (old?.n ?? 0) + 1) } }
}

/** Peso de cada carta no sorteio: lenta aparece mais, até cinco vezes; nova conta como lenta. */
export function pesos(baralho: string[], r: Ritmos): number[] {
  const seen = baralho.flatMap((c) => (r[c] ? [r[c].s] : []))
  const mean = seen.length ? seen.reduce((a, b) => a + b, 0) / seen.length : 1
  return baralho.map((c) => {
    if (!r[c]) return 1.8
    return Math.min(3, Math.max(0.6, (r[c].s / mean) ** 1.6))
  })
}

/** Sorteia a próxima sem repetir a atual nem, havendo cartas de sobra, a anterior a ela. */
export function sorteia(baralho: string[], r: Ritmos, ultimas: string[] = [], rnd: () => number = Math.random): string {
  const recent = ultimas.slice(baralho.length >= 4 ? -2 : -1)
  const pool = baralho.filter((c) => !recent.includes(c))
  const from = pool.length ? pool : baralho
  const all = pesos(baralho, r)
  const w = from.map((c) => all[baralho.indexOf(c)])
  let x = rnd() * w.reduce((a, b) => a + b, 0)
  for (let i = 0; i < from.length; i++) {
    x -= w[i]
    if (x < 0) return from[i]
  }
  return from[from.length - 1]
}

/** As mais lentas desta rodada, com o tempo médio de cada uma. */
export function lentas(jogadas: { chave: string; s: number }[], quantas = 3): { chave: string; s: number }[] {
  const by = new Map<string, number[]>()
  for (const j of jogadas) by.set(j.chave, [...(by.get(j.chave) ?? []), j.s])
  return [...by].map(([chave, l]) => ({ chave, s: l.reduce((a, b) => a + b, 0) / l.length })).sort((a, b) => b.s - a.s).slice(0, quantas)
}

export const limpaRitmos = (raw: unknown): Ritmos =>
  Object.fromEntries(Object.entries((raw ?? {}) as Ritmos).filter(([, x]) => !!x && Number.isFinite(x.s) && Number.isFinite(x.n)))

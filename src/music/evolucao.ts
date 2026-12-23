import type { Mode } from '../ui/hud/types'

/** Quem disse que saiu certo: a guitarra ouvida, a batida no ritmo, a tela tocada ou a própria pessoa. */
export type Juiz = Mode | 'tela'
export type Tentativa = {
  em: number
  /** bpm da volta limpa mais rápida, quantidade por minuto ou porcentagem. 0 é "nada limpo". */
  v: number
  juiz: Juiz
  /** Certas e total, quando o app contou. */
  de?: [number, number]
  /** O que muda a dificuldade e precisa aparecer na lista: "6 acordes". */
  obs?: string
}
export type Medida = { unidade: 'bpm' | 'min' | 'pct'; inicio: number; meta: number }
export type Treinos = Record<string, Tentativa[]>

export const LIMITE = 40
export const JUIZ: Record<Juiz, string> = {
  mic: 'ouvindo a guitarra',
  toque: 'batendo no ritmo',
  tela: 'apontando na tela',
  livre: 'marcado por você',
}

const best = (list: Tentativa[], juiz: Juiz) =>
  list.reduce<Tentativa | null>((b, t) => (t.juiz === juiz && t.v > 0 && t.v > (b?.v ?? 0) ? t : b), null)

/** Guarda a tentativa. Passando do limite saem as mais antigas, mas nunca um recorde. */
export function guarda(list: Tentativa[], t: Tentativa): Tentativa[] {
  let out = [...list, t]
  while (out.length > LIMITE) {
    const keep = new Set((Object.keys(JUIZ) as Juiz[]).map((j) => best(out, j)))
    const drop = out.findIndex((x) => !keep.has(x))
    out = out.filter((_, i) => i !== drop)
  }
  return out
}

export type Resumo = { juiz: Juiz; melhor: Tentativa | null; ultima: Tentativa | null; total: number }
/** Compara só o que foi avaliado do mesmo jeito: nota própria não bate recorde de guitarra ouvida. */
export function resumo(list: Tentativa[], juiz: Juiz = list[list.length - 1]?.juiz ?? 'livre'): Resumo {
  const own = list.filter((t) => t.juiz === juiz)
  return { juiz, melhor: best(list, juiz), ultima: own[own.length - 1] ?? null, total: own.length }
}

export type Feito = 'primeira' | 'recorde' | null
export function feito(antes: Tentativa[], t: Tentativa): Feito {
  if (t.v <= 0) return null
  const b = best(antes, t.juiz)
  return !b ? 'primeira' : t.v > b.v ? 'recorde' : null
}

export const comUnidade = (v: number, u: Medida['unidade']) => (u === 'bpm' ? `${v} bpm` : u === 'pct' ? `${v}%` : `${v} por minuto`)

/** A próxima marca a buscar, em número e em frase. */
export function alvo(m: Medida, list: Tentativa[], juiz?: Juiz): { v: number; texto: string } {
  const { melhor, ultima } = resumo(list, juiz)
  const u = m.unidade
  if (!melhor) {
    if (!ultima) return { v: m.inicio, texto: u === 'bpm' ? `Primeira vez: comece a ${m.inicio} bpm.` : `Primeira vez. Uma boa largada é ${comUnidade(m.inicio, u)}.` }
    const v = u === 'bpm' ? Math.max(40, m.inicio - 10) : Math.max(1, Math.round(m.inicio / 2))
    return { v, texto: u === 'bpm' ? `Ainda sem volta limpa. Tente a ${v} bpm, bem devagar.` : `Busque ${comUnidade(v, u)}.` }
  }
  const b = melhor.v
  const did = u === 'bpm' ? `Limpo a ${b} bpm` : `Seu melhor é ${comUnidade(b, u)}`
  // Caiu bastante desde o recorde: primeiro recuperar, depois subir.
  if (ultima && ultima.v < b * 0.85) return { v: b, texto: `${did}, e a última ficou ${ultima.v ? `em ${ultima.v}` : 'sem volta limpa'}. Volte aos ${b}${u === 'pct' ? '%' : ''}.` }
  if (u === 'pct' && b >= 100) return { v: 100, texto: 'Você já acertou tudo. Aumente a velocidade.' }
  const v = u === 'bpm' ? b + 5 : u === 'pct' ? Math.min(100, b + 5) : b + Math.max(1, Math.round(b * 0.1))
  return { v, texto: `${did}${b >= m.meta ? ', meta batida' : ''}. Tente ${v}${u === 'pct' ? '%' : ''}.` }
}

/** Uma escada começa um pouco abaixo do que já sai limpo. */
export const largada = (m: Medida, list: Tentativa[], juiz?: Juiz) => {
  const { melhor, ultima } = resumo(list, juiz)
  if (melhor) return Math.max(40, Math.round((melhor.v - 10) / 5) * 5)
  return ultima ? Math.max(40, m.inicio - 10) : m.inicio
}

const DAY = 86_400_000
/** O que mais precisa de treino: parado há mais tempo e mais longe da meta. Nunca feito entra cedo. */
export function urgencia(m: Medida, list: Tentativa[], now = Date.now()): number {
  if (!list.length) return 1.5
  const last = list[list.length - 1]
  const { melhor } = resumo(list, last.juiz)
  const parado = Math.min(14, Math.max(0, (now - last.em) / DAY))
  const falta = 1 - Math.min(1, (melhor?.v ?? 0) / m.meta)
  return parado / 7 + falta
}

const JUIZES = Object.keys(JUIZ)
const okTry = (t: unknown): t is Tentativa => {
  const x = t as Tentativa
  return !!x && typeof x === 'object' && Number.isFinite(x.em) && Number.isFinite(x.v) && JUIZES.includes(x.juiz) && (x.de === undefined || (Array.isArray(x.de) && x.de.length === 2 && x.de.every(Number.isFinite))) && (x.obs === undefined || typeof x.obs === 'string')
}
/** Backup editado à mão ou estragado: fica o que dá para ler. */
export const limpaTreinos = (raw: unknown): Treinos =>
  Object.fromEntries(Object.entries((raw ?? {}) as Record<string, unknown>).flatMap(([k, l]) => {
    const ok = Array.isArray(l) ? l.filter(okTry) : []
    return ok.length ? [[k, ok.reduce<Tentativa[]>(guarda, [])]] : []
  }))

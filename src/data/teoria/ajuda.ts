import { chordOffsets, FLATS, SCALES, SHARPS, type ChordTail, type ScaleId } from '../../music/escalas'
import type { Clip, Question, Rng } from './tipos'

/** Sorteio com semente, para os testes poderem repetir. */
export const rng = (seed: number): Rng => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
export const int = (r: Rng, a: number, b: number) => a + Math.floor(r() * (b - a + 1))
export const pick = <T,>(r: Rng, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)]
export const shuffle = <T,>(r: Rng, xs: readonly T[]): T[] => {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
/** Múltipla escolha com a resposta certa e distratores plausíveis, sem repetir. */
export const choice = (r: Rng, pergunta: string, certa: string, erradas: string[], explica: string, ouvir?: Clip, passo?: number): Question => {
  const opcoes = shuffle(r, [certa, ...shuffle(r, [...new Set(erradas)].filter((x) => x !== certa)).slice(0, 3)])
  return { t: 'escolha', pergunta, opcoes, certa: opcoes.indexOf(certa), explica, ...(ouvir ? { ouvir } : {}), ...(passo ? { passo } : {}) }
}
export const both = (p: number) => (SHARPS[p] === FLATS[p] ? SHARPS[p] : `${SHARPS[p]} ou ${FLATS[p]}`)
export const plural = (n: number, um: string, mais: string) => `${n} ${n === 1 ? um : mais}`
export const run = (root: number, id: ScaleId): Clip => {
  let m = root
  return [[m], ...SCALES[id].passos.map((s) => [(m += s)])]
}
export const KEYS = ['C', 'G', 'D', 'A', 'E', 'F', 'B♭', 'E♭']

export const FIGURAS = [
  { nome: 'semibreve', tempos: 4 }, { nome: 'mínima', tempos: 2 }, { nome: 'semínima', tempos: 1 }, { nome: 'colcheia', tempos: 0.5 }, { nome: 'semicolcheia', tempos: 0.25 },
]
export const frac = (n: number) => ({ 0.25: '¼', 0.5: '½', 0.75: '¾', 1.5: '1½', 2.5: '2½', 3.5: '3½' })[n] ?? String(n).replace('.', ',')

/** Acorde fechado a partir de uma nota (midi). */
export const bloco = (root: number, tail: ChordTail = '') => chordOffsets(tail).map((x) => root + x)
/** Notas iguais com acento na primeira de cada grupo: agudo é forte, grave é fraco. */
export const pulsos = (grupos: number[], voltas = 1): Clip =>
  Array.from({ length: voltas }, () => grupos).flat().flatMap((n) => Array.from({ length: n }, (_, i) => [i ? 62 : 74]))
/** Os acordes de Dó maior (0 é o I, 5 é o vi), com baixo, em posições vizinhas: um leva ao outro sem saltos. */
const CAMINHO: number[][] = [[48, 60, 64, 67], [50, 57, 62, 65], [52, 59, 64, 67], [53, 60, 65, 69], [55, 59, 62, 67], [57, 60, 64, 69]]
export const caminho = (graus: number[], sobe = 0): Clip => graus.map((g) => CAMINHO[g].map((m) => m + sobe))

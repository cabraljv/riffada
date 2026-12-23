import { noteMidi, type Note } from '../music/chart'
import { SNAP } from './detect'

/** O que saiu errado numa batida que, no geral, estava certa. Corda de 1 (Mi agudo) a 6 (Mi grave). */
export type Slip = { string: number; how: 'fret' | 'muted' | 'extra' }

const hz = (m: number) => 440 * 2 ** ((m - 69) / 12)
const CEILING = 1600
/**
 * Limites folgados de propósito: num acorde certo, limpo ou com muita distorção, o som estranho fica abaixo de 0,47
 * e a corda mais fraca acima de 0,39. Reclamar de quem tocou certo é pior do que deixar passar um deslize leve.
 */
const FOREIGN_LIMIT = 0.5
/** Nota sozinha tem menos corda para comparar, e o próprio ataque suja mais. */
const FOREIGN_LIMIT_SINGLE = 0.6
const WEAK_LIMIT = 0.3

/** Harmônicos desta nota que nenhuma das outras também produz: só eles provam que ela soou. */
function ownHarmonics(midi: number, others: number[]): number[] {
  const out: number[] = []
  for (let h = 1; h <= 10 && hz(midi) * h < CEILING; h++) {
    const f = hz(midi) * h
    const shared = (o: number) => {
      const k = Math.round(f / hz(o))
      return k >= 1 && k <= 14 && Math.abs(f - k * hz(o)) <= Math.max(13, f * 0.02)
    }
    if (!others.some(shared)) out.push(f)
  }
  return out
}
const media = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length
const median = (x: number[]) => [...x].sort((a, b) => a - b)[Math.floor((x.length - 1) / 2)]

/**
 * Procura uma corda abafada, uma casa ao lado ou uma corda que não entra. `antes` e `agora` são retratos do som
 * (snapshot) logo antes da batida e depois dela. Corda que dobra a nota de outra não dá para conferir: fica quieto.
 */
export function slip(notes: Pick<Note, 'string' | 'fret'>[], before: Float32Array, now: Float32Array, rate: number): Slip | null {
  const peak = (mag: Float32Array, f: number) => {
    const i = Math.floor((f * SNAP) / rate)
    return Math.sqrt(Math.max(mag[i] ?? 0, mag[i + 1] ?? 0))
  }
  // O que já vibrava antes da batida não é culpa dela.
  const fresh = now.map((v, i) => Math.max(0, v - 1.5 * before[i]))
  const midis = notes.map((n) => noteMidi(n))
  const ref = media(midis.flatMap((m) => [1, 2, 3].map((h) => peak(now, hz(m) * h)))) || 1e-9
  const used = new Set(notes.map((n) => n.string))
  const frets = notes.map((n) => n.fret).filter((f) => f > 0)
  const near = frets.length > 1 ? [...new Set([-1, 0, 1].map((d) => Math.min(...frets) + d))].filter((f) => f > 0) : []
  const suspects = [
    ...notes.flatMap((n) => [-2, -1, 1, 2].filter((d) => n.fret + d >= 0).map((d) => ({ string: n.string, fret: n.fret + d, how: 'fret' as const }))),
    // Corda fora do desenho: solta ou presa por um dedo que está por perto.
    ...[0, 1, 2, 3, 4, 5].filter((s) => !used.has(s)).flatMap((string) => [0, ...near].map((fret) => ({ string, fret, how: 'extra' as const }))),
  ].flatMap((x) => {
    const midi = noteMidi(x)
    if (midis.some((m) => (m - midi) % 12 === 0)) return []
    const f = ownHarmonics(midi, midis)
    return f.length < 2 ? [] : [{ ...x, midi, strength: median(f.slice(0, 5).map((y) => peak(fresh, y))) / ref }]
  })
  const strong = Math.max(0, ...suspects.map((x) => x.strength))
  if (strong > (notes.length > 1 ? FOREIGN_LIMIT : FOREIGN_LIMIT_SINGLE)) {
    // A nota grave traz junto os harmônicos da aguda; o contrário não acontece. Entre as fortes, é a mais grave.
    const x = suspects.filter((s) => s.strength > strong * 0.7).reduce((a, b) => (b.midi < a.midi ? b : a))
    return { string: 6 - x.string, how: x.how }
  }
  const weak = notes.flatMap((n, i) => {
    const f = ownHarmonics(midis[i], midis.filter((_, k) => k !== i))
    return f.length ? [{ string: 6 - n.string, v: media(f.slice(0, 4).map((y) => peak(now, y))) / ref }] : []
  })
  const worst = weak.length ? weak.reduce((a, b) => (b.v < a.v ? b : a)) : null
  return worst && worst.v < WEAK_LIMIT ? { string: worst.string, how: 'muted' } : null
}

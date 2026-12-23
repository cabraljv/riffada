import { noteMidi, type Note } from '../music/chart'
import { SNAP } from './detect'

/** O que saiu errado numa batida que, no geral, estava certa. Corda de 1 (Mi agudo) a 6 (Mi grave). */
export type Deslize = { corda: number; como: 'casa' | 'muda' | 'sobra' }

const hz = (m: number) => 440 * 2 ** ((m - 69) / 12)
const TETO = 1600
/**
 * Limites folgados de propósito: num acorde certo, limpo ou com muita distorção, o som estranho fica abaixo de 0,47
 * e a corda mais fraca acima de 0,39. Reclamar de quem tocou certo é pior do que deixar passar um deslize leve.
 */
const ESTRANHA = 0.5
/** Nota sozinha tem menos corda para comparar, e o próprio ataque suja mais. */
const ESTRANHA_SO = 0.6
const FRACA = 0.3

/** Harmônicos desta nota que nenhuma das outras também produz: só eles provam que ela soou. */
function proprios(midi: number, outras: number[]): number[] {
  const out: number[] = []
  for (let h = 1; h <= 10 && hz(midi) * h < TETO; h++) {
    const f = hz(midi) * h
    const junto = (o: number) => {
      const k = Math.round(f / hz(o))
      return k >= 1 && k <= 14 && Math.abs(f - k * hz(o)) <= Math.max(13, f * 0.02)
    }
    if (!outras.some(junto)) out.push(f)
  }
  return out
}
const media = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length
const mediana = (x: number[]) => [...x].sort((a, b) => a - b)[Math.floor((x.length - 1) / 2)]

/**
 * Procura uma corda abafada, uma casa ao lado ou uma corda que não entra. `antes` e `agora` são retratos do som
 * (snapshot) logo antes da batida e depois dela. Corda que dobra a nota de outra não dá para conferir: fica quieto.
 */
export function deslize(notes: Pick<Note, 'string' | 'fret'>[], antes: Float32Array, agora: Float32Array, rate: number): Deslize | null {
  const pico = (mag: Float32Array, f: number) => {
    const i = Math.floor((f * SNAP) / rate)
    return Math.sqrt(Math.max(mag[i] ?? 0, mag[i + 1] ?? 0))
  }
  // O que já vibrava antes da batida não é culpa dela.
  const novo = agora.map((v, i) => Math.max(0, v - 1.5 * antes[i]))
  const midis = notes.map((n) => noteMidi(n))
  const ref = media(midis.flatMap((m) => [1, 2, 3].map((h) => pico(agora, hz(m) * h)))) || 1e-9
  const usadas = new Set(notes.map((n) => n.string))
  const casas = notes.map((n) => n.fret).filter((f) => f > 0)
  const perto = casas.length > 1 ? [...new Set([-1, 0, 1].map((d) => Math.min(...casas) + d))].filter((f) => f > 0) : []
  const suspeitas = [
    ...notes.flatMap((n) => [-2, -1, 1, 2].filter((d) => n.fret + d >= 0).map((d) => ({ string: n.string, fret: n.fret + d, como: 'casa' as const }))),
    // Corda fora do desenho: solta ou presa por um dedo que está por perto.
    ...[0, 1, 2, 3, 4, 5].filter((s) => !usadas.has(s)).flatMap((string) => [0, ...perto].map((fret) => ({ string, fret, como: 'sobra' as const }))),
  ].flatMap((x) => {
    const midi = noteMidi(x)
    if (midis.some((m) => (m - midi) % 12 === 0)) return []
    const f = proprios(midi, midis)
    return f.length < 2 ? [] : [{ ...x, midi, forca: mediana(f.slice(0, 5).map((y) => pico(novo, y))) / ref }]
  })
  const forte = Math.max(0, ...suspeitas.map((x) => x.forca))
  if (forte > (notes.length > 1 ? ESTRANHA : ESTRANHA_SO)) {
    // A nota grave traz junto os harmônicos da aguda; o contrário não acontece. Entre as fortes, é a mais grave.
    const x = suspeitas.filter((s) => s.forca > forte * 0.7).reduce((a, b) => (b.midi < a.midi ? b : a))
    return { corda: 6 - x.string, como: x.como }
  }
  const fracas = notes.flatMap((n, i) => {
    const f = proprios(midis[i], midis.filter((_, k) => k !== i))
    return f.length ? [{ corda: 6 - n.string, v: media(f.slice(0, 4).map((y) => pico(agora, y))) / ref }] : []
  })
  const pior = fracas.length ? fracas.reduce((a, b) => (b.v < a.v ? b : a)) : null
  return pior && pior.v < FRACA ? { corda: pior.corda, como: 'muda' } : null
}

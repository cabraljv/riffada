import { pluckSamples } from '../../src/audio/engine'
import { chordNotes, noteMidi } from '../../src/music/chart'
import { chordTones, midiToFreq, parseChordName } from '../../src/music/theory'
import { TAXA } from './sinal'

/** Bloco de verdade: o acorde que soa, quantos tempos dura e a posição na cifra (-1 quando ela não cobre). */
export type Bloco = { acorde: string | null; tempos: number; trecho: number }
export type Banda = { bpm: number; deriva: number; semis: number; voz: number; bateria: number; semente: number; silencio: number }
export type Gabarito = { trecho: number; de: number; ate: number }

const cache = new Map<number, Float32Array>()
const corda = (m: number) => cache.get(m) ?? (cache.set(m, pluckSamples(m, TAXA, 2.5)), cache.get(m)!)

/** Uma banda inteira de mentira: guitarra, baixo, bateria e uma voz que passeia fora do acorde. Devolve o áudio e o gabarito. */
export function banda(blocos: Bloco[], o: Banda): { x: Float32Array; gabarito: Gabarito[] } {
  let seed = (o.semente * 7919 + 13) % 2147483647
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const total = blocos.reduce((s, b) => s + b.tempos, 0)
  // Andamento humano: anda devagar para cima e para baixo, e cada batida ainda treme uns milissegundos.
  const tempo: number[] = [o.silencio]
  let desvio = 0
  for (let i = 0; i < total * 2; i++) {
    desvio = Math.max(-o.deriva, Math.min(o.deriva, desvio + (rnd() - 0.5) * o.deriva * 0.25))
    tempo.push(tempo[i] + 30 / (o.bpm * (1 + desvio)))
  }
  const x = new Float32Array(Math.ceil((tempo[tempo.length - 1] + 2) * TAXA))
  const treme = () => (rnd() - 0.5) * 0.016
  const soma = (s: Float32Array, at: number, dur: number, g: number) => {
    const a = Math.round(at * TAXA), n = Math.min(s.length, Math.round(dur * TAXA))
    for (let i = Math.max(0, -a); i < n && a + i < x.length; i++) x[a + i] += s[i] * g * Math.min(1, (n - i) / 200)
  }
  const chiado = (at: number, dur: number, g: number, grave: number) => {
    const a = Math.round(at * TAXA), n = Math.round(dur * TAXA)
    let ant = 0
    for (let i = 0; i < n * 4 && a + i < x.length; i++) { const r = rnd() * 2 - 1; const v = r - ant * (1 - grave); ant = r; if (a + i >= 0) x[a + i] += v * g * Math.exp(-i / n) }
  }
  const bumbo = (at: number) => { const a = Math.round(at * TAXA); let f = 0; for (let i = 0; i < 0.25 * TAXA && a + i < x.length; i++) { f += (2 * Math.PI * (46 + 110 * Math.exp(-i / (0.03 * TAXA)))) / TAXA; if (a + i >= 0) x[a + i] += Math.sin(f) * o.bateria * Math.exp(-i / (0.07 * TAXA)) } }
  const canta = (midi: number, at: number, dur: number) => {
    const a = Math.round(at * TAXA), n = Math.round(dur * TAXA)
    const f = midiToFreq(midi)
    let fase = 0
    for (let i = 0; i < n && a + i < x.length; i++) {
      const t = i / TAXA
      fase += (2 * Math.PI * f * 2 ** ((0.35 * Math.sin(2 * Math.PI * 5.5 * t) * Math.min(1, t * 3)) / 12)) / TAXA
      const env = Math.min(1, t / 0.05, (dur - t) / 0.05)
      let v = 0
      for (let h = 1; h <= 7; h++) v += Math.sin(h * fase) / h ** 0.9
      x[a + i] += v * env * o.voz
    }
  }
  const gabarito: Gabarito[] = []
  let m = 0
  const escala = [0, 2, 4, 5, 7, 9, 11]
  let nota = 60
  for (const b of blocos) {
    const fim = m + b.tempos * 2
    if (b.trecho >= 0) gabarito.push({ trecho: b.trecho, de: tempo[m], ate: tempo[fim] })
    const ac = b.acorde ? parseChordName(b.acorde) : null
    const ns = b.acorde ? chordNotes(b.acorde).map(noteMidi) : []
    for (let k = m; k < fim; k++) {
      const at = tempo[k]
      const meia = tempo[k + 1] - at
      const par = k % 2 === 0
      const batida = (k >> 1) % 4
      chiado(at + treme() / 2, 0.02, 0.18 * o.bateria, 0)
      if (par && batida % 2 === 0) bumbo(at + treme() / 2)
      if (par && batida % 2 === 1) chiado(at + treme() / 2, 0.06, 0.5 * o.bateria, 0.7)
      if (ns.length && (par || rnd() < 0.6)) {
        const t = at + treme()
        ns.forEach((n, i) => soma(corda(n + o.semis), t + (par ? i : ns.length - i) * 0.008, meia * 1.9, (0.7 / Math.sqrt(ns.length)) * (par ? 1 : 0.7)))
      }
      if (ac && par) soma(corda((ac.bass ?? ac.root) + (((ac.bass ?? ac.root) < 4) ? 36 : 24) + o.semis), at + treme(), meia * 1.9, 0.6)
      if (o.voz && rnd() < 0.45) {
        nota = Math.max(55, Math.min(74, nota + Math.round((rnd() - 0.5) * 7)))
        const base = parseChordName(blocos.find((y) => y.acorde)!.acorde!)!.root
        // Metade das vezes numa nota do acorde, metade em qualquer nota da escala.
        const alvo = ac && rnd() < 0.5 ? chordTones(ac) : escala.map((e) => (e + base) % 12)
        while (!alvo.includes(nota % 12)) nota--
        canta(nota + o.semis + (rnd() - 0.5) * 0.3, at + treme() * 2, meia * (1 + Math.floor(rnd() * 3)))
      }
    }
    m = fim
  }
  let pico = 0
  for (const v of x) pico = Math.max(pico, Math.abs(v))
  // A compressão de uma gravação de rock.
  return { x: x.map((v) => Math.tanh((v / pico) * 2.5) * 0.7), gabarito }
}

import type { Drums, Tone } from '../music/chart'
import { ampli } from './ampli'
import { engine, pluckSamples } from './engine'

export type Voz = 'piano' | Tone
/** Um som com hora marcada, em segundos desde o começo do roteiro. */
export type Som = { em: number; toca: (at: number, corte: Corte) => void }
/** O que a tela acende em cada momento. */
export type Marco = { em: number; notas: number[] }
export type Roteiro = { id: string; sons: Som[]; marcos: Marco[]; dura: number; gira?: boolean }
export type Tocando = { id: string; i: number; notas: number[] }
/** Uma torneira por roteiro: fechar cala tudo que ele já agendou. */
type Corte = (voz: Voz) => AudioNode

type Mesa = { ctx: AudioContext; geral: GainNode; amplis: Record<Tone, GainNode>; ouvido: AnalyserNode }
let mesa: Mesa | null = null

/** Saída própria, para dar para calar de uma vez e para a tela desenhar a onda de verdade. */
function abre(): Mesa {
  const ctx = engine.start()
  if (mesa?.ctx === ctx) return mesa
  const geral = new GainNode(ctx, { gain: 0.8 })
  const ouvido = new AnalyserNode(ctx, { fftSize: 8192, smoothingTimeConstant: 0.72 })
  geral.connect(ouvido).connect(new DynamicsCompressorNode(ctx, { threshold: -10, ratio: 8, attack: 0.003, release: 0.15 })).connect(ctx.destination)
  // Distorção soa bem mais alta que nota limpa: aqui elas se alternam o tempo todo, então saem niveladas.
  const nivel = (tom: Tone, gain: number) => {
    const g = new GainNode(ctx, { gain })
    g.connect(geral)
    return ampli(ctx, tom, g)
  }
  mesa = { ctx, geral, ouvido, amplis: { limpo: nivel('limpo', 1.5), crunch: nivel('crunch', 0.8), metal: nivel('metal', 0.65) } }
  return mesa
}
/** O que está saindo agora, ou null se nada tocou ainda. */
export const ouvido = () => mesa?.ouvido ?? null

const cordas = new Map<number, AudioBuffer>()
function corda(midi: number) {
  const { ctx } = abre()
  let b = cordas.get(midi)
  if (!b) {
    const s = pluckSamples(midi, ctx.sampleRate, 2.8)
    b = ctx.createBuffer(1, s.length, ctx.sampleRate)
    b.copyToChannel(s, 0)
    cordas.set(midi, b)
  }
  return b
}

export type Toque = { dur?: number; vel?: number; abafa?: boolean; cima?: boolean; junto?: boolean }
/** Uma nota ou um acorde, no piano ou na guitarra. */
export function soa(notas: number[], voz: Voz, at: number, saida: AudioNode, { dur = 0.8, vel = 0.8, abafa = false, cima = false, junto = false }: Toque = {}) {
  const forca = vel / Math.sqrt(Math.max(1, notas.length * (voz === 'piano' ? 1 : 0.7)))
  if (voz === 'piano') return notas.forEach((m) => engine.key(m, { at, dur, vel: forca, saida }))
  const { ctx } = abre()
  const t = Math.max(at, ctx.currentTime)
  const ordem = [...notas].sort((a, b) => (cima ? b - a : a - b))
  ordem.forEach((m, i) => {
    const em = t + (junto ? 0 : i * 0.011)
    const src = new AudioBufferSourceNode(ctx, { buffer: corda(m) })
    const g = new GainNode(ctx, { gain: 0 })
    g.gain.setValueAtTime(0, em)
    g.gain.linearRampToValueAtTime(forca, em + 0.002)
    if (abafa) g.gain.setTargetAtTime(0, em + 0.03, 0.06)
    else g.gain.setTargetAtTime(0, em + dur, 0.05)
    src.connect(g)
    if (abafa) g.connect(new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 1100 })).connect(saida)
    else g.connect(saida)
    src.start(em)
    src.stop(em + (abafa ? 0.5 : dur + 0.4))
    src.onended = () => g.disconnect()
  })
}

/** Nota solta, tocada na hora do clique, sem parar o que estiver tocando. */
export function nota(notas: number[], voz: Voz, o?: Toque) {
  const m = abre()
  soa(notas, voz, m.ctx.currentTime, voz === 'piano' ? m.geral : m.amplis[voz], o)
}

/** Toca um roteiro por vez. Os sons saem pelo relógio do áudio e a tela pergunta a ele onde está. */
class Tocador {
  estado: Tocando | null = null
  private roteiro: Roteiro | null = null
  private t0 = 0
  private timer = 0
  private n = 0
  private fecha = () => {}
  private corte: Corte = () => abre().geral
  private fila = new Set<() => void>()

  assina = (f: () => void) => {
    this.fila.add(f)
    return () => void this.fila.delete(f)
  }
  private avisa(e: Tocando | null) {
    this.estado = e
    this.fila.forEach((f) => f())
  }

  tocar(r: Roteiro, espera = 0.07) {
    this.cala()
    if (!r.sons.length && !r.marcos.length) return this.avisa(null)
    const m = abre()
    engine.stopClip()
    const torneiras = new Map<Voz, GainNode>()
    this.corte = (voz) => {
      let g = torneiras.get(voz)
      if (!g) {
        g = new GainNode(m.ctx)
        g.connect(voz === 'piano' ? m.geral : m.amplis[voz])
        torneiras.set(voz, g)
      }
      return g
    }
    this.fecha = () => torneiras.forEach((g) => {
      g.gain.setTargetAtTime(0, m.ctx.currentTime, 0.02)
      setTimeout(() => g.disconnect(), 250)
    })
    this.roteiro = { ...r, sons: [...r.sons].sort((a, b) => a.em - b.em) }
    this.t0 = m.ctx.currentTime + espera
    this.n = 0
    this.timer = window.setInterval(this.anda, 25)
    this.avisa({ id: r.id, i: -1, notas: [] })
    this.anda()
  }

  private anda = () => {
    const r = this.roteiro
    if (!r) return
    const agora = engine.now
    // Em segundo plano o navegador só acorda uma vez por segundo.
    const janela = document.hidden ? 1.3 : 0.12
    const { length } = r.sons
    while (length && (r.gira || this.n < length)) {
      const s = r.sons[this.n % length]
      const at = this.t0 + s.em + Math.floor(this.n / length) * r.dura
      if (at > agora + janela) break
      if (at > agora - 0.1) s.toca(Math.max(at, agora), this.corte)
      this.n++
    }
    const p = this.posicao()
    if (p === null) return
    if (!r.gira && p >= r.dura) return this.parar()
    let i = -1
    while (i + 1 < r.marcos.length && r.marcos[i + 1].em <= p + 0.005) i++
    if (i !== this.estado?.i) this.avisa({ id: r.id, i, notas: r.marcos[i]?.notas ?? [] })
  }

  /** Segundos já ouvidos (dentro da volta, se o roteiro gira). Negativo antes do primeiro som. */
  posicao(): number | null {
    const r = this.roteiro
    if (!r) return null
    const p = engine.now - engine.latency - this.t0
    return r.gira && p > 0 ? p % r.dura : p
  }
  get dura() {
    return this.roteiro?.dura ?? 0
  }

  private cala() {
    clearInterval(this.timer)
    this.fecha()
    this.fecha = () => {}
    this.roteiro = null
  }
  parar = () => {
    if (!this.roteiro) return
    this.cala()
    this.avisa(null)
  }
}
export const tocador = new Tocador()

export type Faixa = {
  nome: string
  clip: number[][]
  /** Duração de cada grupo, em segundos. */
  passo?: number
  /** Sem voz, sai no timbre que a pessoa escolheu. */
  voz?: Voz
  /** Nome de cada grupo, para mostrar embaixo. */
  nomes?: string[]
  /** Palheta abafada em tudo, menos nos grupos com mais de uma nota. */
  abafa?: boolean
  bateria?: Drums
  /** Segundos por tempo da bateria. Sem isso, um grupo é um tempo. */
  tempo?: number
  gira?: boolean
}

/** Notas em sequência. Grupo vazio é silêncio ou a nota anterior soando mais. */
export function sequencia(id: string, f: Faixa, voz: Voz): Roteiro {
  const passo = f.passo ?? 0.42
  const som = f.voz ?? voz
  const { length } = f.clip
  const dura = length * passo
  const sons: Som[] = f.clip.flatMap((g, i) => {
    if (!g.length) return []
    let fim = i + 1
    while (fim < length && !f.clip[fim].length) fim++
    const dur = fim === length ? Math.max(1.1, (fim - i) * passo) : (fim - i) * passo
    return [{ em: i * passo, toca: (at, corte) => soa(g, som, at, corte(som), { dur, abafa: f.abafa && g.length === 1 }) }]
  })
  if (f.bateria) sons.push(...bateria(f.bateria, dura, f.tempo ?? passo))
  return { id, sons, marcos: f.clip.flatMap((g, i) => (g.length ? [{ em: i * passo, notas: g }] : [])), dura: f.gira ? dura : dura + 0.9, gira: f.gira }
}

const COMPASSO: Partial<Record<Drums, number>> = { seis: 24, valsa: 12 }
export const bateria = (estilo: Drums, dura: number, tempo: number, compasso = COMPASSO[estilo] ?? 16): Som[] =>
  Array.from({ length: Math.round((dura / tempo) * 4) }, (_, n) => ({ em: (n * tempo) / 4, toca: (at) => engine.drum(estilo, n % compasso, at) }))

let chiado: AudioBuffer | null = null
/** Palma: três estalos quase juntos, como gente de verdade. */
export function palma(at: number) {
  const { ctx, geral } = abre()
  if (chiado?.sampleRate !== ctx.sampleRate) {
    chiado = ctx.createBuffer(1, ctx.sampleRate / 5, ctx.sampleRate)
    const d = chiado.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  const t = Math.max(at, ctx.currentTime)
  const g = new GainNode(ctx, { gain: 0 })
  for (const [d, v] of [[0, 0.5], [0.011, 0.4], [0.023, 0.7]]) {
    g.gain.setValueAtTime(v, t + d)
    g.gain.exponentialRampToValueAtTime(0.02, t + d + 0.01)
  }
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.14)
  const src = new AudioBufferSourceNode(ctx, { buffer: chiado })
  src.connect(new BiquadFilterNode(ctx, { type: 'bandpass', frequency: 1300, Q: 1.1 })).connect(g).connect(geral)
  src.start(t)
  src.stop(t + 0.16)
  src.onended = () => g.disconnect()
}

/** Batida clássica, a mesma das lições de acorde. */
const BATIDA: [number, boolean][] = [[0, false], [1, false], [1.5, true], [2.5, true], [3, false], [3.5, true]]
const GALOPE: [number, boolean][] = [0, 1, 2, 3].flatMap((b) => [[b, false], [b + 0.5, false], [b + 0.75, true]] as [number, boolean][])
export type Banda = { estilo?: Drums; tom?: Tone; tempo?: number; tempos?: number; gira?: boolean }
/** Baixo, guitarra e bateria tocando uma sequência de acordes. A primeira nota de cada acorde é o baixo. */
export function banda(id: string, acordes: number[][], { estilo = 'rock', tom = 'crunch', tempo = 0.46, tempos = 4, gira = true }: Banda = {}): Roteiro {
  const cada = tempo * tempos
  const dura = acordes.length * cada
  const metal = estilo === 'metal'
  const sons = acordes.flatMap(([baixo, ...alto], i): Som[] => {
    const t = i * cada
    // No metal a distorção pede só tônica e quinta, como na vida real.
    const acorde = metal ? [baixo, baixo + 7, baixo + 12] : alto
    return [
      ...Array.from({ length: tempos * 2 }, (_, n): Som => ({ em: t + (n * tempo) / 2, toca: (at, corte) => { soa([baixo - 12, baixo], 'limpo', at, corte('limpo'), { dur: tempo * 0.42, vel: n % 2 ? 0.55 : 0.75, junto: true }) } })),
      ...(metal ? GALOPE : BATIDA).filter(([b]) => b < tempos).map(([b, cima], n): Som => ({
        em: t + b * tempo,
        toca: (at, corte) => soa(metal && n ? [baixo] : acorde, tom, at, corte(tom), { dur: tempo * (metal ? 0.45 : 0.9), vel: b ? 0.6 : 0.8, cima, abafa: metal && n > 0 }),
      })),
    ]
  })
  sons.push(...bateria(estilo, dura, tempo))
  return { id, sons, marcos: acordes.map((notas, i) => ({ em: i * cada, notas })), dura: gira ? dura : dura + 0.6, gira }
}

/** Reações do exercício. Quanto maior a sequência de acertos, mais alta e mais cheia a resposta. */
const SUBIDA = [64, 67, 69, 71, 74, 76, 79, 81]
export const efeito = {
  acerto(seguidas: number) {
    const n = Math.min(seguidas, SUBIDA.length - 1)
    const { ctx, amplis } = abre()
    const t = ctx.currentTime + 0.01
    soa([SUBIDA[Math.max(0, n - 1)]], 'limpo', t, amplis.limpo, { dur: 0.12, vel: 0.5 })
    soa([SUBIDA[n]], 'limpo', t + 0.08, amplis.limpo, { dur: 0.3, vel: 0.5 })
    if (seguidas < 3) return
    const r = [40, 43, 45, 47, 50, 52][Math.min(5, seguidas - 3)]
    soa([r, r + 7, r + 12], 'crunch', t + 0.08, amplis.crunch, { dur: 0.35, vel: 0.65 })
    engine.drum('rock', 0, t + 0.08)
  },
  /** Palheta abafada na corda grave: seco e baixo, sem buzina de erro. */
  erro() {
    nota([41, 40], 'limpo', { abafa: true, vel: 0.8 })
  },
  /** Peça encaixada, ficha colocada. */
  encaixe(n = 0) {
    nota([SUBIDA[n % SUBIDA.length] - 12], 'limpo', { abafa: true, vel: 0.7 })
  },
  /** Fim da lição: um golpe por palheta ganha. O último segura. */
  fim(palhetas: number) {
    const sons = [40, 43, 45].slice(0, palhetas).map((r, i): Som => ({
      em: i * 0.32,
      toca: (at, corte) => {
        const ultimo = i === palhetas - 1
        soa([r, r + 7, r + 12], 'metal', at, corte('metal'), { dur: ultimo ? 1.5 : 0.2 })
        engine.drum('rock', 0, at)
        if (ultimo) engine.drum('rock', 4, at)
      },
    }))
    tocador.tocar({ id: 'fim', sons, marcos: [], dura: 3 }, 0.35)
  },
}

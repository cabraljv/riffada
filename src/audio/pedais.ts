import type { Pedais, Pedal, Tone } from '../tipos/som'
import { ampli } from './ampli'

/**
 * Os pedais que precisam seguir o som amostra por amostra. Rodam na thread de áudio e não acrescentam atraso: o
 * compressor do navegador olha o som antes de soltar, e isso se sente ao tocar.
 */
export const PEDAIS = `
class Pedal extends AudioWorkletProcessor {
  static get parameterDescriptors() { return [{ name: 'quanto', defaultValue: 0.5, automationRate: 'k-rate' }] }
  constructor() { super(); this.vivo = true; this.nivel = 0; this.port.onmessage = () => { this.vivo = false } }
  process(inputs, outputs, p) {
    if (!this.vivo) return false
    const x = inputs[0][0]
    if (x) this.passa(x, outputs[0][0], p.quanto[0])
    else outputs[0][0].fill(0)
    return true
  }
  segue(a, sobe, desce) { this.nivel = a + (this.nivel - a) * (a > this.nivel ? sobe : desce); return this.nivel }
}
const some = (s) => Math.exp(-1 / (s * sampleRate))

// Segura a palhetada e levanta o fim da nota.
registerProcessor('compressor', class extends Pedal {
  passa(x, y, q) {
    const sobe = some(0.001), desce = some(0.12), limiar = 0.35 - 0.28 * q, forca = 0.5 + 0.35 * q
    const ganho = Math.pow(0.6 / limiar, forca * 0.6)
    for (let i = 0; i < x.length; i++) {
      const n = this.segue(Math.abs(x[i]), sobe, desce)
      y[i] = x[i] * ganho * (n > limiar ? Math.pow(limiar / n, forca) : 1)
    }
  }
})

// Wah que abre sozinho com a força da palhetada.
registerProcessor('wah', class extends Pedal {
  passa(x, y, q) {
    const sobe = some(0.006), desce = some(0.14), r = 0.5 - 0.3 * q
    this.b ??= 0; this.g ??= 0
    for (let i = 0; i < x.length; i++) {
      const n = Math.min(1, this.segue(Math.abs(x[i]), sobe, desce) * 2.2)
      const f = 2 * Math.sin(Math.PI * Math.min(0.12, (350 + 1900 * n) / sampleRate))
      this.g += f * this.b
      this.b += f * (x[i] - this.g - r * this.b)
      y[i] = this.b * (0.55 + 0.35 * r) + x[i] * 0.25 * (1 - q)
    }
  }
})

// Uma oitava abaixo: vira o sinal a cada volta inteira da corda. Como nos pedais antigos, só entende uma nota por vez.
registerProcessor('oitava', class extends Pedal {
  passa(x, y, q) {
    // Três filtros graves seguidos: na corda grave o segundo harmônico é mais forte que a nota, e contaria voltas a mais.
    const a = 1 - Math.exp(-2 * Math.PI * 70 / sampleRate), b = 1 - Math.exp(-2 * Math.PI * 500 / sampleRate)
    const sobe = some(0.002), desce = some(0.06)
    this.l ??= [0, 0, 0]; this.h ??= [0, 0]; this.lado ??= 1; this.armado ??= false; this.s ??= 0; this.v ??= 0
    for (let i = 0; i < x.length; i++) {
      let g = x[i]
      // Tira antes o que é mais grave que a guitarra: nas agudas, os filtros deixariam só isso.
      for (let k = 0; k < 2; k++) g -= this.h[k] += a * (g - this.h[k])
      for (let k = 0; k < 3; k++) g = this.l[k] += a * (g - this.l[k])
      const n = this.segue(Math.abs(g), sobe, desce)
      if (g < -0.3 * n) this.armado = true
      else if (this.armado && g > 0) { this.armado = false; this.lado = -this.lado }
      // Os filtros comem o volume da nota aguda: quem dá o tamanho é a guitarra que entrou.
      const e = Math.abs(x[i])
      this.v = e + (this.v - e) * (e > this.v ? sobe : desce)
      this.s += b * ((n > 1e-7 ? g / n : 0) * this.lado * this.v - this.s)
      y[i] = x[i] * (1 - 0.2 * q) + this.s * q
    }
  }
})`

/** Ordem do som, como numa pedaleira de verdade: os primeiros mexem no que chega ao amplificador; os outros, no que sai dele. */
export const ANTES: Pedal[] = ['compressor', 'wah', 'oitava', 'drive', 'fuzz']
export const DEPOIS: Pedal[] = ['phaser', 'flanger', 'chorus', 'tremolo', 'eco', 'reverb', 'catedral']

/** Os que sujam o som também levantam o chiado. */
export const SUJOS: Pedal[] = ['drive', 'fuzz']

/** Um pedal montado. `ajusta` gira o botão com o som passando. */
type Caixa = { entrada: AudioNode; saida: AudioNode; ajusta: (q: number) => void; fim?: () => void }

const ganho = (ctx: BaseAudioContext, gain = 0) => new GainNode(ctx, { gain })
const gira = (ctx: BaseAudioContext, ...mudas: [AudioParam, number][]) => mudas.forEach(([p, v]) => p.setTargetAtTime(v, ctx.currentTime, 0.02))
/** Corta em 1: o ganho antes dela decide o quanto suja. `torto` desequilibra os dois lados da onda. */
const curva = (forca: number, torto = 0) => Float32Array.from({ length: 2048 }, (_, i) => Math.tanh(((i / 2047) * 2 - 1) * forca + torto) - Math.tanh(torto))

/** O vaivém lento dos pedais de modulação. */
function vaivem(ctx: BaseAudioContext, frequency: number, ...alvos: [GainNode, AudioParam][]) {
  const osc = new OscillatorNode(ctx, { frequency })
  for (const [fundo, p] of alvos) osc.connect(fundo).connect(p)
  osc.start()
  return () => osc.stop()
}

function processador(ctx: BaseAudioContext, nome: string): Caixa {
  const no = new AudioWorkletNode(ctx, nome, { channelCount: 1, channelCountMode: 'explicit', outputChannelCount: [1] })
  return { entrada: no, saida: no, ajusta: (q) => void (no.parameters.get('quanto')!.value = q), fim: () => no.port.postMessage('fim') }
}

const salas = new WeakMap<BaseAudioContext, Map<number, AudioBuffer>>()
/** Som de sala feito de ruído que morre. Guardado: fazer de novo a cada troca engasgaria a tela. */
function sala(ctx: BaseAudioContext, segundos: number) {
  const feitas = salas.get(ctx) ?? new Map<number, AudioBuffer>()
  salas.set(ctx, feitas)
  let b = feitas.get(segundos)
  if (!b) {
    b = ctx.createBuffer(2, Math.floor(ctx.sampleRate * segundos), ctx.sampleRate)
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c)
      let grave = 0
      for (let i = 0; i < d.length; i++) {
        const t = i / d.length
        // O agudo morre antes do grave, como numa sala.
        grave += (0.75 - 0.6 * t) * (Math.random() * 2 - 1 - grave)
        d[i] = grave * (1 - t) ** 2 * Math.exp(-4.5 * t)
      }
    }
    feitas.set(segundos, b)
  }
  return b
}

/** Som seco inteiro mais a sala por cima: a palhetada não atrasa. */
function ambiente(ctx: BaseAudioContext, segundos: number, volume: number): Caixa {
  const [entrada, saida, seco, molhado] = [ganho(ctx, 1), ganho(ctx, 1), ganho(ctx, 1), ganho(ctx)]
  entrada.connect(seco).connect(saida)
  entrada.connect(new BiquadFilterNode(ctx, { type: 'highpass', frequency: 180 })).connect(new ConvolverNode(ctx, { buffer: sala(ctx, segundos) })).connect(molhado).connect(saida)
  return { entrada, saida, ajusta: (q) => gira(ctx, [seco.gain, 1 - 0.3 * q], [molhado.gain, volume * q]) }
}

const MONTA: Record<Pedal, (ctx: BaseAudioContext) => Caixa> = {
  compressor: (ctx) => processador(ctx, 'compressor'),
  wah: (ctx) => processador(ctx, 'wah'),
  oitava: (ctx) => processador(ctx, 'oitava'),
  drive: (ctx) => {
    // Só o médio suja; o grave passa limpo, e por isso o acorde não embola.
    const [entrada, saida, forca, volume, limpo] = [ganho(ctx, 1), ganho(ctx, 1), ganho(ctx), ganho(ctx), ganho(ctx, 0.5)]
    entrada.connect(new BiquadFilterNode(ctx, { type: 'highpass', frequency: 420, Q: 0.5 })).connect(forca)
      .connect(new WaveShaperNode(ctx, { curve: curva(3), oversample: '2x' }))
      .connect(new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 3600, Q: 0.6 })).connect(volume).connect(saida)
    entrada.connect(new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 420, Q: 0.5 })).connect(limpo).connect(saida)
    return { entrada, saida, ajusta: (q) => gira(ctx, [forca.gain, 0.8 + 7 * q * q], [volume.gain, 0.55 - 0.1 * q]) }
  },
  fuzz: (ctx) => {
    const [entrada, saida] = [ganho(ctx), ganho(ctx, 0.42)]
    entrada.connect(new WaveShaperNode(ctx, { curve: curva(8, 0.4), oversample: '2x' }))
      .connect(new BiquadFilterNode(ctx, { type: 'highpass', frequency: 75 }))
      .connect(new BiquadFilterNode(ctx, { type: 'peaking', frequency: 750, Q: 0.7, gain: -6 }))
      .connect(new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 3400, Q: 0.7 })).connect(saida)
    return { entrada, saida, ajusta: (q) => gira(ctx, [entrada.gain, 0.6 + 9 * q * q]) }
  },
  phaser: (ctx) => {
    const [entrada, saida, molhado, volta] = [ganho(ctx, 1), ganho(ctx, 0.75), ganho(ctx), ganho(ctx)]
    const filtros = [350, 700, 1200, 2100].map((frequency) => new BiquadFilterNode(ctx, { type: 'allpass', frequency, Q: 0.6 }))
    entrada.connect(saida)
    filtros.reduce<AudioNode>((de, f) => de.connect(f), entrada).connect(molhado).connect(saida)
    // Volta por um atraso, que o navegador exige em todo laço.
    filtros[3].connect(new DelayNode(ctx, { delayTime: 0.003 })).connect(volta).connect(filtros[0])
    const fim = vaivem(ctx, 0.45, ...filtros.map((f): [GainNode, AudioParam] => [ganho(ctx, 1500), f.detune]))
    return { entrada, saida, fim, ajusta: (q) => gira(ctx, [molhado.gain, q], [volta.gain, 0.35 * q]) }
  },
  flanger: (ctx) => {
    const [entrada, saida, molhado, volta, fundo] = [ganho(ctx, 1), ganho(ctx, 0.75), ganho(ctx), ganho(ctx), ganho(ctx, 0.002)]
    const atraso = new DelayNode(ctx, { delayTime: 0.005, maxDelayTime: 0.02 })
    entrada.connect(saida)
    entrada.connect(atraso).connect(molhado).connect(saida)
    atraso.connect(volta).connect(atraso)
    const fim = vaivem(ctx, 0.25, [fundo, atraso.delayTime])
    return { entrada, saida, fim, ajusta: (q) => gira(ctx, [molhado.gain, 0.9 * q], [volta.gain, 0.6 * q]) }
  },
  chorus: (ctx) => {
    // Uma cópia desafinando para cada lado: no fone o som abre.
    const [entrada, saida, molhado, sobe, desce] = [ganho(ctx, 1), ganho(ctx, 0.85), ganho(ctx), ganho(ctx, 0.0022), ganho(ctx, -0.0022)]
    const lados = new ChannelMergerNode(ctx, { numberOfInputs: 2 })
    const [esq, dir] = [0.014, 0.019].map((delayTime) => new DelayNode(ctx, { delayTime, maxDelayTime: 0.05, channelCount: 1, channelCountMode: 'explicit' }))
    entrada.connect(saida)
    entrada.connect(esq).connect(lados, 0, 0)
    entrada.connect(dir).connect(lados, 0, 1)
    lados.connect(molhado).connect(saida)
    const fim = vaivem(ctx, 0.8, [sobe, esq.delayTime], [desce, dir.delayTime])
    return { entrada, saida, fim, ajusta: (q) => gira(ctx, [molhado.gain, 0.9 * q]) }
  },
  tremolo: (ctx) => {
    const [no, fundo] = [ganho(ctx, 1), ganho(ctx)]
    const fim = vaivem(ctx, 5.2, [fundo, no.gain])
    return { entrada: no, saida: no, fim, ajusta: (q) => gira(ctx, [no.gain, 1 - 0.45 * q], [fundo.gain, 0.45 * q]) }
  },
  eco: (ctx) => {
    const [entrada, saida, molhado, volta] = [ganho(ctx, 1), ganho(ctx, 1), ganho(ctx), ganho(ctx)]
    const atraso = new DelayNode(ctx, { delayTime: 0.38, maxDelayTime: 1 })
    entrada.connect(saida)
    // Cada repetição volta mais escura e some atrás do que está sendo tocado.
    entrada.connect(atraso).connect(new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 2600, Q: 0.5 })).connect(molhado).connect(saida)
    atraso.connect(new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 2600, Q: 0.5 })).connect(volta).connect(atraso)
    return { entrada, saida, ajusta: (q) => gira(ctx, [molhado.gain, 0.6 * q], [volta.gain, 0.15 + 0.45 * q]) }
  },
  reverb: (ctx) => ambiente(ctx, 1.6, 3),
  catedral: (ctx) => ambiente(ctx, 5, 2),
}

/**
 * Vários pedais no máximo passariam do que a placa aguenta e estalariam. Até 0,75 o som passa igual; dali em diante
 * amassa sem chegar a 1. Não é o limitador do navegador porque ele atrasa.
 */
const TETO = Float32Array.from({ length: 4097 }, (_, i) => {
  const x = (i / 4096) * 8 - 4
  const a = Math.abs(x)
  return a < 0.75 ? x : Math.sign(x) * (0.75 + 0.24 * Math.tanh((a - 0.75) / 0.24))
})
function teto(ctx: BaseAudioContext, saida: AudioNode) {
  const entrada = ganho(ctx, 0.25)
  entrada.connect(new WaveShaperNode(ctx, { curve: TETO })).connect(saida)
  return entrada
}

export const ligados = (pedais: Pedais) => [...ANTES, ...DEPOIS].filter((p) => pedais[p] !== undefined)

export type Corrente = { entrada: AudioNode; ajusta: (pedais: Pedais) => void; fim: () => void }

/** Liga os pedais em volta do amplificador, de trás para a frente. O som sai em `saida`. */
export function corrente(ctx: BaseAudioContext, timbre: Tone | 'direto', pedais: Pedais, saida: AudioNode): Corrente {
  const caixas: [Pedal, Caixa][] = []
  const encaixa = (lista: Pedal[], alvo: AudioNode) => lista.filter((p) => pedais[p] !== undefined).reduceRight<AudioNode>((a, p) => {
    const caixa = MONTA[p](ctx)
    caixa.saida.connect(a)
    caixas.push([p, caixa])
    return caixa.entrada
  }, alvo)
  const depois = encaixa(DEPOIS, ligados(pedais).length ? teto(ctx, saida) : saida)
  const entrada = encaixa(ANTES, timbre === 'direto' ? depois : ampli(ctx, timbre, depois, true))
  const ajusta = (novos: Pedais) => caixas.forEach(([p, c]) => c.ajusta(novos[p] ?? 0))
  ajusta(pedais)
  return { entrada, ajusta, fim: () => caixas.forEach(([, c]) => c.fim?.()) }
}

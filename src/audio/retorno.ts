import type { Ajuste, Timbre, Tone } from '../tipos/som'
import { ANTES, corrente, ligados, SUJOS, type Corrente } from './pedais'

/**
 * Cala o chiado entre as notas e nivela a entrada, porque cada pedaleira manda um volume e a distorção
 * depende dele. Com `nivela` em 0 o som passa intocado. Roda na thread de áudio, sem guardar som: não acrescenta atraso.
 */
export const PORTA = `registerProcessor('porta', class extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [{ name: 'limiar', defaultValue: 0.004, automationRate: 'k-rate' }, { name: 'nivela', defaultValue: 1, automationRate: 'k-rate' }]
  }
  constructor() {
    super()
    this.nivel = 0; this.pico = 0.15; this.abre = 0; this.ganho = 1; this.segura = 0; this.vivo = true
    this.port.onmessage = () => { this.vivo = false }
  }
  process(inputs, outputs, p) {
    if (!this.vivo) return false
    const out = outputs[0][0]
    const ch = inputs[0]
    if (!ch[0]) { out.fill(0); return true }
    if (!p.nivela[0]) {
      for (let i = 0; i < out.length; i++) { out[i] = 0; for (let c = 0; c < ch.length; c++) out[i] += ch[c][i] }
      return true
    }
    const limiar = p.limiar[0]
    const cai = Math.exp(-1 / (0.02 * sampleRate))
    const abre = 1 - Math.exp(-1 / (0.001 * sampleRate))
    const fecha = 1 - Math.exp(-1 / (0.06 * sampleRate))
    const lento = Math.exp(-1 / (3 * sampleRate))
    for (let i = 0; i < out.length; i++) {
      let x = 0
      for (let c = 0; c < ch.length; c++) x += ch[c][i]
      const a = Math.abs(x)
      this.nivel = Math.max(a, this.nivel * cai)
      if (this.nivel > limiar) this.segura = 0.08 * sampleRate
      else if (this.nivel < limiar * 0.6 && this.segura > 0) this.segura--
      const alvo = this.segura > 0 ? 1 : 0
      this.abre += (alvo - this.abre) * (alvo ? abre : fecha)
      if (alvo) this.pico = Math.max(a, 0.02, this.pico * lento)
      // Sobe devagar e desce na hora: depois de uma nota morrendo, a palhetada forte não pode entrar com o ganho lá em cima.
      const g = Math.min(12, 0.6 / Math.max(a, this.pico))
      this.ganho = g < this.ganho ? g : this.ganho + (g - this.ganho) * 0.0005
      out[i] = x * this.ganho * this.abre
    }
    return true
  }
})`

/** Com muita distorção o chiado cresce junto: a porta fecha mais cedo. */
const LIMIAR: Record<Tone, number> = { limpo: 0.003, crunch: 0.004, metal: 0.007 }

/** O som da própria guitarra, de volta para o fone de quem toca. */
class Retorno {
  private ctx: AudioContext | null = null
  private porta: AudioWorkletNode | null = null
  private fonte: AudioNode | null = null
  private saida: GainNode | null = null
  private canal: { chave: string; som: Corrente; mistura: GainNode } | null = null
  private musica: Tone = 'crunch'
  private ajuste: Ajuste = { ligado: false, timbre: 'auto', volume: 0.8 }
  /** Por que a guitarra não está saindo, para mostrar nos ajustes. */
  erro = ''
  /** Atraso que a entrada diz ter, em segundos. */
  private entrada = 0

  /** Qual timbre está valendo agora. */
  get timbre() {
    return this.ajuste.timbre === 'auto' ? this.musica : this.ajuste.timbre
  }

  /** Atraso aproximado da corda até o fone, em ms. null enquanto não há som passando. */
  get atraso() {
    return this.ctx && this.porta ? Math.round((this.entrada + this.ctx.baseLatency + (this.ctx.outputLatency || 0)) * 1000) : null
  }

  ajustar(a: Ajuste) {
    this.ajuste = a
    this.aplicar()
  }
  /** A música aberta pede este som. */
  tocar(tone: Tone) {
    this.musica = tone
    this.aplicar()
  }

  /** Chamado pela entrada de áudio quando abre, com o módulo da porta já carregado. */
  conectar(ctx: AudioContext, fonte: AudioNode, latencia = 0) {
    this.soltar()
    this.ctx = ctx
    this.fonte = fonte
    this.entrada = latencia
    this.aplicar()
  }
  soltar() {
    this.calar()
    this.saida?.disconnect()
    this.ctx = this.fonte = this.saida = null
  }

  /** Desmonta o caminho do som. O processador só morre quando avisado. */
  private calar() {
    if (this.porta) this.fonte?.disconnect(this.porta)
    this.porta?.port.postMessage('fim')
    this.porta?.disconnect()
    this.canal?.mistura.disconnect()
    this.canal?.som.fim()
    this.porta = this.canal = null
  }

  private aplicar() {
    const { ctx, fonte } = this
    if (!ctx || !fonte) return
    if (!this.ajuste.ligado) return this.calar()
    if (!this.porta) {
      this.porta = new AudioWorkletNode(ctx, 'porta', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1] })
      fonte.connect(this.porta)
    }
    // Direto na saída: o limitador do resto do app olha o som antes de soltar, e isso atrasaria a guitarra.
    this.saida ??= new GainNode(ctx, { gain: 0 })
    this.saida.connect(ctx.destination)
    this.saida.gain.setTargetAtTime(this.ajuste.volume, ctx.currentTime, 0.02)
    this.trocar(ctx, this.porta, this.timbre)
  }

  private trocar(ctx: AudioContext, porta: AudioWorkletNode, timbre: Exclude<Timbre, 'auto'>) {
    const pedais = this.ajuste.pedais ?? {}
    const usados = ligados(pedais)
    const chave = [timbre, ...usados].join()
    // Os mesmos pedais: só giraram um botão, e remontar tudo cortaria o som.
    if (this.canal?.chave === chave) return this.canal.som.ajusta(pedais)
    const velho = this.canal
    const mistura = new GainNode(ctx, { gain: 0 })
    mistura.connect(this.saida!)
    const som = corrente(ctx, timbre, pedais, mistura)
    porta.connect(som.entrada)
    // Os pedais de antes do amplificador também dependem do volume que chega.
    const intocado = timbre === 'direto' && !usados.some((p) => ANTES.includes(p))
    porta.parameters.get('nivela')!.value = intocado ? 0 : 1
    const limpo = timbre === 'direto' ? 'limpo' : timbre
    porta.parameters.get('limiar')!.value = Math.max(LIMIAR[limpo], usados.some((p) => SUJOS.includes(p)) ? 0.006 : 0)
    mistura.gain.setTargetAtTime(timbre === 'direto' ? 0.7 : 1, ctx.currentTime, 0.01)
    this.canal = { chave, som, mistura }
    if (!velho) return
    // Some devagar para não estalar; depois a porta deixa de alimentar o canal velho.
    velho.mistura.gain.setTargetAtTime(0, ctx.currentTime, 0.01)
    setTimeout(() => {
      velho.mistura.disconnect()
      velho.som.fim()
      // Se nesse meio tempo o som foi desligado, a porta já soltou tudo.
      if (this.porta === porta) porta.disconnect(velho.som.entrada)
    }, 120)
  }
}

export const retorno = new Retorno()

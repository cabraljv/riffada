import type { Drums, Note, Technique } from '../music/chart'
import { midiToFreq, TUNING } from '../music/theory'
import type { Tone, Volumes } from '../tipos/som'
import { ampli } from './ampli'

const NORMAL: Volumes = { gravacao: 1, guia: 1, bateria: 1, clique: 1 }
type Voice = { src: AudioBufferSourceNode; gain: GainNode }

/** Corda dedilhada por Karplus-Strong. Gerada uma vez por nota e guardada. */
export function pluckSamples(midi: number, rate: number, seconds = 3.6): Float32Array<ArrayBuffer> {
  const freq = midiToFreq(midi)
  const n = Math.floor(rate * seconds)
  const out = new Float32Array(n)
  const period = rate / freq
  const len = Math.floor(period - 0.5)
  const frac = period - 0.5 - len
  const line = new Float32Array(len + 1)
  // Ruído com semente fixa: a mesma nota soa sempre igual.
  let seed = midi * 7919 + 17
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1
  for (let i = 0; i <= len; i++) line[i] = rnd()
  // Suaviza o ataque nas graves e simula a palheta perto da ponte.
  const smooth = midi < 52 ? 3 : midi < 60 ? 2 : 1
  for (let k = 0; k < smooth; k++) for (let i = len; i > 0; i--) line[i] = (line[i] + line[i - 1]) / 2
  const pick = Math.max(1, Math.floor(len * 0.16))
  const shaped = line.map((x, i) => x - 0.85 * line[(i - pick + len + 1) % (len + 1)])
  const damp = Math.min(0.9992, 0.9935 + (0.0055 * Math.max(0, 76 - midi)) / 36)
  let p = 0
  let prev = 0
  let peak = 0
  for (let i = 0; i < n; i++) {
    const a = shaped[p]
    const b = shaped[(p + 1) % (len + 1)]
    const cur = a * frac + b * (1 - frac)
    const y = damp * 0.5 * (cur + prev)
    prev = cur
    out[i] = a
    shaped[p] = y
    p = (p + 1) % (len + 1)
    peak = Math.max(peak, Math.abs(a))
  }
  const fade = Math.floor(rate * 0.25)
  for (let i = 0; i < n; i++) out[i] = (out[i] / (peak || 1)) * Math.min(1, (n - i) / fade)
  return out
}

class AudioEngine {
  ctx: AudioContext | null = null
  private master!: GainNode
  private guitarOut!: GainNode
  private drumOut!: GainNode
  private gravOut!: GainNode
  private grav: AudioBufferSourceNode[] = []
  private cliqueOut!: GainNode
  /** Quanto a banda do app e a gravação tocam antes do volume que a pessoa escolheu. */
  private banda = 0.75
  private abafada = false
  private volumes = NORMAL
  private inputs!: Record<Tone, GainNode>
  private noise!: AudioBuffer
  private buffers = new Map<number, AudioBuffer>()
  private voices: (Voice | null)[] = [null, null, null, null, null, null]
  private trecho: GainNode | null = null
  /** Pede ao navegador o menor atraso possível, para quem ouve a própria guitarra por aqui. Só vale antes do primeiro som. */
  aoVivo = false
  tone: Tone = 'crunch'

  /** Precisa ser chamado dentro de um toque ou clique (regra dos navegadores). */
  start(): AudioContext {
    if (!this.ctx) this.build()
    if (this.ctx!.state !== 'running') void this.ctx!.resume()
    return this.ctx!
  }

  get now() {
    return this.ctx?.currentTime ?? 0
  }

  /** Tempo entre agendar um som e ele sair no alto-falante, em segundos. */
  get latency() {
    return Math.min(0.35, this.ctx?.outputLatency || this.ctx?.baseLatency || 0)
  }

  private build() {
    const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession
    if (session) session.type = 'playback'
    const ctx = (this.ctx = new AudioContext({ latencyHint: this.aoVivo ? 0 : 'interactive' }))
    const limiter = new DynamicsCompressorNode(ctx, { threshold: -10, ratio: 8, attack: 0.003, release: 0.15 })
    this.master = new GainNode(ctx, { gain: 0.8 })
    this.master.connect(limiter).connect(ctx.destination)
    this.guitarOut = new GainNode(ctx, { gain: 1 })
    this.drumOut = new GainNode(ctx)
    this.cliqueOut = new GainNode(ctx)
    this.gravOut = new GainNode(ctx)
    this.guitarOut.connect(this.master)
    this.drumOut.connect(this.master)
    this.cliqueOut.connect(this.master)
    this.gravOut.connect(this.master)
    this.aplica()

    // Um pouco de sala.
    const ir = ctx.createBuffer(2, ctx.sampleRate * 1.1, ctx.sampleRate)
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch)
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.5
    }
    const room = new ConvolverNode(ctx, { buffer: ir })
    const send = new GainNode(ctx, { gain: 0.1 })
    this.guitarOut.connect(send).connect(room).connect(this.master)

    this.inputs = { limpo: ampli(ctx, 'limpo', this.guitarOut), crunch: ampli(ctx, 'crunch', this.guitarOut), metal: ampli(ctx, 'metal', this.guitarOut) }

    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const nd = this.noise.getChannelData(0)
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1
  }

  private buffer(midi: number) {
    let b = this.buffers.get(midi)
    if (!b) {
      const s = pluckSamples(midi, this.ctx!.sampleRate)
      b = this.ctx!.createBuffer(1, s.length, this.ctx!.sampleRate)
      b.copyToChannel(s, 0)
      this.buffers.set(midi, b)
    }
    return b
  }

  pluck(string: number, fret: number, o: { at?: number; vel?: number; dur?: number; tech?: Technique; tone?: Tone } = {}) {
    const ctx = this.start()
    const at = Math.max(o.at ?? 0, ctx.currentTime)
    const old = this.voices[string]
    if (old) {
      old.gain.gain.setTargetAtTime(0, at, 0.006)
      old.src.stop(at + 0.06)
    }
    const src = new AudioBufferSourceNode(ctx, { buffer: this.buffer(TUNING[string] + fret) })
    const ligado = o.tech === 'h' || o.tech === 'p' || o.tech === 's'
    const vel = (o.vel ?? 0.8) * (ligado ? 0.6 : 1)
    const gain = new GainNode(ctx, { gain: 0 })
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(vel, at + (ligado ? 0.008 : 0.002))
    const dur = o.dur ?? 3
    if (o.tech === 'pm') gain.gain.setTargetAtTime(0, at + 0.03, 0.06)
    else gain.gain.setTargetAtTime(0, at + dur, 0.05)
    if (o.tech === 'b') {
      const w = Math.min(0.28, dur * 0.4)
      src.playbackRate.setValueAtTime(1, at)
      src.playbackRate.setValueAtTime(1, at + 0.06)
      src.playbackRate.linearRampToValueAtTime(2 ** (2 / 12), at + 0.06 + w)
    }
    if (o.tech === 'v') {
      const steps = Math.max(8, Math.floor(dur * 40))
      src.playbackRate.setValueCurveAtTime(
        Float32Array.from({ length: steps }, (_, i) => 2 ** ((0.35 * Math.sin((i / steps) * dur * 5.5 * 2 * Math.PI) * Math.min(1, i / (steps * 0.3))) / 12)),
        at, Math.max(0.1, dur),
      )
    }
    src.connect(gain)
    if (o.tech === 'pm') gain.connect(new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 1100 })).connect(this.inputs[o.tone ?? this.tone])
    else gain.connect(this.inputs[o.tone ?? this.tone])
    src.start(at)
    src.stop(at + (o.tech === 'pm' ? 0.5 : dur + 0.4))
    const voice = { src, gain }
    this.voices[string] = voice
    src.onended = () => {
      gain.disconnect()
      if (this.voices[string] === voice) this.voices[string] = null
    }
  }

  strum(notes: Pick<Note, 'string' | 'fret'>[], o: { at?: number; stroke?: 'd' | 'u'; spread?: number; dur?: number; tech?: Technique; tone?: Tone; vel?: number } = {}) {
    const ctx = this.start()
    const at = Math.max(o.at ?? 0, ctx.currentTime)
    const list = [...notes].sort((a, b) => (o.stroke === 'u' ? b.string - a.string : a.string - b.string))
    const vel = (o.vel ?? 0.8) / Math.sqrt(Math.max(1, list.length * 0.6))
    list.forEach((n, i) => this.pluck(n.string, n.fret, { ...o, at: at + i * (o.spread ?? 0.011), vel }))
  }

  /** Piano elétrico simples, para teoria: som neutro, sem cara de guitarra. */
  key(midi: number, o: { at?: number; dur?: number; vel?: number; saida?: AudioNode } = {}) {
    const ctx = this.start()
    const at = Math.max(o.at ?? 0, ctx.currentTime)
    const dur = o.dur ?? 0.9
    const f = midiToFreq(midi)
    const out = new GainNode(ctx, { gain: 0 })
    out.gain.setValueAtTime(0, at)
    out.gain.linearRampToValueAtTime((o.vel ?? 0.7) * 0.26, at + 0.006)
    out.gain.exponentialRampToValueAtTime(0.0008, at + dur + 0.5)
    out.connect(o.saida ?? this.master)
    ;[[1, 1], [2, 0.36], [3, 0.12], [4, 0.05]].forEach(([h, g]) => {
      const osc = new OscillatorNode(ctx, { type: 'sine', frequency: f * h })
      const amp = new GainNode(ctx, { gain: g })
      amp.gain.setTargetAtTime(g * 0.25, at, 0.25 / h)
      osc.connect(amp).connect(out)
      osc.start(at)
      osc.stop(at + dur + 0.55)
      if (h === 1) osc.onended = () => out.disconnect()
    })
  }

  /** Toca grupos de notas em sequência, no lugar do trecho anterior, e devolve a duração em segundos. */
  clip(groups: number[][], step = 0.42): number {
    const ctx = this.start()
    this.stopClip()
    const saida = (this.trecho = new GainNode(ctx))
    saida.connect(this.master)
    const t = ctx.currentTime + 0.05
    groups.forEach((g, i) => g.forEach((m) => this.key(m, { saida, at: t + i * step, dur: i === groups.length - 1 ? 1.1 : step, vel: 0.8 / Math.sqrt(g.length) })))
    return groups.length * step + 1
  }

  /** Cala o trecho que estiver tocando, inclusive as notas que ainda não soaram. */
  stopClip() {
    const velho = this.trecho
    if (!this.ctx || !velho) return
    this.trecho = null
    velho.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02)
    setTimeout(() => velho.disconnect(), 200)
  }

  silence() {
    if (!this.ctx) return
    this.stopClip()
    for (const x of this.voices) {
      x?.gain.gain.cancelScheduledValues(this.ctx.currentTime)
      x?.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02)
    }
  }

  /**
   * Os volumes de quem está tocando uma música; sem nada, tudo volta ao normal. A guia sai pelo mesmo caminho das notas
   * das lições e do afinador, que não podem sumir porque alguém calou a guia.
   */
  mistura(v: Volumes = NORMAL) {
    this.volumes = v
    this.aplica()
  }
  private aplica() {
    if (!this.ctx) return
    const { gravacao, guia, bateria, clique } = this.volumes
    const poe = (no: GainNode, v: number) => no.gain.setTargetAtTime(v, this.ctx!.currentTime, 0.02)
    poe(this.guitarOut, guia)
    poe(this.drumOut, this.banda * bateria)
    poe(this.cliqueOut, clique)
    poe(this.gravOut, 0.8 * (this.abafada ? 0.35 : 1) * gravacao)
  }
  setDrumVolume(v: number) {
    this.banda = v
    this.aplica()
  }

  /**
   * Toca um pedaço da gravação. `de` e `dura` são segundos do buffer; `ritmo` é a taxa de leitura.
   * O que cairia antes de agora, ou antes do começo do arquivo, é pulado sem atrasar o resto.
   */
  gravacao(buffer: AudioBuffer, at: number, de: number, dura: number, ritmo = 1) {
    const ctx = this.start()
    const falta = Math.max(0, -de, (ctx.currentTime - at) * ritmo)
    if (falta >= dura || de + falta >= buffer.duration) return
    const src = new AudioBufferSourceNode(ctx, { buffer, playbackRate: ritmo })
    src.connect(this.gravOut)
    src.start(at + falta / ritmo, de + falta, dura - falta)
    this.grav.push(src)
    src.onended = () => {
      src.disconnect()
      this.grav = this.grav.filter((s) => s !== src)
    }
  }
  calaGravacao() {
    for (const s of this.grav) s.stop()
    this.grav = []
  }
  /** No microfone aberto a gravação baixa, para o app não avaliar a banda no lugar da pessoa. */
  abafaGravacao(sim: boolean) {
    this.abafada = sim
    this.aplica()
  }

  click(at: number, accent: boolean) {
    const ctx = this.start()
    const osc = new OscillatorNode(ctx, { type: 'square', frequency: accent ? 1760 : 1175 })
    const g = new GainNode(ctx, { gain: 0 })
    g.gain.setValueAtTime(accent ? 0.22 : 0.13, at)
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.05)
    osc.connect(g).connect(this.cliqueOut)
    osc.start(at)
    osc.stop(at + 0.06)
  }

  private kick(at: number, v = 1) {
    const ctx = this.ctx!
    const osc = new OscillatorNode(ctx, { frequency: 150 })
    const g = new GainNode(ctx, { gain: 0 })
    osc.frequency.setValueAtTime(150, at)
    osc.frequency.exponentialRampToValueAtTime(46, at + 0.09)
    g.gain.setValueAtTime(0.95 * v, at)
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.28)
    osc.connect(g).connect(this.drumOut)
    osc.start(at)
    osc.stop(at + 0.3)
  }
  private hiss(at: number, type: BiquadFilterType, freq: number, vol: number, len: number) {
    const ctx = this.ctx!
    const src = new AudioBufferSourceNode(ctx, { buffer: this.noise })
    const f = new BiquadFilterNode(ctx, { type, frequency: freq, Q: 0.7 })
    const g = new GainNode(ctx, { gain: 0 })
    g.gain.setValueAtTime(vol, at)
    g.gain.exponentialRampToValueAtTime(0.001, at + len)
    src.connect(f).connect(g).connect(this.drumOut)
    src.start(at, Math.random() * 0.5, len + 0.02)
  }
  private snare(at: number, v = 1) {
    this.hiss(at, 'bandpass', 2200, 0.75 * v, 0.17)
    const ctx = this.ctx!
    const osc = new OscillatorNode(ctx, { type: 'triangle', frequency: 190 })
    const g = new GainNode(ctx, { gain: 0 })
    g.gain.setValueAtTime(0.4 * v, at)
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.1)
    osc.connect(g).connect(this.drumOut)
    osc.start(at)
    osc.stop(at + 0.12)
  }
  private hat(at: number, v = 1) {
    this.hiss(at, 'highpass', 7500, 0.2 * v, 0.045)
  }

  /** Bateria em passos de 1/4 de tempo. `step` conta dentro do compasso. */
  drum(style: Drums, step: number, at: number) {
    this.start()
    if (style === 'nenhuma') return
    const beat = step / 4
    if (style === 'rock' || style === 'lento') {
      if (step % 2 === 0) this.hat(at, step % 4 === 0 ? 1 : 0.6)
      if (beat === 0 || beat === 2 || (style === 'rock' && beat === 2.5)) this.kick(at)
      if (beat === 1 || beat === 3) this.snare(at)
    } else if (style === 'punk') {
      if (step % 2 === 0) this.hat(at)
      if (step % 4 === 0) this.kick(at)
      if (step % 4 === 2) this.snare(at, 0.9)
    } else if (style === 'metal') {
      if (step % 4 === 0) this.hat(at, 1.2)
      if (step % 4 !== 1) this.kick(at, step % 4 === 0 ? 1 : 0.7)
      if (beat === 1 || beat === 3) this.snare(at)
    } else if (style === 'seis') {
      if (step % 4 === 0) this.hat(at, beat === 0 || beat === 3 ? 1 : 0.6)
      if (beat === 0) this.kick(at)
      if (beat === 3) this.snare(at)
    } else if (style === 'valsa') {
      if (beat === 0) this.kick(at)
      else if (step % 4 === 0) this.hat(at)
    }
  }

  /** Sinal curto de acerto, conquista ou lição concluída. */
  jingle(kind: 'acerto' | 'vitoria') {
    const ctx = this.start()
    const t = ctx.currentTime + 0.02
    if (kind === 'acerto') {
      this.pluck(4, 12, { at: t, dur: 0.12, tone: 'limpo', vel: 0.35 })
      this.pluck(5, 12, { at: t + 0.07, dur: 0.25, tone: 'limpo', vel: 0.35 })
      return
    }
    const power = (f: number) => [{ string: 0, fret: f }, { string: 1, fret: f + 2 }, { string: 2, fret: f + 2 }]
    this.strum(power(0), { at: t, dur: 0.14, tone: 'metal' })
    this.strum(power(3), { at: t + 0.2, dur: 0.14, tone: 'metal' })
    this.strum(power(5), { at: t + 0.4, dur: 1.4, tone: 'metal' })
    this.kick(t)
    this.kick(t + 0.2)
    this.snare(t + 0.4)
    this.kick(t + 0.4)
  }
}

export const engine = new AudioEngine()

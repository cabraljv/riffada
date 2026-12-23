import type { MonitorSettings, AmpTone, Tone } from '../types/sound'
import type { MicProblem } from './mic'
import { BEFORE_AMP, chain, activePedals, DIRTY, type Chain } from './pedals'

/**
 * Silences the hiss between notes and levels the input, because each multi-effects unit sends its own volume and the
 * distortion depends on it. With `leveling` at 0 the sound goes through untouched. It runs on the audio thread without
 * holding any sound back: it adds no delay.
 */
export const GATE = `registerProcessor('gate', class extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [{ name: 'threshold', defaultValue: 0.004, automationRate: 'k-rate' }, { name: 'leveling', defaultValue: 1, automationRate: 'k-rate' }]
  }
  constructor() {
    super()
    this.level = 0; this.peak = 0.15; this.open = 0; this.gain = 1; this.hold = 0; this.alive = true
    this.port.onmessage = () => { this.alive = false }
  }
  process(inputs, outputs, p) {
    if (!this.alive) return false
    const out = outputs[0][0]
    const ch = inputs[0]
    if (!ch[0]) { out.fill(0); return true }
    if (!p.leveling[0]) {
      for (let i = 0; i < out.length; i++) { out[i] = 0; for (let c = 0; c < ch.length; c++) out[i] += ch[c][i] }
      return true
    }
    const threshold = p.threshold[0]
    const fall = Math.exp(-1 / (0.02 * sampleRate))
    const opening = 1 - Math.exp(-1 / (0.001 * sampleRate))
    const closing = 1 - Math.exp(-1 / (0.06 * sampleRate))
    const slow = Math.exp(-1 / (3 * sampleRate))
    for (let i = 0; i < out.length; i++) {
      let x = 0
      for (let c = 0; c < ch.length; c++) x += ch[c][i]
      const a = Math.abs(x)
      this.level = Math.max(a, this.level * fall)
      if (this.level > threshold) this.hold = 0.08 * sampleRate
      else if (this.level < threshold * 0.6 && this.hold > 0) this.hold--
      const target = this.hold > 0 ? 1 : 0
      this.open += (target - this.open) * (target ? opening : closing)
      if (target) this.peak = Math.max(a, 0.02, this.peak * slow)
      // Rises slowly and drops at once: after a dying note, a hard pick stroke must not come in with the gain still up.
      const g = Math.min(12, 0.6 / Math.max(a, this.peak))
      this.gain = g < this.gain ? g : this.gain + (g - this.gain) * 0.0005
      out[i] = x * this.gain * this.open
    }
    return true
  }
})`

/** With a lot of distortion the hiss grows along: the gate closes earlier. */
const THRESHOLD: Record<Tone, number> = { clean: 0.003, crunch: 0.004, metal: 0.007 }

/** The sound of the player's own guitar, back into their headphones. */
class Monitor {
  private ctx: AudioContext | null = null
  private gate: AudioWorkletNode | null = null
  private source: AudioNode | null = null
  private output: GainNode | null = null
  private channel: { key: string; sound: Chain; mix: GainNode } | null = null
  private songTone: Tone = 'crunch'
  private settings: MonitorSettings = { on: false, tone: 'auto', volume: 0.8 }
  /** Why the guitar is not coming out, to show in the settings. */
  error: MicProblem | null = null
  /** Delay the input claims to have, in seconds. */
  private inputDelay = 0

  /** Which tone applies right now. */
  get tone() {
    return this.settings.tone === 'auto' ? this.songTone : this.settings.tone
  }

  /** Approximate delay from the string to the headphones, in ms. null while no sound is going through. */
  get delay() {
    return this.ctx && this.gate ? Math.round((this.inputDelay + this.ctx.baseLatency + (this.ctx.outputLatency || 0)) * 1000) : null
  }

  configure(a: MonitorSettings) {
    this.settings = a
    this.apply()
  }
  /** The open song asks for this sound. */
  play(tone: Tone) {
    this.songTone = tone
    this.apply()
  }

  /** Called by the audio input when it opens, with the gate module already loaded. */
  connect(ctx: AudioContext, source: AudioNode, latency = 0) {
    this.release()
    this.ctx = ctx
    this.source = source
    this.inputDelay = latency
    this.apply()
  }
  release() {
    this.mute()
    this.output?.disconnect()
    this.ctx = this.source = this.output = null
  }

  /** Takes the sound path apart. The processor only dies when told to. */
  private mute() {
    if (this.gate) this.source?.disconnect(this.gate)
    this.gate?.port.postMessage('end')
    this.gate?.disconnect()
    this.channel?.mix.disconnect()
    this.channel?.sound.stop()
    this.gate = this.channel = null
  }

  private apply() {
    const { ctx, source } = this
    if (!ctx || !source) return
    if (!this.settings.on) return this.mute()
    if (!this.gate) {
      this.gate = new AudioWorkletNode(ctx, 'gate', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1] })
      source.connect(this.gate)
    }
    // Straight to the output: the limiter of the rest of the app looks at the sound before letting it go, and that
    // would delay the guitar.
    this.output ??= new GainNode(ctx, { gain: 0 })
    this.output.connect(ctx.destination)
    this.output.gain.setTargetAtTime(this.settings.volume, ctx.currentTime, 0.02)
    this.swap(ctx, this.gate, this.tone)
  }

  private swap(ctx: AudioContext, gate: AudioWorkletNode, tone: Exclude<AmpTone, 'auto'>) {
    const pedals = this.settings.pedals ?? {}
    const used = activePedals(pedals)
    const key = [tone, ...used].join()
    // The same pedals: only a knob was turned, and rebuilding everything would cut the sound.
    if (this.channel?.key === key) return this.channel.sound.adjust(pedals)
    const previous = this.channel
    const mix = new GainNode(ctx, { gain: 0 })
    mix.connect(this.output!)
    const sound = chain(ctx, tone, pedals, mix)
    gate.connect(sound.input)
    // The pedals before the amp also depend on the volume that arrives.
    const untouched = tone === 'direct' && !used.some((p) => BEFORE_AMP.includes(p))
    gate.parameters.get('leveling')!.value = untouched ? 0 : 1
    const clean = tone === 'direct' ? 'clean' : tone
    gate.parameters.get('threshold')!.value = Math.max(THRESHOLD[clean], used.some((p) => DIRTY.includes(p)) ? 0.006 : 0)
    mix.gain.setTargetAtTime(tone === 'direct' ? 0.7 : 1, ctx.currentTime, 0.01)
    this.channel = { key, sound, mix }
    if (!previous) return
    // Fades out slowly so it does not pop; then the gate stops feeding the old channel.
    previous.mix.gain.setTargetAtTime(0, ctx.currentTime, 0.01)
    setTimeout(() => {
      previous.mix.disconnect()
      previous.sound.stop()
      // If the sound was turned off in the meantime, the gate already let go of everything.
      if (this.gate === gate) gate.disconnect(previous.sound.input)
    }, 120)
  }
}

export const monitor = new Monitor()

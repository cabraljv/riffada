import type { Drums, Note, Technique } from '../music/chart'
import { midiToFreq, TUNING } from '../music/theory'
import type { Tone, Volumes } from '../types/sound'
import { amp } from './amp'

const NORMAL: Volumes = { recording: 1, guide: 1, drums: 1, click: 1 }
type Voice = { src: AudioBufferSourceNode; gain: GainNode }

/** A string plucked with Karplus-Strong. Made once per note and kept. */
export function pluckSamples(midi: number, rate: number, seconds = 3.6): Float32Array<ArrayBuffer> {
  const freq = midiToFreq(midi)
  const n = Math.floor(rate * seconds)
  const out = new Float32Array(n)
  const period = rate / freq
  const len = Math.floor(period - 0.5)
  const frac = period - 0.5 - len
  const line = new Float32Array(len + 1)
  // Noise with a fixed seed: the same note always sounds the same.
  let seed = midi * 7919 + 17
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1
  for (let i = 0; i <= len; i++) line[i] = rnd()
  // Softens the attack on the low ones and mimics picking near the bridge.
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
  private recordingOut!: GainNode
  private recordingSources: AudioBufferSourceNode[] = []
  private clickOut!: GainNode
  /** How loud the app's band and the recording play before the volume the person chose. */
  private bandLevel = 0.75
  private ducked = false
  private volumes = NORMAL
  private inputs!: Record<Tone, GainNode>
  private noise!: AudioBuffer
  private buffers = new Map<number, AudioBuffer>()
  private voices: (Voice | null)[] = [null, null, null, null, null, null]
  private clipOut: GainNode | null = null
  /**
   * Asks the browser for the lowest delay it can give, for those who hear their own guitar through here. Only takes
   * effect before the first sound.
   */
  live = false
  tone: Tone = 'crunch'

  /** Has to be called inside a tap or a click (a browser rule). */
  start(): AudioContext {
    if (!this.ctx) this.build()
    if (this.ctx!.state !== 'running') void this.ctx!.resume()
    return this.ctx!
  }

  get now() {
    return this.ctx?.currentTime ?? 0
  }

  /** Time between scheduling a sound and it coming out of the speaker, in seconds. */
  get latency() {
    return Math.min(0.35, this.ctx?.outputLatency || this.ctx?.baseLatency || 0)
  }

  private build() {
    const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession
    if (session) session.type = 'playback'
    const ctx = (this.ctx = new AudioContext({ latencyHint: this.live ? 0 : 'interactive' }))
    const limiter = new DynamicsCompressorNode(ctx, { threshold: -10, ratio: 8, attack: 0.003, release: 0.15 })
    this.master = new GainNode(ctx, { gain: 0.8 })
    this.master.connect(limiter).connect(ctx.destination)
    this.guitarOut = new GainNode(ctx, { gain: 1 })
    this.drumOut = new GainNode(ctx)
    this.clickOut = new GainNode(ctx)
    this.recordingOut = new GainNode(ctx)
    this.guitarOut.connect(this.master)
    this.drumOut.connect(this.master)
    this.clickOut.connect(this.master)
    this.recordingOut.connect(this.master)
    this.applyVolumes()

    // A bit of room.
    const ir = ctx.createBuffer(2, ctx.sampleRate * 1.1, ctx.sampleRate)
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch)
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.5
    }
    const room = new ConvolverNode(ctx, { buffer: ir })
    const send = new GainNode(ctx, { gain: 0.1 })
    this.guitarOut.connect(send).connect(room).connect(this.master)

    this.inputs = { clean: amp(ctx, 'clean', this.guitarOut), crunch: amp(ctx, 'crunch', this.guitarOut), metal: amp(ctx, 'metal', this.guitarOut) }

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
    const on = o.tech === 'h' || o.tech === 'p' || o.tech === 's'
    const vel = (o.vel ?? 0.8) * (on ? 0.6 : 1)
    const gain = new GainNode(ctx, { gain: 0 })
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(vel, at + (on ? 0.008 : 0.002))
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

  /** A simple electric piano, for theory: a neutral sound that does not feel like a guitar. */
  key(midi: number, o: { at?: number; dur?: number; vel?: number; output?: AudioNode } = {}) {
    const ctx = this.start()
    const at = Math.max(o.at ?? 0, ctx.currentTime)
    const dur = o.dur ?? 0.9
    const f = midiToFreq(midi)
    const out = new GainNode(ctx, { gain: 0 })
    out.gain.setValueAtTime(0, at)
    out.gain.linearRampToValueAtTime((o.vel ?? 0.7) * 0.26, at + 0.006)
    out.gain.exponentialRampToValueAtTime(0.0008, at + dur + 0.5)
    out.connect(o.output ?? this.master)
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

  /** Plays groups of notes in sequence, in place of the previous clip, and returns the length in seconds. */
  clip(groups: number[][], step = 0.42): number {
    const ctx = this.start()
    this.stopClip()
    const output = (this.clipOut = new GainNode(ctx))
    output.connect(this.master)
    const t = ctx.currentTime + 0.05
    groups.forEach((g, i) => g.forEach((m) => this.key(m, { output, at: t + i * step, dur: i === groups.length - 1 ? 1.1 : step, vel: 0.8 / Math.sqrt(g.length) })))
    return groups.length * step + 1
  }

  /** Silences the clip that is playing, including the notes that have not sounded yet. */
  stopClip() {
    const previous = this.clipOut
    if (!this.ctx || !previous) return
    this.clipOut = null
    previous.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02)
    setTimeout(() => previous.disconnect(), 200)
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
   * The volumes of whoever is playing a song; with nothing, everything goes back to normal. The guide comes out through
   * the same path as the notes of the lessons and the tuner, which cannot disappear because someone silenced the guide.
   */
  mix(v: Volumes = NORMAL) {
    this.volumes = v
    this.applyVolumes()
  }
  private applyVolumes() {
    if (!this.ctx) return
    const { recording, guide, drums, click } = this.volumes
    const put = (node: GainNode, v: number) => node.gain.setTargetAtTime(v, this.ctx!.currentTime, 0.02)
    put(this.guitarOut, guide)
    put(this.drumOut, this.bandLevel * drums)
    put(this.clickOut, click)
    put(this.recordingOut, 0.8 * (this.ducked ? 0.35 : 1) * recording)
  }
  setDrumVolume(v: number) {
    this.bandLevel = v
    this.applyVolumes()
  }

  /**
   * Plays a piece of the recording. `from` and `duration` are seconds of the buffer; `rate` is the reading rate.
   * Whatever would fall before now, or before the start of the file, is skipped without delaying the rest.
   */
  playRecording(buffer: AudioBuffer, at: number, from: number, duration: number, rate = 1) {
    const ctx = this.start()
    const missing = Math.max(0, -from, (ctx.currentTime - at) * rate)
    if (missing >= duration || from + missing >= buffer.duration) return
    const src = new AudioBufferSourceNode(ctx, { buffer, playbackRate: rate })
    src.connect(this.recordingOut)
    src.start(at + missing / rate, from + missing, duration - missing)
    this.recordingSources.push(src)
    src.onended = () => {
      src.disconnect()
      this.recordingSources = this.recordingSources.filter((s) => s !== src)
    }
  }
  silenceRecording() {
    for (const s of this.recordingSources) s.stop()
    this.recordingSources = []
  }
  /** With an open microphone the recording goes down, so the app does not judge the band instead of the person. */
  duckRecording(yes: boolean) {
    this.ducked = yes
    this.applyVolumes()
  }

  click(at: number, accent: boolean) {
    const ctx = this.start()
    const osc = new OscillatorNode(ctx, { type: 'square', frequency: accent ? 1760 : 1175 })
    const g = new GainNode(ctx, { gain: 0 })
    g.gain.setValueAtTime(accent ? 0.22 : 0.13, at)
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.05)
    osc.connect(g).connect(this.clickOut)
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

  /** Drums in steps of 1/4 of a beat. `step` counts within the bar. */
  drum(style: Drums, step: number, at: number) {
    this.start()
    if (style === 'none') return
    const beat = step / 4
    if (style === 'rock' || style === 'slow') {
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
    } else if (style === 'six') {
      if (step % 4 === 0) this.hat(at, beat === 0 || beat === 3 ? 1 : 0.6)
      if (beat === 0) this.kick(at)
      if (beat === 3) this.snare(at)
    } else if (style === 'waltz') {
      if (beat === 0) this.kick(at)
      else if (step % 4 === 0) this.hat(at)
    }
  }

  /** A short signal for a hit, an achievement or a finished lesson. */
  jingle(kind: 'hit' | 'victory') {
    const ctx = this.start()
    const t = ctx.currentTime + 0.02
    if (kind === 'hit') {
      this.pluck(4, 12, { at: t, dur: 0.12, tone: 'clean', vel: 0.35 })
      this.pluck(5, 12, { at: t + 0.07, dur: 0.25, tone: 'clean', vel: 0.35 })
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

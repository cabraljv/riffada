import type { Pedals, Pedal, Tone } from '../types/sound'
import { amp } from './amp'

/**
 * The pedals that need to follow the sound sample by sample. They run on the audio thread and add no delay: the
 * browser's compressor looks at the sound before letting it go, and you can feel that while playing.
 */
export const PEDALS = `
class Pedal extends AudioWorkletProcessor {
  static get parameterDescriptors() { return [{ name: 'amount', defaultValue: 0.5, automationRate: 'k-rate' }] }
  constructor() { super(); this.alive = true; this.level = 0; this.port.onmessage = () => { this.alive = false } }
  process(inputs, outputs, p) {
    if (!this.alive) return false
    const x = inputs[0][0]
    if (x) this.run(x, outputs[0][0], p.amount[0])
    else outputs[0][0].fill(0)
    return true
  }
  follow(a, rise, fall) { this.level = a + (this.level - a) * (a > this.level ? rise : fall); return this.level }
}
const decay = (s) => Math.exp(-1 / (s * sampleRate))

// Holds back the pick attack and lifts the tail of the note.
registerProcessor('compressor', class extends Pedal {
  run(x, y, q) {
    const rise = decay(0.001), fall = decay(0.12), threshold = 0.35 - 0.28 * q, strength = 0.5 + 0.35 * q
    const gain = Math.pow(0.6 / threshold, strength * 0.6)
    for (let i = 0; i < x.length; i++) {
      const n = this.follow(Math.abs(x[i]), rise, fall)
      y[i] = x[i] * gain * (n > threshold ? Math.pow(threshold / n, strength) : 1)
    }
  }
})

// A wah that opens by itself with the strength of the pick.
registerProcessor('wah', class extends Pedal {
  run(x, y, q) {
    const rise = decay(0.006), fall = decay(0.14), r = 0.5 - 0.3 * q
    this.b ??= 0; this.g ??= 0
    for (let i = 0; i < x.length; i++) {
      const n = Math.min(1, this.follow(Math.abs(x[i]), rise, fall) * 2.2)
      const f = 2 * Math.sin(Math.PI * Math.min(0.12, (350 + 1900 * n) / sampleRate))
      this.g += f * this.b
      this.b += f * (x[i] - this.g - r * this.b)
      y[i] = this.b * (0.55 + 0.35 * r) + x[i] * 0.25 * (1 - q)
    }
  }
})

// One octave down: flips the signal on every full cycle of the string. Like old pedals, it only understands one note at a time.
registerProcessor('octave', class extends Pedal {
  run(x, y, q) {
    // Three low-pass filters in a row: on the low string the second harmonic is louder than the note and would count extra cycles.
    const a = 1 - Math.exp(-2 * Math.PI * 70 / sampleRate), b = 1 - Math.exp(-2 * Math.PI * 500 / sampleRate)
    const rise = decay(0.002), fall = decay(0.06)
    this.l ??= [0, 0, 0]; this.h ??= [0, 0]; this.side ??= 1; this.armed ??= false; this.s ??= 0; this.v ??= 0
    for (let i = 0; i < x.length; i++) {
      let g = x[i]
      // First remove anything lower than the guitar: on high notes the filters would leave nothing else.
      for (let k = 0; k < 2; k++) g -= this.h[k] += a * (g - this.h[k])
      for (let k = 0; k < 3; k++) g = this.l[k] += a * (g - this.l[k])
      const n = this.follow(Math.abs(g), rise, fall)
      if (g < -0.3 * n) this.armed = true
      else if (this.armed && g > 0) { this.armed = false; this.side = -this.side }
      // The filters eat the volume of high notes: the size comes from the guitar that went in.
      const e = Math.abs(x[i])
      this.v = e + (this.v - e) * (e > this.v ? rise : fall)
      this.s += b * ((n > 1e-7 ? g / n : 0) * this.side * this.v - this.s)
      y[i] = x[i] * (1 - 0.2 * q) + this.s * q
    }
  }
})`

/**
 * Order of the sound, as on a real pedalboard: the first ones change what reaches the amp; the others, what comes out
 * of it.
 */
export const BEFORE_AMP: Pedal[] = ['compressor', 'wah', 'octave', 'drive', 'fuzz']
export const AFTER_AMP: Pedal[] = ['phaser', 'flanger', 'chorus', 'tremolo', 'echo', 'reverb', 'cathedral']

/** The ones that dirty the sound also raise the hiss. */
export const DIRTY: Pedal[] = ['drive', 'fuzz']

/** A pedal, assembled. `adjust` turns the knob with sound going through. */
type Box = { input: AudioNode; output: AudioNode; adjust: (q: number) => void; stop?: () => void }

const gainNode = (ctx: BaseAudioContext, gain = 0) => new GainNode(ctx, { gain })
const turnKnobs = (ctx: BaseAudioContext, ...changes: [AudioParam, number][]) => changes.forEach(([p, v]) => p.setTargetAtTime(v, ctx.currentTime, 0.02))
/** Clips at 1: the gain before it decides how dirty it gets. `skew` unbalances the two sides of the wave. */
const clipCurve = (strength: number, skew = 0) => Float32Array.from({ length: 2048 }, (_, i) => Math.tanh(((i / 2047) * 2 - 1) * strength + skew) - Math.tanh(skew))

/** The slow back and forth of the modulation pedals. */
function lfo(ctx: BaseAudioContext, frequency: number, ...targets: [GainNode, AudioParam][]) {
  const osc = new OscillatorNode(ctx, { frequency })
  for (const [depth, p] of targets) osc.connect(depth).connect(p)
  osc.start()
  return () => osc.stop()
}

function processor(ctx: BaseAudioContext, name: string): Box {
  const node = new AudioWorkletNode(ctx, name, { channelCount: 1, channelCountMode: 'explicit', outputChannelCount: [1] })
  return { input: node, output: node, adjust: (q) => void (node.parameters.get('amount')!.value = q), stop: () => node.port.postMessage('end') }
}

const rooms = new WeakMap<BaseAudioContext, Map<number, AudioBuffer>>()
/**
 * The sound of a room, made of noise that dies out. Cached: making it again on every change would make the screen
 * stutter.
 */
function roomResponse(ctx: BaseAudioContext, seconds: number) {
  const done = rooms.get(ctx) ?? new Map<number, AudioBuffer>()
  rooms.set(ctx, done)
  let b = done.get(seconds)
  if (!b) {
    b = ctx.createBuffer(2, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate)
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c)
      let low = 0
      for (let i = 0; i < d.length; i++) {
        const t = i / d.length
        // The treble dies before the bass, as in a room.
        low += (0.75 - 0.6 * t) * (Math.random() * 2 - 1 - low)
        d[i] = low * (1 - t) ** 2 * Math.exp(-4.5 * t)
      }
    }
    done.set(seconds, b)
  }
  return b
}

/** The whole dry sound plus the room on top: the pick attack is not delayed. */
function ambience(ctx: BaseAudioContext, seconds: number, volume: number): Box {
  const [input, output, dry, wet] = [gainNode(ctx, 1), gainNode(ctx, 1), gainNode(ctx, 1), gainNode(ctx)]
  input.connect(dry).connect(output)
  input.connect(new BiquadFilterNode(ctx, { type: 'highpass', frequency: 180 })).connect(new ConvolverNode(ctx, { buffer: roomResponse(ctx, seconds) })).connect(wet).connect(output)
  return { input, output, adjust: (q) => turnKnobs(ctx, [dry.gain, 1 - 0.3 * q], [wet.gain, volume * q]) }
}

const BUILD: Record<Pedal, (ctx: BaseAudioContext) => Box> = {
  compressor: (ctx) => processor(ctx, 'compressor'),
  wah: (ctx) => processor(ctx, 'wah'),
  octave: (ctx) => processor(ctx, 'octave'),
  drive: (ctx) => {
    // Only the mids get dirty; the bass goes through clean, and that is why the chord does not turn to mud.
    const [input, output, strength, volume, clean] = [gainNode(ctx, 1), gainNode(ctx, 1), gainNode(ctx), gainNode(ctx), gainNode(ctx, 0.5)]
    input.connect(new BiquadFilterNode(ctx, { type: 'highpass', frequency: 420, Q: 0.5 })).connect(strength)
      .connect(new WaveShaperNode(ctx, { curve: clipCurve(3), oversample: '2x' }))
      .connect(new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 3600, Q: 0.6 })).connect(volume).connect(output)
    input.connect(new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 420, Q: 0.5 })).connect(clean).connect(output)
    return { input, output, adjust: (q) => turnKnobs(ctx, [strength.gain, 0.8 + 7 * q * q], [volume.gain, 0.55 - 0.1 * q]) }
  },
  fuzz: (ctx) => {
    const [input, output] = [gainNode(ctx), gainNode(ctx, 0.42)]
    input.connect(new WaveShaperNode(ctx, { curve: clipCurve(8, 0.4), oversample: '2x' }))
      .connect(new BiquadFilterNode(ctx, { type: 'highpass', frequency: 75 }))
      .connect(new BiquadFilterNode(ctx, { type: 'peaking', frequency: 750, Q: 0.7, gain: -6 }))
      .connect(new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 3400, Q: 0.7 })).connect(output)
    return { input, output, adjust: (q) => turnKnobs(ctx, [input.gain, 0.6 + 9 * q * q]) }
  },
  phaser: (ctx) => {
    const [input, output, wet, feedback] = [gainNode(ctx, 1), gainNode(ctx, 0.75), gainNode(ctx), gainNode(ctx)]
    const filters = [350, 700, 1200, 2100].map((frequency) => new BiquadFilterNode(ctx, { type: 'allpass', frequency, Q: 0.6 }))
    input.connect(output)
    filters.reduce<AudioNode>((from, f) => from.connect(f), input).connect(wet).connect(output)
    // Feeds back through a delay, which the browser requires in every loop.
    filters[3].connect(new DelayNode(ctx, { delayTime: 0.003 })).connect(feedback).connect(filters[0])
    const stop = lfo(ctx, 0.45, ...filters.map((f): [GainNode, AudioParam] => [gainNode(ctx, 1500), f.detune]))
    return { input, output, stop, adjust: (q) => turnKnobs(ctx, [wet.gain, q], [feedback.gain, 0.35 * q]) }
  },
  flanger: (ctx) => {
    const [input, output, wet, feedback, depth] = [gainNode(ctx, 1), gainNode(ctx, 0.75), gainNode(ctx), gainNode(ctx), gainNode(ctx, 0.002)]
    const delay = new DelayNode(ctx, { delayTime: 0.005, maxDelayTime: 0.02 })
    input.connect(output)
    input.connect(delay).connect(wet).connect(output)
    delay.connect(feedback).connect(delay)
    const stop = lfo(ctx, 0.25, [depth, delay.delayTime])
    return { input, output, stop, adjust: (q) => turnKnobs(ctx, [wet.gain, 0.9 * q], [feedback.gain, 0.6 * q]) }
  },
  chorus: (ctx) => {
    // One copy drifting out of tune to each side: on headphones the sound opens up.
    const [input, output, wet, up, down] = [gainNode(ctx, 1), gainNode(ctx, 0.85), gainNode(ctx), gainNode(ctx, 0.0022), gainNode(ctx, -0.0022)]
    const sides = new ChannelMergerNode(ctx, { numberOfInputs: 2 })
    const [left, right] = [0.014, 0.019].map((delayTime) => new DelayNode(ctx, { delayTime, maxDelayTime: 0.05, channelCount: 1, channelCountMode: 'explicit' }))
    input.connect(output)
    input.connect(left).connect(sides, 0, 0)
    input.connect(right).connect(sides, 0, 1)
    sides.connect(wet).connect(output)
    const stop = lfo(ctx, 0.8, [up, left.delayTime], [down, right.delayTime])
    return { input, output, stop, adjust: (q) => turnKnobs(ctx, [wet.gain, 0.9 * q]) }
  },
  tremolo: (ctx) => {
    const [node, depth] = [gainNode(ctx, 1), gainNode(ctx)]
    const stop = lfo(ctx, 5.2, [depth, node.gain])
    return { input: node, output: node, stop, adjust: (q) => turnKnobs(ctx, [node.gain, 1 - 0.45 * q], [depth.gain, 0.45 * q]) }
  },
  echo: (ctx) => {
    const [input, output, wet, feedback] = [gainNode(ctx, 1), gainNode(ctx, 1), gainNode(ctx), gainNode(ctx)]
    const delay = new DelayNode(ctx, { delayTime: 0.38, maxDelayTime: 1 })
    input.connect(output)
    // Each repeat comes back darker and fades behind what is being played.
    input.connect(delay).connect(new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 2600, Q: 0.5 })).connect(wet).connect(output)
    delay.connect(new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 2600, Q: 0.5 })).connect(feedback).connect(delay)
    return { input, output, adjust: (q) => turnKnobs(ctx, [wet.gain, 0.6 * q], [feedback.gain, 0.15 + 0.45 * q]) }
  },
  reverb: (ctx) => ambience(ctx, 1.6, 3),
  cathedral: (ctx) => ambience(ctx, 5, 2),
}

/**
 * Several pedals at full would go past what the sound card can take, and crackle. Up to 0.75 the sound goes through
 * unchanged; from there on it is squashed without reaching 1. It is not the browser's limiter because that one adds
 * delay.
 */
const CEILING = Float32Array.from({ length: 4097 }, (_, i) => {
  const x = (i / 4096) * 8 - 4
  const a = Math.abs(x)
  return a < 0.75 ? x : Math.sign(x) * (0.75 + 0.24 * Math.tanh((a - 0.75) / 0.24))
})
function ceiling(ctx: BaseAudioContext, output: AudioNode) {
  const input = gainNode(ctx, 0.25)
  input.connect(new WaveShaperNode(ctx, { curve: CEILING })).connect(output)
  return input
}

export const activePedals = (pedals: Pedals) => [...BEFORE_AMP, ...AFTER_AMP].filter((p) => pedals[p] !== undefined)

export type Chain = { input: AudioNode; adjust: (pedals: Pedals) => void; stop: () => void }

/** Connects the pedals around the amp, from back to front. The sound comes out into `output`. */
export function chain(ctx: BaseAudioContext, tone: Tone | 'direct', pedals: Pedals, output: AudioNode): Chain {
  const boxes: [Pedal, Box][] = []
  const insert = (list: Pedal[], target: AudioNode) => list.filter((p) => pedals[p] !== undefined).reduceRight<AudioNode>((a, p) => {
    const box = BUILD[p](ctx)
    box.output.connect(a)
    boxes.push([p, box])
    return box.input
  }, target)
  const after = insert(AFTER_AMP, activePedals(pedals).length ? ceiling(ctx, output) : output)
  const input = insert(BEFORE_AMP, tone === 'direct' ? after : amp(ctx, tone, after, true))
  const adjust = (fresh: Pedals) => boxes.forEach(([p, c]) => c.adjust(fresh[p] ?? 0))
  adjust(pedals)
  return { input, adjust, stop: () => boxes.forEach(([, c]) => c.stop?.()) }
}

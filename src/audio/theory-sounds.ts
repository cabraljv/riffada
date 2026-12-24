import type { Drums } from '../music/chart'
import type { Band, Track, Voice } from '../music/snippet'
import type { Tone } from '../types/sound'
import { amp } from './amp'
import { engine, pluckSamples } from './engine'

/** A sound with a set time, in seconds from the start of the script. */
export type Sound = { at: number; play: (at: number, tap: Tap) => void }
/** What the screen lights up at each moment. */
export type Cue = { at: number; notes: number[] }
export type Script = { id: string; sounds: Sound[]; cues: Cue[]; duration: number; loops?: boolean }
export type NowPlaying = { id: string; i: number; notes: number[] }
/** One tap (as in a faucet) per script: closing it silences everything the script has already scheduled. */
type Tap = (voice: Voice) => AudioNode

type Desk = { ctx: AudioContext; masterGain: GainNode; amps: Record<Tone, GainNode>; analyser: AnalyserNode }
let desk: Desk | null = null

/** An output of its own, so it can be silenced at once and so the screen can draw the real wave. */
function open(): Desk {
  const ctx = engine.start()
  if (desk?.ctx === ctx) return desk
  const masterGain = new GainNode(ctx, { gain: 0.8 })
  const analyser = new AnalyserNode(ctx, { fftSize: 8192, smoothingTimeConstant: 0.72 })
  masterGain.connect(analyser).connect(new DynamicsCompressorNode(ctx, { threshold: -10, ratio: 8, attack: 0.003, release: 0.15 })).connect(ctx.destination)
  // Distortion sounds much louder than a clean note: here they alternate all the time, so they come out leveled.
  const leveled = (tone: Tone, gain: number) => {
    const g = new GainNode(ctx, { gain })
    g.connect(masterGain)
    return amp(ctx, tone, g)
  }
  desk = { ctx, masterGain, analyser, amps: { clean: leveled('clean', 1.5), crunch: leveled('crunch', 0.8), metal: leveled('metal', 0.65) } }
  return desk
}
/** What is coming out now, or null if nothing has played yet. */
export const analyser = () => desk?.analyser ?? null

const strings = new Map<number, AudioBuffer>()
function string(midi: number) {
  const { ctx } = open()
  let b = strings.get(midi)
  if (!b) {
    const s = pluckSamples(midi, ctx.sampleRate, 2.8)
    b = ctx.createBuffer(1, s.length, ctx.sampleRate)
    b.copyToChannel(s, 0)
    strings.set(midi, b)
  }
  return b
}

export type Touch = { dur?: number; vel?: number; muted?: boolean; up?: boolean; shared?: boolean }
/** A note or a chord, on the piano or on the guitar. */
export function soundNotes(notes: number[], voice: Voice, at: number, output: AudioNode, { dur = 0.8, vel = 0.8, muted = false, up = false, shared = false }: Touch = {}) {
  const strength = vel / Math.sqrt(Math.max(1, notes.length * (voice === 'piano' ? 1 : 0.7)))
  if (voice === 'piano') return notes.forEach((m) => engine.key(m, { at, dur, vel: strength, output }))
  const { ctx } = open()
  const t = Math.max(at, ctx.currentTime)
  const sorted = [...notes].sort((a, b) => (up ? b - a : a - b))
  sorted.forEach((m, i) => {
    const at = t + (shared ? 0 : i * 0.011)
    const src = new AudioBufferSourceNode(ctx, { buffer: string(m) })
    const g = new GainNode(ctx, { gain: 0 })
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(strength, at + 0.002)
    if (muted) g.gain.setTargetAtTime(0, at + 0.03, 0.06)
    else g.gain.setTargetAtTime(0, at + dur, 0.05)
    src.connect(g)
    if (muted) g.connect(new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 1100 })).connect(output)
    else g.connect(output)
    src.start(at)
    src.stop(at + (muted ? 0.5 : dur + 0.4))
    src.onended = () => g.disconnect()
  })
}

/** A one-off note, played at the moment of the click, without stopping whatever is playing. */
export function playNow(notes: number[], voice: Voice, o?: Touch) {
  const m = open()
  soundNotes(notes, voice, m.ctx.currentTime, voice === 'piano' ? m.masterGain : m.amps[voice], o)
}

/** Plays one script at a time. The sounds come out on the audio clock, and the screen asks it where it is. */
class ScriptPlayer {
  state: NowPlaying | null = null
  private script: Script | null = null
  private t0 = 0
  private timer = 0
  private n = 0
  private close = () => {}
  private tap: Tap = () => open().masterGain
  private listeners = new Set<() => void>()

  subscribe = (f: () => void) => {
    this.listeners.add(f)
    return () => void this.listeners.delete(f)
  }
  private notify(e: NowPlaying | null) {
    this.state = e
    this.listeners.forEach((f) => f())
  }

  play(r: Script, wait = 0.07) {
    this.silence()
    if (!r.sounds.length && !r.cues.length) return this.notify(null)
    const m = open()
    engine.stopClip()
    const taps = new Map<Voice, GainNode>()
    this.tap = (voice) => {
      let g = taps.get(voice)
      if (!g) {
        g = new GainNode(m.ctx)
        g.connect(voice === 'piano' ? m.masterGain : m.amps[voice])
        taps.set(voice, g)
      }
      return g
    }
    this.close = () => taps.forEach((g) => {
      g.gain.setTargetAtTime(0, m.ctx.currentTime, 0.02)
      setTimeout(() => g.disconnect(), 250)
    })
    this.script = { ...r, sounds: [...r.sounds].sort((a, b) => a.at - b.at) }
    this.t0 = m.ctx.currentTime + wait
    this.n = 0
    this.timer = window.setInterval(this.advance, 25)
    this.notify({ id: r.id, i: -1, notes: [] })
    this.advance()
  }

  private advance = () => {
    const r = this.script
    if (!r) return
    const now = engine.now
    // In the background the browser only wakes up once per second.
    const ahead = document.hidden ? 1.3 : 0.12
    const { length } = r.sounds
    while (length && (r.loops || this.n < length)) {
      const s = r.sounds[this.n % length]
      const at = this.t0 + s.at + Math.floor(this.n / length) * r.duration
      if (at > now + ahead) break
      if (at > now - 0.1) s.play(Math.max(at, now), this.tap)
      this.n++
    }
    const p = this.position()
    if (p === null) return
    if (!r.loops && p >= r.duration) return this.stop()
    let i = -1
    while (i + 1 < r.cues.length && r.cues[i + 1].at <= p + 0.005) i++
    if (i !== this.state?.i) this.notify({ id: r.id, i, notes: r.cues[i]?.notes ?? [] })
  }

  /** Seconds already heard (within the lap, if the script loops). Negative before the first sound. */
  position(): number | null {
    const r = this.script
    if (!r) return null
    const p = engine.now - engine.latency - this.t0
    return r.loops && p > 0 ? p % r.duration : p
  }
  get duration() {
    return this.script?.duration ?? 0
  }

  private silence() {
    clearInterval(this.timer)
    this.close()
    this.close = () => {}
    this.script = null
  }
  stop = () => {
    if (!this.script) return
    this.silence()
    this.notify(null)
  }
}
export const player = new ScriptPlayer()

/** Notes in sequence. An empty group is silence, or the previous note ringing longer. */
export function sequence(id: string, f: Track, voice: Voice): Script {
  const step = f.step ?? 0.42
  const ownVoice = f.voice ?? voice
  const { length } = f.clip
  const duration = length * step
  const sounds: Sound[] = f.clip.flatMap((g, i) => {
    if (!g.length) return []
    let end = i + 1
    while (end < length && !f.clip[end].length) end++
    const dur = end === length ? Math.max(1.1, (end - i) * step) : (end - i) * step
    return [{ at: i * step, play: (at, tap) => soundNotes(g, ownVoice, at, tap(ownVoice), { dur, muted: f.muted && g.length === 1 }) }]
  })
  if (f.drums) sounds.push(...drums(f.drums, duration, f.beatLength ?? step))
  return { id, sounds, cues: f.clip.flatMap((g, i) => (g.length ? [{ at: i * step, notes: g }] : [])), duration: f.loops ? duration : duration + 0.9, loops: f.loops }
}

const BAR_STEPS: Partial<Record<Drums, number>> = { six: 24, waltz: 12 }
export const drums = (style: Drums, duration: number, beatLength: number, bar = BAR_STEPS[style] ?? 16): Sound[] =>
  Array.from({ length: Math.round((duration / beatLength) * 4) }, (_, n) => ({ at: (n * beatLength) / 4, play: (at) => engine.drum(style, n % bar, at) }))

let hiss: AudioBuffer | null = null
/** A clap: three snaps almost together, like real people. */
export function clap(at: number) {
  const { ctx, masterGain } = open()
  if (hiss?.sampleRate !== ctx.sampleRate) {
    hiss = ctx.createBuffer(1, ctx.sampleRate / 5, ctx.sampleRate)
    const d = hiss.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  const t = Math.max(at, ctx.currentTime)
  const g = new GainNode(ctx, { gain: 0 })
  for (const [d, v] of [[0, 0.5], [0.011, 0.4], [0.023, 0.7]]) {
    g.gain.setValueAtTime(v, t + d)
    g.gain.exponentialRampToValueAtTime(0.02, t + d + 0.01)
  }
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.14)
  const src = new AudioBufferSourceNode(ctx, { buffer: hiss })
  src.connect(new BiquadFilterNode(ctx, { type: 'bandpass', frequency: 1300, Q: 1.1 })).connect(g).connect(masterGain)
  src.start(t)
  src.stop(t + 0.16)
  src.onended = () => g.disconnect()
}

/** The classic strum, the same one as in the chord lessons. */
const STRUM: [number, boolean][] = [[0, false], [1, false], [1.5, true], [2.5, true], [3, false], [3.5, true]]
const GALLOP: [number, boolean][] = [0, 1, 2, 3].flatMap((b) => [[b, false], [b + 0.5, false], [b + 0.75, true]] as [number, boolean][])
/** Bass, guitar and drums playing a chord progression. The first note of each chord is the bass. */
export function bandScript(id: string, chords: number[][], { style = 'rock', tone = 'crunch', beatLength = 0.46, beats = 4, loops = true }: Band = {}): Script {
  const each = beatLength * beats
  const duration = chords.length * each
  const metal = style === 'metal'
  const sounds = chords.flatMap(([bass, ...upper], i): Sound[] => {
    const t = i * each
    // In metal the distortion only takes root and fifth, as in real life.
    const chord = metal ? [bass, bass + 7, bass + 12] : upper
    return [
      ...Array.from({ length: beats * 2 }, (_, n): Sound => ({ at: t + (n * beatLength) / 2, play: (at, tap) => { soundNotes([bass - 12, bass], 'clean', at, tap('clean'), { dur: beatLength * 0.42, vel: n % 2 ? 0.55 : 0.75, shared: true }) } })),
      ...(metal ? GALLOP : STRUM).filter(([b]) => b < beats).map(([b, up], n): Sound => ({
        at: t + b * beatLength,
        play: (at, tap) => soundNotes(metal && n ? [bass] : chord, tone, at, tap(tone), { dur: beatLength * (metal ? 0.45 : 0.9), vel: b ? 0.6 : 0.8, up, muted: metal && n > 0 }),
      })),
    ]
  })
  sounds.push(...drums(style, duration, beatLength))
  return { id, sounds, cues: chords.map((notes, i) => ({ at: i * each, notes })), duration: loops ? duration : duration + 0.6, loops }
}

/** Reactions of the exercise. The longer the streak of right answers, the higher and fuller the reply. */
const CLIMB = [64, 67, 69, 71, 74, 76, 79, 81]
export const effect = {
  hit(inARow: number) {
    const n = Math.min(inARow, CLIMB.length - 1)
    const { ctx, amps } = open()
    const t = ctx.currentTime + 0.01
    soundNotes([CLIMB[Math.max(0, n - 1)]], 'clean', t, amps.clean, { dur: 0.12, vel: 0.5 })
    soundNotes([CLIMB[n]], 'clean', t + 0.08, amps.clean, { dur: 0.3, vel: 0.5 })
    if (inARow < 3) return
    const r = [40, 43, 45, 47, 50, 52][Math.min(5, inARow - 3)]
    soundNotes([r, r + 7, r + 12], 'crunch', t + 0.08, amps.crunch, { dur: 0.35, vel: 0.65 })
    engine.drum('rock', 0, t + 0.08)
  },
  /** A palm mute on the low string: dry and quiet, no buzzer. */
  error() {
    playNow([41, 40], 'clean', { muted: true, vel: 0.8 })
  },
  /** A piece that fits, a chip put down. */
  fit(n = 0) {
    playNow([CLIMB[n % CLIMB.length] - 12], 'clean', { muted: true, vel: 0.7 })
  },
  /** End of the lesson: one hit per pick earned. The last one rings. */
  end(picks: number) {
    const sounds = [40, 43, 45].slice(0, picks).map((r, i): Sound => ({
      at: i * 0.32,
      play: (at, tap) => {
        const last = i === picks - 1
        soundNotes([r, r + 7, r + 12], 'metal', at, tap('metal'), { dur: last ? 1.5 : 0.2 })
        engine.drum('rock', 0, at)
        if (last) engine.drum('rock', 4, at)
      },
    }))
    player.play({ id: 'end', sounds, cues: [], duration: 3 }, 0.35)
  },
}

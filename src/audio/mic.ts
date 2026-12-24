import type { AudioInput } from '../types/sound'
import { OnsetDetector, rms } from './detect'
import { engine } from './engine'
import { PEDALS } from './pedals'
import { GATE, monitor } from './monitor'

export type MicFrame = { samples: Float32Array; rate: number; level: number; onset: boolean; at: number }
type SessionNavigator = Navigator & { audioSession?: { type: string } }

const setSession = (type: string) => {
  const s = (navigator as SessionNavigator).audioSession
  if (s) s.type = type
}

const HOP = 1024
const KEEP = 8192
/**
 * Runs on the audio thread and delivers consecutive blocks, with the exact time of each one. If the screen stutters,
 * the blocks wait in line: no pick stroke is lost.
 */
const TAP = `registerProcessor('listen', class extends AudioWorkletProcessor {
  constructor() { super(); this.b = new Float32Array(${HOP}); this.n = 0 }
  process(inputs) {
    const ch = inputs[0]
    const len = ch[0] ? ch[0].length : 128
    for (let i = 0; i < len; i++) {
      let v = 0
      for (let c = 0; c < ch.length; c++) v += ch[c][i]
      this.b[this.n++] = v
      if (this.n === ${HOP}) {
        this.port.postMessage({ b: this.b, at: currentTime + (i + 1) / sampleRate }, [this.b.buffer])
        this.b = new Float32Array(${HOP}); this.n = 0
      }
    }
    return true
  }
})`
let tapReady: Promise<void> | null = null
const loadTap = (ctx: AudioContext) =>
  (tapReady ??= ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([TAP, '\n', GATE, '\n', PEDALS], { type: 'text/javascript' }))).catch((e: unknown) => {
    // It failed once: the next attempt loads it again.
    tapReady = null
    throw e
  }))

/** Shared audio input: opens with the first listener and closes shortly after the last one leaves. */
class Mic {
  private stream: MediaStream | null = null
  private node: AudioWorkletNode | null = null
  private source: MediaStreamAudioSourceNode | null = null
  private closing = 0
  /** Who is listening and, if they care, how to tell them that the device went away in the middle. */
  private listeners = new Map<(f: MicFrame) => void, (() => void) | undefined>()
  private opening: Promise<void> | null = null
  private wanted: AudioInput | null = null
  /** The device the browser opened, with the name it claims to have. */
  onOpened: (a: AudioInput) => void = () => {}

  get isOpen() {
    return !!this.stream
  }

  /** Switches the device. null uses the system default. */
  async select(input: AudioInput | null) {
    const same = (input?.id ?? '') === (this.wanted?.id ?? '')
    this.wanted = input
    // If the old device is still opening, wait so it can be switched.
    await this.opening?.catch(() => {})
    if (same || !this.stream) return
    // Giving a name to the device that is already open does not need to interrupt the sound.
    if (input && this.stream.getAudioTracks()[0]?.getSettings?.().deviceId === input.id) return
    this.close()
    if (this.listeners.size) await this.ensure()
  }

  /** Components use useListen, which already takes care of closing and of errors. */
  async listen(fn: (f: MicFrame) => void, onLost?: () => void): Promise<() => void> {
    clearTimeout(this.closing)
    this.listeners.set(fn, onLost)
    try {
      await this.ensure()
    } catch (e) {
      this.listeners.delete(fn)
      throw e
    }
    return () => {
      this.listeners.delete(fn)
      clearTimeout(this.closing)
      // A short slack avoids closing and reopening the device between one step of the lesson and the next.
      if (!this.listeners.size) this.closing = window.setTimeout(() => !this.listeners.size && this.close(), 1500)
    }
  }

  private async ensure() {
    if (this.stream) return
    this.opening ??= this.open()
      .catch((e: unknown) => {
        // Half open is no use: let go of the device so the next attempt starts from scratch.
        this.close()
        throw e
      })
      .finally(() => (this.opening = null))
    await this.opening
  }

  private async open() {
    if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('no microphone', 'NotSupportedError')
    setSession('play-and-record')
    // The browser's voice filters destroy the sound of the guitar.
    const raw = { echoCancellation: false, noiseSuppression: false, autoGainControl: false, ...(engine.live ? { latency: { ideal: 0 } } : {}) }
    const want = await this.resolve()
    const open = (id: string | null) => navigator.mediaDevices.getUserMedia({ audio: { ...raw, ...(id ? { deviceId: { exact: id } } : {}) } })
    this.stream = await open(want)
    if (!want) {
      // On the first permission the names only show up now: if the guitar is on another input, switch to it.
      const g = guitarIn(await inputs())
      if (g && g.id !== this.stream.getAudioTracks()[0]?.getSettings?.().deviceId) {
        this.stream.getTracks().forEach((t) => t.stop())
        this.stream = await open(g.id)
      }
    }
    this.stream.getAudioTracks()[0]?.addEventListener('ended', () => {
      this.close()
      // A copy: whoever is told may stop listening, or start again, right then.
      Array.from(this.listeners.values()).forEach((notify) => notify?.())
    })
    const ctx = engine.start()
    await loadTap(ctx)
    this.source = ctx.createMediaStreamSource(this.stream)
    this.node = new AudioWorkletNode(ctx, 'listen', { numberOfOutputs: 0 })
    this.source.connect(this.node)
    monitor.connect(ctx, this.source, (this.stream.getAudioTracks()[0]?.getSettings?.() as { latency?: number } | undefined)?.latency)
    const track = this.stream.getAudioTracks()[0]
    // Browsers put the name of the default device behind a word in the language of the system.
    if (track?.label) this.onOpened({ id: track.getSettings?.().deviceId ?? '', name: track.label.replace(/^(Default|Padrão) - /, '') })
    const buf = new Float32Array(KEEP)
    const ear = new OnsetDetector()
    this.node.port.onmessage = (e: MessageEvent<{ b: Float32Array; at: number }>) => {
      const { b, at } = e.data
      buf.copyWithin(0, HOP)
      buf.set(b, KEEP - HOP)
      const frame = { samples: buf, rate: ctx.sampleRate, level: rms(b), onset: ear.feed(b, at), at }
      for (const l of this.listeners.keys()) l(frame)
    }
  }

  /** The id can change between visits; the name of the device does not. */
  private async resolve(): Promise<string | null> {
    // With no choice from the person, the guitar on the cable comes before the system's default microphone.
    if (!this.wanted?.id) return guitarIn(await inputs())?.id ?? null
    let all = await inputs()
    if (!all.some((d) => d.name)) {
      // Without permission the browser hides names and ids, and the stored id may belong to another address: open the
      // default just to unlock access, and look for the device by name.
      const s = await navigator.mediaDevices.getUserMedia({ audio: true })
      s.getTracks().forEach((t) => t.stop())
      all = await inputs()
    }
    const hit = all.find((d) => d.id === this.wanted!.id) ?? all.find((d) => d.name && d.name === this.wanted!.name)
    if (!hit && all.some((d) => d.name)) throw new DOMException(this.wanted.name, 'NotFoundError')
    return hit?.id ?? this.wanted.id
  }

  private close() {
    if (this.node) this.node.port.onmessage = null
    monitor.release()
    this.source?.disconnect()
    this.stream?.getTracks().forEach((t) => t.stop())
    this.stream = this.source = this.node = null
    setSession('playback')
  }
}

export const mic = new Mic()

/** Audio inputs of the device. The names only show up after the person allows access. */
export async function inputs(): Promise<AudioInput[]> {
  const all = (await navigator.mediaDevices?.enumerateDevices?.()) ?? []
  return all.filter((d) => d.kind === 'audioinput' && d.deviceId !== 'default' && d.deviceId !== 'communications').map((d) => ({ id: d.deviceId, name: d.label }))
}

// Device names come in the language of the system, so both English and Portuguese words are read here.
const VOICE_INPUT = /micro|mic\b|webcam|camera|c[âa]mera|headset|headphone|airpods|broadcast|array/i
/** Picked from the list, everything that does not look like a microphone is a cable. */
export const looksLikeCable = (name: string) => !VOICE_INPUT.test(name)
/**
 * With no choice at all, only what presents itself as a line or an interface counts: a mistake here would make the app
 * listen to itself.
 */
export const surelyCable = (name: string) => looksLikeCable(name) && /usb.?audio|\blinha\b|\bline\b|guitar|interface/i.test(name)

/** The Cube Baby does not give its name on Windows: it shows up as "Linha (USB-Audio) (301a:5555)". */
const CUBE = /cube.?baby|301a:5555/i
export const guitarIn = (list: AudioInput[]) => list.find((d) => CUBE.test(d.name)) ?? list.find((d) => surelyCable(d.name))
/** Only what the person recognizes in the name of the device. */
export const shortName = (name: string) => (CUBE.test(name) ? 'Cube Baby' : name.replace(/(\s*\([^)]*\))+\s*$/, '') || name)

/** Why the input is not being heard. The words for each one are in the language files. */
export type MicProblem = { t: 'disconnected' | 'blocked' | 'noInput' | 'insecure' | 'failed' } | { t: 'unplugged'; name: string }

export function micProblem(e: unknown): MicProblem {
  const name = e instanceof DOMException ? e.name : ''
  if (name === 'NotAllowedError') return { t: 'blocked' }
  if (name === 'NotFoundError' || name === 'OverconstrainedError') {
    // `resolve` puts the name of the device in the message; the browser puts a sentence of its own.
    const device = e instanceof DOMException && e.message && e.message.length < 60 && !/found|device/i.test(e.message) ? e.message : ''
    return device ? { t: 'unplugged', name: shortName(device) } : { t: 'noInput' }
  }
  return { t: name === 'NotSupportedError' ? 'insecure' : 'failed' }
}

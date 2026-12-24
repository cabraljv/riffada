import { engine } from './engine'
import type { StretchRequest } from './stretch-worker'

type Prepared = { key: string; buffer: AudioBuffer; /** Seconds of the buffer for each second of the recording. */ factor: number; rate: number }

function stretchInBackground(b: AudioBuffer, factor: number): Promise<AudioBuffer> {
  const w = new Worker(new URL('./stretch-worker.ts', import.meta.url), { type: 'module' })
  const channels = Array.from({ length: b.numberOfChannels }, (_, c) => b.getChannelData(c).slice())
  return new Promise<AudioBuffer>((resolve, reject) => {
    w.onmessage = (e: MessageEvent<Float32Array<ArrayBuffer>[]>) => {
      const out = new AudioBuffer({ length: e.data[0].length, numberOfChannels: e.data.length, sampleRate: b.sampleRate })
      e.data.forEach((c, i) => out.copyToChannel(c, i))
      resolve(out)
    }
    w.onerror = () => reject(new Error('stretching failed'))
    w.postMessage({ channels, factor, rate: b.sampleRate } satisfies StretchRequest, channels.map((c) => c.buffer))
  }).finally(() => w.terminate())
}

/** Reads the audio without needing the app's context, which is only born when the person taps something. */
export const decode = (data: ArrayBuffer) => new OfflineAudioContext(2, 1, 48000).decodeAudioData(data)

/**
 * The recording of a song, ready to play at any speed and in the key of the person's guitar. Changing the key is
 * stretching more and reading faster; changing the speed is just stretching.
 */
export class Recording {
  private ready: Prepared | null = null
  private wanted = ''
  private rate: number
  /** `semis` is how far the recording is from sounding together with the guitar. The audio may still be on its way. */
  constructor(private audio: Promise<AudioBuffer>, semis: number) {
    // An octave apart is the same note: take the shortest way.
    const missing = semis - 12 * Math.round(semis / 12)
    // Nobody hears less than 3 cents, and the original sound is always better.
    this.rate = Math.abs(missing) < 0.03 ? 1 : 2 ** (missing / 12)
  }

  /** Gets the speed ready. Returns false if another one was requested along the way. */
  async prepare(speed: number): Promise<boolean> {
    const { rate } = this
    const factor = rate / speed
    const key = String(speed)
    this.wanted = key
    if (this.ready?.key !== key) {
      const audio = await this.audio
      const buffer = Math.abs(factor - 1) < 1e-3 ? audio : await stretchInBackground(audio, factor)
      if (this.wanted !== key) return false
      this.ready = { key, buffer, factor, rate }
    }
    return true
  }
  play = (at: number, sec: number, duration: number) => {
    const p = this.ready
    if (p) engine.playRecording(p.buffer, at, sec * p.factor, duration * p.factor, p.rate)
  }
  silence = () => engine.silenceRecording()
  muted = (yes: boolean) => engine.duckRecording(yes)
}

import { engine } from './engine'
import type { StretchRequest } from './stretch-worker'

type Prepared = { key: string; buffer: AudioBuffer; /** Segundos do buffer para cada segundo da gravação. */ factor: number; rate: number }

function stretchInBackground(b: AudioBuffer, factor: number): Promise<AudioBuffer> {
  const w = new Worker(new URL('./stretch-worker.ts', import.meta.url), { type: 'module' })
  const channels = Array.from({ length: b.numberOfChannels }, (_, c) => b.getChannelData(c).slice())
  return new Promise<AudioBuffer>((yes, no) => {
    w.onmessage = (e: MessageEvent<Float32Array<ArrayBuffer>[]>) => {
      const out = new AudioBuffer({ length: e.data[0].length, numberOfChannels: e.data.length, sampleRate: b.sampleRate })
      e.data.forEach((c, i) => out.copyToChannel(c, i))
      yes(out)
    }
    w.onerror = () => no(new Error('esticar falhou'))
    w.postMessage({ channels, factor, rate: b.sampleRate } satisfies StretchRequest, channels.map((c) => c.buffer))
  }).finally(() => w.terminate())
}

/** Lê o áudio sem precisar do contexto do app, que só nasce num toque da pessoa. */
export const decode = (data: ArrayBuffer) => new OfflineAudioContext(2, 1, 48000).decodeAudioData(data)

/**
 * A gravação de uma música, pronta para tocar em qualquer velocidade e no tom da guitarra da pessoa.
 * Mudar o tom é esticar mais e ler mais depressa; mudar a velocidade é só esticar.
 */
export class Recording {
  private ready: Prepared | null = null
  private wanted = ''
  private rate: number
  /** `semis` é quanto falta para a gravação soar junto com a guitarra. O áudio pode ainda estar chegando. */
  constructor(private audio: Promise<AudioBuffer>, semis: number) {
    // Uma oitava de diferença é a mesma nota: vai pelo caminho mais curto.
    const missing = semis - 12 * Math.round(semis / 12)
    // Menos de 3 centésimos ninguém ouve, e o som original é sempre melhor.
    this.rate = Math.abs(missing) < 0.03 ? 1 : 2 ** (missing / 12)
  }

  /** Deixa a velocidade pronta. Devolve falso se outra foi pedida no caminho. */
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

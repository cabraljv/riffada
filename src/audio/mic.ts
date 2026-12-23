import { rms } from './detect'
import { engine } from './engine'

export type MicFrame = { samples: Float32Array; rate: number; level: number; onset: boolean; at: number }

/** Microfone compartilhado: liga no primeiro ouvinte e desliga quando o último sai. */
class Mic {
  private stream: MediaStream | null = null
  private node: AnalyserNode | null = null
  private source: MediaStreamAudioSourceNode | null = null
  private raf = 0
  private listeners = new Set<(f: MicFrame) => void>()
  private slow = 0
  private lastOnset = 0
  private opening: Promise<void> | null = null

  async listen(fn: (f: MicFrame) => void): Promise<() => void> {
    this.listeners.add(fn)
    try {
      if (!this.stream) await (this.opening ??= this.open())
    } catch (e) {
      this.listeners.delete(fn)
      this.opening = null
      throw e
    }
    this.opening = null
    if (!this.listeners.size) this.close()
    return () => {
      this.listeners.delete(fn)
      if (!this.listeners.size) this.close()
    }
  }

  private async open() {
    if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('sem microfone', 'NotSupportedError')
    const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession
    if (session) session.type = 'play-and-record'
    // Os filtros de voz do navegador destroem o som da guitarra.
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    })
    const ctx = engine.start()
    this.source = ctx.createMediaStreamSource(this.stream)
    this.node = new AnalyserNode(ctx, { fftSize: 8192, smoothingTimeConstant: 0 })
    this.source.connect(this.node)
    const buf = new Float32Array(8192)
    const loop = () => {
      this.raf = requestAnimationFrame(loop)
      this.node!.getFloatTimeDomainData(buf)
      const level = rms(buf.subarray(buf.length - 1024))
      const now = ctx.currentTime
      const onset = level > 0.012 && level > this.slow * 1.6 && now - this.lastOnset > 0.11
      if (onset) this.lastOnset = now
      this.slow += (level - this.slow) * (level > this.slow ? 0.5 : 0.12)
      for (const l of this.listeners) l({ samples: buf, rate: ctx.sampleRate, level, onset, at: now })
    }
    loop()
  }

  private close() {
    cancelAnimationFrame(this.raf)
    this.source?.disconnect()
    this.stream?.getTracks().forEach((t) => t.stop())
    this.stream = this.source = this.node = null
    const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession
    if (session) session.type = 'playback'
  }
}

export const mic = new Mic()

export function micError(e: unknown): string {
  const name = e instanceof DOMException ? e.name : ''
  if (name === 'NotAllowedError') return 'O navegador bloqueou o microfone. Libere o acesso no cadeado ao lado do endereço e tente de novo.'
  if (name === 'NotFoundError') return 'Nenhum microfone encontrado. Conecte um e tente de novo.'
  if (name === 'NotSupportedError') return 'O microfone só funciona em endereço seguro (https ou localhost).'
  return 'O microfone não abriu. Feche outros programas que estejam usando ele e tente de novo.'
}

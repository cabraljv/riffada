import { OnsetDetector, rms } from './detect'
import { engine } from './engine'
import { PORTA, retorno } from './retorno'

export type MicFrame = { samples: Float32Array; rate: number; level: number; onset: boolean; at: number }
export type AudioInput = { id: string; nome: string }
type SessionNavigator = Navigator & { audioSession?: { type: string } }

const setSession = (type: string) => {
  const s = (navigator as SessionNavigator).audioSession
  if (s) s.type = type
}

const HOP = 1024
const KEEP = 8192
/**
 * Roda na thread de áudio e entrega blocos seguidos, com o horário exato de cada um.
 * Se a tela engasgar, os blocos esperam na fila: nenhuma palhetada se perde.
 */
const TAP = `registerProcessor('escuta', class extends AudioWorkletProcessor {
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
  (tapReady ??= ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([TAP, '\n', PORTA], { type: 'text/javascript' }))).catch((e: unknown) => {
    // Falhou uma vez: a próxima tentativa carrega de novo.
    tapReady = null
    throw e
  }))

/** Entrada de áudio compartilhada: abre no primeiro ouvinte e fecha pouco depois do último sair. */
class Mic {
  private stream: MediaStream | null = null
  private node: AudioWorkletNode | null = null
  private source: MediaStreamAudioSourceNode | null = null
  private closing = 0
  private listeners = new Set<(f: MicFrame) => void>()
  private opening: Promise<void> | null = null
  private wanted: AudioInput | null = null
  /** Avisa quando o aparelho é desconectado no meio do uso. */
  onLost: () => void = () => {}

  get aberto() {
    return !!this.stream
  }

  /** Troca o aparelho. null usa o padrão do sistema. */
  async select(input: AudioInput | null) {
    const same = (input?.id ?? '') === (this.wanted?.id ?? '')
    this.wanted = input
    // Se ainda está abrindo o aparelho antigo, espera para poder trocar.
    await this.opening?.catch(() => {})
    if (same || !this.stream) return
    this.close()
    if (this.listeners.size) await this.ensure()
  }

  async listen(fn: (f: MicFrame) => void): Promise<() => void> {
    clearTimeout(this.closing)
    this.listeners.add(fn)
    try {
      await this.ensure()
    } catch (e) {
      this.listeners.delete(fn)
      throw e
    }
    return () => {
      this.listeners.delete(fn)
      clearTimeout(this.closing)
      // Uma folga curta evita fechar e reabrir o aparelho entre um passo e outro da lição.
      if (!this.listeners.size) this.closing = window.setTimeout(() => !this.listeners.size && this.close(), 1500)
    }
  }

  private async ensure() {
    if (this.stream) return
    this.opening ??= this.open()
      .catch((e: unknown) => {
        // Meio aberto não serve: solta o aparelho para a próxima tentativa começar do zero.
        this.close()
        throw e
      })
      .finally(() => (this.opening = null))
    await this.opening
  }

  private async open() {
    if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('sem microfone', 'NotSupportedError')
    setSession('play-and-record')
    // Os filtros de voz do navegador destroem o som da guitarra.
    const raw = { echoCancellation: false, noiseSuppression: false, autoGainControl: false, ...(engine.aoVivo ? { latency: { ideal: 0 } } : {}) }
    const want = await this.resolve()
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { ...raw, ...(want ? { deviceId: { exact: want } } : {}) } })
    this.stream.getAudioTracks()[0]?.addEventListener('ended', () => {
      this.close()
      this.onLost()
    })
    const ctx = engine.start()
    await loadTap(ctx)
    this.source = ctx.createMediaStreamSource(this.stream)
    this.node = new AudioWorkletNode(ctx, 'escuta', { numberOfOutputs: 0 })
    this.source.connect(this.node)
    retorno.conectar(ctx, this.source, (this.stream.getAudioTracks()[0]?.getSettings?.() as { latency?: number } | undefined)?.latency)
    const buf = new Float32Array(KEEP)
    const ear = new OnsetDetector()
    this.node.port.onmessage = (e: MessageEvent<{ b: Float32Array; at: number }>) => {
      const { b, at } = e.data
      buf.copyWithin(0, HOP)
      buf.set(b, KEEP - HOP)
      const frame = { samples: buf, rate: ctx.sampleRate, level: rms(b), onset: ear.feed(b, at), at }
      for (const l of this.listeners) l(frame)
    }
  }

  /** O id pode mudar entre visitas; o nome do aparelho, não. */
  private async resolve(): Promise<string | null> {
    if (!this.wanted?.id) return null
    let all = await inputs()
    if (!all.some((d) => d.nome)) {
      // Sem permissão o navegador esconde nomes e ids, e o id guardado pode ser de outro endereço: abre o padrão só
      // para liberar o acesso e procura o aparelho pelo nome.
      const s = await navigator.mediaDevices.getUserMedia({ audio: true })
      s.getTracks().forEach((t) => t.stop())
      all = await inputs()
    }
    const hit = all.find((d) => d.id === this.wanted!.id) ?? all.find((d) => d.nome && d.nome === this.wanted!.nome)
    if (!hit && all.some((d) => d.nome)) throw new DOMException(this.wanted.nome, 'NotFoundError')
    return hit?.id ?? this.wanted.id
  }

  private close() {
    if (this.node) this.node.port.onmessage = null
    retorno.soltar()
    this.source?.disconnect()
    this.stream?.getTracks().forEach((t) => t.stop())
    this.stream = this.source = this.node = null
    setSession('playback')
  }
}

export const mic = new Mic()

/** Entradas de áudio do aparelho. Os nomes só aparecem depois que a pessoa libera o acesso. */
export async function inputs(): Promise<AudioInput[]> {
  const all = (await navigator.mediaDevices?.enumerateDevices?.()) ?? []
  return all.filter((d) => d.kind === 'audioinput' && d.deviceId !== 'default' && d.deviceId !== 'communications').map((d) => ({ id: d.deviceId, nome: d.label }))
}

export function micError(e: unknown): string {
  const name = e instanceof DOMException ? e.name : ''
  if (name === 'NotAllowedError') return 'O navegador bloqueou a entrada de áudio. Libere o acesso no cadeado ao lado do endereço e tente de novo.'
  if (name === 'NotFoundError' || name === 'OverconstrainedError') {
    const nome = e instanceof DOMException && e.message && e.message.length < 60 && !/found|device/i.test(e.message) ? e.message : 'nenhuma entrada de áudio'
    return nome === 'nenhuma entrada de áudio' ? 'Não achei nenhuma entrada de áudio. Conecte o microfone ou a pedaleira e tente de novo.' : `${nome} não está conectado. Ligue o cabo ou escolha outra entrada.`
  }
  if (name === 'NotSupportedError') return 'A entrada de áudio só funciona em endereço seguro (https ou localhost).'
  return 'A entrada de áudio não abriu. Feche outros programas que estejam usando ela e tente de novo.'
}

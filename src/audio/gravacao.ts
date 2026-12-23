import { engine } from './engine'
import type { PedidoEstica } from './estica-trabalho'

type Pronta = { chave: string; buffer: AudioBuffer; /** Segundos do buffer para cada segundo da gravação. */ fator: number; ritmo: number }

function esticaNoFundo(b: AudioBuffer, fator: number): Promise<AudioBuffer> {
  const w = new Worker(new URL('./estica-trabalho.ts', import.meta.url), { type: 'module' })
  const canais = Array.from({ length: b.numberOfChannels }, (_, c) => b.getChannelData(c).slice())
  return new Promise<AudioBuffer>((sim, nao) => {
    w.onmessage = (e: MessageEvent<Float32Array<ArrayBuffer>[]>) => {
      const out = new AudioBuffer({ length: e.data[0].length, numberOfChannels: e.data.length, sampleRate: b.sampleRate })
      e.data.forEach((c, i) => out.copyToChannel(c, i))
      sim(out)
    }
    w.onerror = () => nao(new Error('esticar falhou'))
    w.postMessage({ canais, fator, taxa: b.sampleRate } satisfies PedidoEstica, canais.map((c) => c.buffer))
  }).finally(() => w.terminate())
}

/** Lê o áudio sem precisar do contexto do app, que só nasce num toque da pessoa. */
export const decodifica = (dados: ArrayBuffer) => new OfflineAudioContext(2, 1, 48000).decodeAudioData(dados)

/**
 * A gravação de uma música, pronta para tocar em qualquer velocidade e no tom da guitarra da pessoa.
 * Mudar o tom é esticar mais e ler mais depressa; mudar a velocidade é só esticar.
 */
export class Gravacao {
  private pronta: Pronta | null = null
  private pedida = ''
  private ritmo: number
  /** `semis` é quanto falta para a gravação soar junto com a guitarra. O áudio pode ainda estar chegando. */
  constructor(private audio: Promise<AudioBuffer>, semis: number) {
    // Uma oitava de diferença é a mesma nota: vai pelo caminho mais curto.
    const falta = semis - 12 * Math.round(semis / 12)
    // Menos de 3 centésimos ninguém ouve, e o som original é sempre melhor.
    this.ritmo = Math.abs(falta) < 0.03 ? 1 : 2 ** (falta / 12)
  }

  /** Deixa a velocidade pronta. Devolve falso se outra foi pedida no caminho. */
  async prepara(speed: number): Promise<boolean> {
    const { ritmo } = this
    const fator = ritmo / speed
    const chave = String(speed)
    this.pedida = chave
    if (this.pronta?.chave !== chave) {
      const audio = await this.audio
      const buffer = Math.abs(fator - 1) < 1e-3 ? audio : await esticaNoFundo(audio, fator)
      if (this.pedida !== chave) return false
      this.pronta = { chave, buffer, fator, ritmo }
    }
    return true
  }
  toca = (at: number, seg: number, dura: number) => {
    const p = this.pronta
    if (p) engine.gravacao(p.buffer, at, seg * p.fator, dura * p.fator, p.ritmo)
  }
  cala = () => engine.calaGravacao()
  abafa = (sim: boolean) => engine.abafaGravacao(sim)
}

import { vi } from 'vitest'

type Bloco = { b: Float32Array; at: number }
const no = () => ({ connect() {}, disconnect() {} })
const estado = { ligado: true, faixas: [] as (() => void)[], nos: [] as { port: { onmessage?: ((e: { data: Bloco }) => void) | null } }[] }

/** O bastante de um AudioContext para a entrada abrir. Use dentro do vi.mock de src/audio/engine. */
export const contexto = { sampleRate: 48_000, state: 'running', audioWorklet: { addModule: async () => {} }, createMediaStreamSource: no, addEventListener() {}, removeEventListener() {} }

/**
 * Uma placa de som de mentira, para testar a entrada de verdade (src/audio/mic.ts) sem navegador.
 * `solta` é o cabo saindo no meio do uso.
 */
export const aparelho = {
  liga() {
    // A entrada fica aberta um pouco depois do último ouvinte: as faixas de antes continuam valendo.
    estado.ligado = true
    vi.stubGlobal('AudioWorkletNode', class { port = {}; constructor() { estado.nos.push(this) } })
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        enumerateDevices: async () => [], addEventListener() {}, removeEventListener() {},
        getUserMedia: async () => {
          if (!estado.ligado) throw new DOMException('', 'NotFoundError')
          const faixa = { addEventListener: (_: string, f: () => void) => void estado.faixas.push(f), stop() {} }
          return { getAudioTracks: () => [faixa], getTracks: () => [faixa] }
        },
      },
    })
  },
  solta() {
    estado.ligado = false
    estado.faixas.splice(0).forEach((f) => f())
  },
  /** Entrega um bloco de som a quem estiver ouvindo. */
  toca: (b: Float32Array, at: number) => estado.nos.at(-1)?.port.onmessage?.({ data: { b, at } }),
}

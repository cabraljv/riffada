import { vi } from 'vitest'

type Block = { b: Float32Array; at: number }
const node = () => ({ connect() {}, disconnect() {} })
const state = { on: true, bands: [] as (() => void)[], nodes: [] as { port: { onmessage?: ((e: { data: Block }) => void) | null } }[] }

/** O bastante de um AudioContext para a entrada abrir. Use dentro do vi.mock de src/audio/engine. */
export const context = { sampleRate: 48_000, state: 'running', audioWorklet: { addModule: async () => {} }, createMediaStreamSource: node, addEventListener() {}, removeEventListener() {} }

/**
 * Uma placa de som de mentira, para testar a entrada de verdade (src/audio/mic.ts) sem navegador.
 * `solta` é o cabo saindo no meio do uso.
 */
export const device = {
  wire() {
    // A entrada fica aberta um pouco depois do último ouvinte: as faixas de antes continuam valendo.
    state.on = true
    vi.stubGlobal('AudioWorkletNode', class { port = {}; constructor() { state.nodes.push(this) } })
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        enumerateDevices: async () => [], addEventListener() {}, removeEventListener() {},
        getUserMedia: async () => {
          if (!state.on) throw new DOMException('', 'NotFoundError')
          const track = { addEventListener: (_: string, f: () => void) => void state.bands.push(f), stop() {} }
          return { getAudioTracks: () => [track], getTracks: () => [track] }
        },
      },
    })
  },
  unplug() {
    state.on = false
    state.bands.splice(0).forEach((f) => f())
  },
  /** Entrega um bloco de som a quem estiver ouvindo. */
  play: (b: Float32Array, at: number) => state.nodes.at(-1)?.port.onmessage?.({ data: { b, at } }),
}

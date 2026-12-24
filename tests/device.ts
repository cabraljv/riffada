import { vi } from 'vitest'

type Block = { b: Float32Array; at: number }
const node = () => ({ connect() {}, disconnect() {} })
const state = { on: true, tracks: [] as (() => void)[], nodes: [] as { port: { onmessage?: ((e: { data: Block }) => void) | null } }[] }

/** Just enough of an AudioContext for the input to open. Use it inside the vi.mock of src/audio/engine. */
export const context = { sampleRate: 48_000, state: 'running', audioWorklet: { addModule: async () => {} }, createMediaStreamSource: node, addEventListener() {}, removeEventListener() {} }

/**
 * A fake sound card, to test the real input (src/audio/mic.ts) without a browser.
 * `unplug` is the cable coming out while in use.
 */
export const device = {
  wire() {
    // The input stays open for a while after the last listener: the tracks from before still hold.
    state.on = true
    vi.stubGlobal('AudioWorkletNode', class { port = {}; constructor() { state.nodes.push(this) } })
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        enumerateDevices: async () => [], addEventListener() {}, removeEventListener() {},
        getUserMedia: async () => {
          if (!state.on) throw new DOMException('', 'NotFoundError')
          const track = { addEventListener: (_: string, f: () => void) => void state.tracks.push(f), stop() {} }
          return { getAudioTracks: () => [track], getTracks: () => [track] }
        },
      },
    })
  },
  unplug() {
    state.on = false
    state.tracks.splice(0).forEach((f) => f())
  },
  /** Delivers a block of sound to whoever is listening. */
  play: (b: Float32Array, at: number) => state.nodes.at(-1)?.port.onmessage?.({ data: { b, at } }),
}

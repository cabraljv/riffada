// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest'

let failure = true
let stopped = 0
const node = () => ({ connect() {}, disconnect() {} })
vi.mock('../src/audio/engine', () => ({
  engine: { start: () => ({ sampleRate: 48_000, audioWorklet: { addModule: async () => { if (failure) throw new Error('worklet') } }, createMediaStreamSource: node }), now: 0 },
}))
vi.stubGlobal('AudioWorkletNode', class { port = {} as { onmessage?: unknown } })
Object.defineProperty(navigator, 'mediaDevices', {
  configurable: true,
  value: { getUserMedia: async () => ({ getAudioTracks: () => [{ addEventListener() {} }], getTracks: () => [{ stop: () => stopped++ }] }), enumerateDevices: async () => [] },
})

it('if the input fails to open, releases the microphone and the next attempt works', async () => {
  const { mic } = await import('../src/audio/mic')
  await expect(mic.listen(() => {})).rejects.toThrow('worklet')
  expect(stopped).toBe(1)
  failure = false
  const close = await mic.listen(() => {})
  expect(typeof close).toBe('function')
  expect(stopped).toBe(1)
  close()
})

// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest'

let falha = true
let parou = 0
const no = () => ({ connect() {}, disconnect() {} })
vi.mock('../src/audio/engine', () => ({
  engine: { start: () => ({ sampleRate: 48_000, audioWorklet: { addModule: async () => { if (falha) throw new Error('worklet') } }, createMediaStreamSource: no }), now: 0 },
}))
vi.stubGlobal('AudioWorkletNode', class { port = {} as { onmessage?: unknown } })
Object.defineProperty(navigator, 'mediaDevices', {
  configurable: true,
  value: { getUserMedia: async () => ({ getAudioTracks: () => [{ addEventListener() {} }], getTracks: () => [{ stop: () => parou++ }] }), enumerateDevices: async () => [] },
})

it('se a entrada falha ao abrir, solta o microfone e a próxima tentativa funciona', async () => {
  const { mic } = await import('../src/audio/mic')
  await expect(mic.listen(() => {})).rejects.toThrow('worklet')
  expect(parou).toBe(1)
  falha = false
  const fecha = await mic.listen(() => {})
  expect(typeof fecha).toBe('function')
  expect(parou).toBe(1)
  fecha()
})

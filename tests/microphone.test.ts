// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest'
import { device } from './device'

vi.mock('../src/audio/engine', async () => {
  const { context } = await import('./device')
  return { engine: { start: () => context, now: 0 } }
})
import { mic } from '../src/audio/mic'

it('everyone who is listening gets the sound and the notice that the cable came out', async () => {
  device.wire()
  const [a, b, noticeA, noticeB, gone] = Array.from({ length: 5 }, () => vi.fn())
  await mic.listen(a, noticeA)
  await mic.listen(b, noticeB)
  await mic.listen(() => {})
  const close = await mic.listen(() => {}, gone)
  close()
  device.play(new Float32Array(1024), 1)
  expect([a, b].map((f) => f.mock.calls.length)).toEqual([1, 1])
  device.unplug()
  expect([noticeA, noticeB].map((f) => f.mock.calls.length)).toEqual([1, 1])
  // Whoever had already stopped listening has no use for the notice.
  expect(gone).not.toHaveBeenCalled()
  expect(mic.isOpen).toBe(false)
})

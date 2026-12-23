// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const sound = vi.hoisted(() => ({ mix: [] as unknown[] }))
vi.mock('../src/audio/engine', async (real) => ({
  ...(await real<object>()),
  engine: new Proxy({}, { get: (_, k) => (k === 'now' || k === 'latency' ? 0 : k === 'mix' ? (v: unknown) => void sound.mix.push(v) : () => {}) }),
}))
vi.mock('../src/ui/Guitar3D', async (real) => ({ ...(await real<object>()), Guitar3D: () => null }))
vi.mock('../src/ui/Icon', () => ({ Icon: () => null }))

import { chordChart } from '../src/music/chart'
import { EMPTY } from '../src/state/progress'
import { getSave, useStore } from '../src/state/store'
import { Player } from '../src/ui/Player'

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
const chart = chordChart('Em|G', 'down4', { bpm: 60 })
const box = document.createElement('div')
document.body.append(box)
let rootMidi: ReturnType<typeof createRoot>
const click = (q: string) => act(async () => box.querySelector<HTMLElement>(q)!.click())
const names = () => [...box.querySelectorAll('.volumes-panel label > span')].map((x) => x.textContent)
const dragTo = (i: number, v: string) => act(async () => {
  const x = box.querySelectorAll<HTMLInputElement>('.volumes-panel input')[i]
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(x, v)
  x.dispatchEvent(new Event('input', { bubbles: true }))
})

beforeEach(() => {
  sound.mix = []
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(new Proxy({}, { get: () => () => ({ addColorStop() {}, width: 10 }), set: () => true }) as never)
  useStore.getState().restore({ ...EMPTY, started: true, judging: 'free' })
  rootMidi = createRoot(box)
})
afterEach(async () => {
  await act(async () => rootMidi.unmount())
  vi.restoreAllMocks()
})

it('cada som tem o seu volume, que muda tocando e volta ao normal quando a música para', async () => {
  await act(async () => rootMidi.render(<Player chart={chart} recording={{ on: true, set() {} }} onDone={() => {}} />))
  await click('[aria-label=Volumes]')
  expect(names()).toEqual(['Gravação', 'Guitarra-guia', 'Bateria', 'Metrônomo não está tocando'])
  await dragTo(1, '0.2')
  expect(getSave().volumes).toEqual({ recording: 1, guide: 0.2, drums: 1, click: 1 })
  // Parada, a guia baixa não pode calar as lições nem o afinador.
  expect(sound.mix.every((v) => v === undefined)).toBe(true)
  await click('.play')
  expect(sound.mix.at(-1)).toMatchObject({ guide: 0.2 })
  await dragTo(0, '1.5')
  expect(sound.mix.at(-1)).toMatchObject({ recording: 1.5, guide: 0.2 })
  await click('.play')
  expect(sound.mix.at(-1)).toBeUndefined()
})
it('sem gravação na música, o volume dela não aparece', async () => {
  await act(async () => rootMidi.render(<Player chart={chart} onDone={() => {}} />))
  await click('[aria-label=Volumes]')
  expect(names()).not.toContain('Gravação')
  await act(async () => void document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })))
  expect(box.querySelector('.volumes-panel')).toBeNull()
})

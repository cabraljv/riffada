// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

vi.mock('../src/audio/engine', async (real) => {
  const { context } = await import('./device')
  return { ...(await real<object>()), engine: new Proxy({}, { get: (_, k) => (k === 'ctx' ? context : k === 'start' ? () => context : k === 'now' || k === 'latency' ? 0 : k === 'aoVivo' ? false : () => {}) }) }
})
vi.mock('../src/audio/theory-sounds', () => ({ effect: { hit() {}, fit() {} } }))
vi.mock('../src/ui/Guitar3D', async (real) => ({ ...(await real<object>()), Guitar3D: () => null }))
vi.mock('../src/ui/Icon', () => ({ Icon: () => null }))
vi.mock('../src/ui/tuner/Headstock', () => ({ Headstock: () => null }))

import { EMPTY } from '../src/state/progress'
import { useStore } from '../src/state/store'
import { ChordStep } from '../src/ui/ChordStep'
import { InputSheet } from '../src/ui/InputPicker'
import { Tuner } from '../src/ui/Tuner'
import { device } from './device'

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
const box = document.createElement('div')
document.body.append(box)
let rootMidi: ReturnType<typeof createRoot>
const open = (screen: React.ReactNode) => act(async () => rootMidi.render(screen))
const button = (name: string) => [...box.querySelectorAll('button')].find((b) => b.textContent?.includes(name))
const click = (name: string) => act(async () => button(name)!.click())
const wait = (what: () => boolean) => act(async () => vi.waitFor(() => { if (!what()) throw new Error(box.textContent ?? '') }))
const has = (t: string) => !!box.textContent?.includes(t)
const nothing = { text: 'Pular', act() {} }

beforeEach(() => {
  device.wire()
  useStore.getState().restore({ ...EMPTY, started: true })
  rootMidi = createRoot(box)
})
afterEach(() => act(async () => rootMidi.unmount()))

it('montar acorde: avisa e volta para onde dá para seguir sem ouvir', async () => {
  await open(<ChordStep chord="Em" tips={[]} onDone={() => {}} />)
  while (button('dedo')) await click('dedo')
  await wait(() => has('Toque só a 6ª corda'))
  await act(async () => device.unplug())
  expect(has('desconectada')).toBe(true)
  expect(button('Conferir tocando')).toBeTruthy()
})
it('montar acorde: ligado de novo, volta a ouvir e o aviso some', async () => {
  await open(<ChordStep chord="Em" tips={[]} onDone={() => {}} />)
  while (button('dedo')) await click('dedo')
  await wait(() => has('Toque só a 6ª corda'))
  await act(async () => device.unplug())
  device.wire()
  await click('Conferir tocando')
  expect(has('Toque só a 6ª corda')).toBe(true)
  expect(has('desconectada')).toBe(false)
})
it('afinador: avisa, e tentar de novo reabre', async () => {
  await open(<Tuner skip={nothing} finish={nothing} />)
  await wait(() => !has('Abrindo a entrada'))
  await act(async () => device.unplug())
  expect(has('desconectada')).toBe(true)
  await click('Tentar de novo')
  await wait(() => has('Não achei nenhuma entrada'))
  device.wire()
  await click('Tentar de novo')
  await wait(() => !has('Abrindo a entrada') && !has('Não estou ouvindo'))
})
it('escolha da entrada: avisa em vez de pedir uma nota', async () => {
  await open(<InputSheet onClose={() => {}} />)
  await wait(() => has('Toque uma nota'))
  await act(async () => device.unplug())
  expect(has('desconectada')).toBe(true)
})

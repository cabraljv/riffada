// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

vi.mock('../src/audio/engine', async (real) => {
  const { context } = await import('./device')
  return { ...(await real<object>()), engine: new Proxy({}, { get: (_, k) => (k === 'ctx' ? context : k === 'start' ? () => context : k === 'now' || k === 'latency' ? 0 : k === 'live' ? false : () => {}) }) }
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
let root: ReturnType<typeof createRoot>
const open = (screen: React.ReactNode) => act(async () => root.render(screen))
const button = (name: string) => [...box.querySelectorAll('button')].find((b) => b.textContent?.includes(name))
const click = (name: string) => act(async () => button(name)!.click())
const wait = (what: () => boolean) => act(async () => vi.waitFor(() => { if (!what()) throw new Error(box.textContent ?? '') }))
const has = (t: string) => !!box.textContent?.includes(t)
const nothing = { text: 'Skip', act() {} }
/** Only the big button: the list of fingers has buttons too, and they also say "finger". */
const nextFinger = () => button('Place the first finger') ?? button('Next finger')
const placeFingers = async () => { while (nextFinger()) await act(async () => nextFinger()!.click()) }

beforeEach(() => {
  device.wire()
  useStore.getState().restore({ ...EMPTY, started: true })
  root = createRoot(box)
})
afterEach(() => act(async () => root.unmount()))

it('building a chord: says so and goes back to where you can go on without listening', async () => {
  await open(<ChordStep chord="Em" tips={[]} onDone={() => {}} />)
  await placeFingers()
  await wait(() => has('Play only the 6th string'))
  await act(async () => device.unplug())
  expect(has('The audio input was disconnected')).toBe(true)
  expect(button('Check by playing')).toBeTruthy()
})
it('building a chord: plugged back in, listens again and the message goes away', async () => {
  await open(<ChordStep chord="Em" tips={[]} onDone={() => {}} />)
  await placeFingers()
  await wait(() => has('Play only the 6th string'))
  await act(async () => device.unplug())
  device.wire()
  await click('Check by playing')
  expect(has('Play only the 6th string')).toBe(true)
  expect(has('The audio input was disconnected')).toBe(false)
})
it('tuner: says so, and trying again reopens it', async () => {
  await open(<Tuner skip={nothing} finish={nothing} />)
  await wait(() => !has('Opening the input'))
  await act(async () => device.unplug())
  expect(has('The audio input was disconnected')).toBe(true)
  await click('Try again')
  await wait(() => has('No audio input found'))
  device.wire()
  await click('Try again')
  await wait(() => !has('Opening the input') && !has('I cannot hear'))
})
it('choosing the input: says so instead of asking for a note', async () => {
  await open(<InputSheet onClose={() => {}} />)
  await wait(() => has('Play a note'))
  await act(async () => device.unplug())
  expect(has('The audio input was disconnected')).toBe(true)
})

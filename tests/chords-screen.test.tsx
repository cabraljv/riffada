// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

vi.mock('../src/audio/engine', async (real) => ({ ...(await real<object>()), engine: new Proxy({}, { get: (_, k) => (k === 'now' || k === 'latency' ? 0 : () => {}) }) }))
vi.mock('../src/ui/Guitar3D', async (real) => ({ ...(await real<object>()), Guitar3D: () => null }))
vi.mock('../src/ui/Icon', () => ({ Icon: () => null }))
vi.mock('../src/ui/HitParty', () => ({ HitParty: () => null, useHitParty: () => ({ party: { n: 0 }, hit: () => 0, brokeStreak: () => {} }) }))
vi.mock('../src/ui/ChordListener', () => ({ ChordListener: ({ onHeard }: { onHeard: (clean: boolean, counted: boolean) => void }) => <><button onClick={() => onHeard(true, true)}>CLEAN</button><button onClick={() => onHeard(false, true)}>FAILED</button></> }))

import { LIBRARY, nextInLibrary } from '../src/music/chords'
import { Chords } from '../src/pages/Chords'
import { useRoute } from '../src/router'
import { EMPTY } from '../src/state/progress'
import { useStore } from '../src/state/store'

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
const box = document.createElement('div')
document.body.append(box)
let root: ReturnType<typeof createRoot>
const TestScreen = () => <Chords name={useRoute()[1]} />
const click = (name: string) => act(async () => [...box.querySelectorAll('button')].find((b) => b.textContent === name)!.click())
const wait = (ms: number) => act(async () => void vi.advanceTimersByTime(ms))
const onScreen = () => box.querySelector('.chord-info h2')!.textContent

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  useStore.getState().restore({ ...EMPTY, started: true, judging: 'mic' })
  location.hash = '#/chords/Em'
  dispatchEvent(new Event('hashchange'))
  root = createRoot(box)
  await act(async () => root.render(<TestScreen />))
})
afterEach(async () => {
  await act(async () => root.unmount())
  vi.useRealTimers()
})
/** happy-dom does not always announce a change of address by itself. */
const arrival = () => act(async () => void dispatchEvent(new Event('hashchange')))

it('a clean chord celebrates and gives way to the next in the list', async () => {
  await click('CLEAN')
  await wait(600)
  await arrival()
  expect(onScreen()).toBe('Em')
  await wait(700)
  await arrival()
  expect(onScreen()).toBe('E')
})
it('with one string failing it stays on the same one', async () => {
  await click('FAILED')
  await wait(3000)
  await arrival()
  expect(onScreen()).toBe('Em')
})
it('switched off, it repeats the same chord; switching off also cancels the change already on its way', async () => {
  await click('CLEAN')
  await act(async () => box.querySelector<HTMLInputElement>('.switch input')!.click())
  await wait(3000)
  await arrival()
  expect(onScreen()).toBe('Em')
  await click('CLEAN')
  await wait(3000)
  await arrival()
  expect(onScreen()).toBe('Em')
})
it('the next one wraps around, and a chord outside the list leads to the first', () => {
  const all = LIBRARY.flatMap((g) => g.chords)
  expect(nextInLibrary(all[all.length - 1])).toBe(all[0])
  expect(nextInLibrary('F#m7b5')).toBe(all[0])
  expect(new Set(all).size).toBe(all.length)
})

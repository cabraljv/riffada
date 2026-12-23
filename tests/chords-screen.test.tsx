// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

vi.mock('../src/audio/engine', async (real) => ({ ...(await real<object>()), engine: new Proxy({}, { get: (_, k) => (k === 'now' || k === 'latency' ? 0 : () => {}) }) }))
vi.mock('../src/ui/Guitar3D', async (real) => ({ ...(await real<object>()), Guitar3D: () => null }))
vi.mock('../src/ui/Icon', () => ({ Icon: () => null }))
vi.mock('../src/ui/HitParty', () => ({ HitParty: () => null, useHitParty: () => ({ party: { n: 0 }, hit: () => 0, brokeStreak: () => {} }) }))
vi.mock('../src/ui/ChordListener', () => ({ ChordListener: ({ onHeard }: { onHeard: (clean: boolean, counted: boolean) => void }) => <><button onClick={() => onHeard(true, true)}>LIMPO</button><button onClick={() => onHeard(false, true)}>FALHOU</button></> }))

import { LIBRARY, nextInLibrary } from '../src/music/chords'
import { Chords } from '../src/pages/Chords'
import { useRoute } from '../src/router'
import { EMPTY } from '../src/state/progress'
import { useStore } from '../src/state/store'

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
const box = document.createElement('div')
document.body.append(box)
let rootMidi: ReturnType<typeof createRoot>
const TestScreen = () => <Chords name={useRoute()[1]} />
const click = (name: string) => act(async () => [...box.querySelectorAll('button')].find((b) => b.textContent === name)!.click())
const wait = (ms: number) => act(async () => void vi.advanceTimersByTime(ms))
const onScreen = () => box.querySelector('.chord-info h2')!.textContent

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  useStore.getState().restore({ ...EMPTY, started: true, judging: 'mic' })
  location.hash = '#/acordes/Em'
  dispatchEvent(new Event('hashchange'))
  rootMidi = createRoot(box)
  await act(async () => rootMidi.render(<TestScreen />))
})
afterEach(async () => {
  await act(async () => rootMidi.unmount())
  vi.useRealTimers()
})
/** O happy-dom não avisa a troca de endereço sozinho em todo caso. */
const arrival = () => act(async () => void dispatchEvent(new Event('hashchange')))

it('acorde limpo comemora e dá lugar ao próximo da lista', async () => {
  await click('LIMPO')
  await wait(600)
  await arrival()
  expect(onScreen()).toBe('Em')
  await wait(700)
  await arrival()
  expect(onScreen()).toBe('E')
})
it('com uma corda falhando fica no mesmo', async () => {
  await click('FALHOU')
  await wait(3000)
  await arrival()
  expect(onScreen()).toBe('Em')
})
it('desligado, repete o mesmo acorde; desligar também cancela a troca que já vinha', async () => {
  await click('LIMPO')
  await act(async () => box.querySelector<HTMLInputElement>('.switch input')!.click())
  await wait(3000)
  await arrival()
  expect(onScreen()).toBe('Em')
  await click('LIMPO')
  await wait(3000)
  await arrival()
  expect(onScreen()).toBe('Em')
})
it('o próximo dá a volta, e um acorde fora da lista leva ao primeiro', () => {
  const all = LIBRARY.flatMap((g) => g.chords)
  expect(nextInLibrary(all[all.length - 1])).toBe(all[0])
  expect(nextInLibrary('F#m7b5')).toBe(all[0])
  expect(new Set(all).size).toBe(all.length)
})

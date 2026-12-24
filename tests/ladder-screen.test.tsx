// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const clock = vi.hoisted(() => ({ now: 0 }))
vi.mock('../src/audio/engine', () => ({
  engine: new Proxy({}, { get: (_, k) => (k === 'now' ? clock.now : k === 'latency' ? 0 : () => {}) }),
}))
vi.mock('../src/ui/hud/Stage', () => ({ Stage: () => null }))
vi.mock('../src/ui/Patch', () => ({ Picks: () => null }))

import { Transport } from '../src/audio/transport'
import { exercise, type LadderExercise } from '../src/data/exercises'
import { log } from '../src/log/log'
import { EMPTY } from '../src/state/progress'
import { useStore } from '../src/state/store'
import { LadderDrill } from '../src/ui/practice/LadderDrill'

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
const aliveCount = new Set<Transport>()
const { play, stop } = Transport.prototype
vi.spyOn(Transport.prototype, 'play').mockImplementation(function (this: Transport, x) { aliveCount.add(this); play.call(this, x) })
vi.spyOn(Transport.prototype, 'stop').mockImplementation(function (this: Transport) { aliveCount.delete(this); stop.call(this) })

const box = document.createElement('div')
document.body.append(box)
let root: ReturnType<typeof createRoot>
const button = (name: string) => [...box.querySelectorAll('button')].find((b) => b.textContent?.includes(name))
const click = (name: string) => act(async () => button(name)!.click())
const spaceBar = () => act(async () => void document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', bubbles: true })))

beforeEach(async () => {
  useStore.getState().restore({ ...EMPTY, started: true, judging: 'free' })
  root = createRoot(box)
  await act(async () => root.render(<LadderDrill e={exercise('spider') as LadderExercise} onLeave={() => {}} />))
  await click('Climb the ladder')
})
afterEach(async () => {
  await act(async () => root.unmount())
  expect(aliveCount.size).toBe(0)
})

it('the space bar pauses the lap and then continues: never two bands', async () => {
  expect(aliveCount.size).toBe(1)
  await spaceBar()
  expect(aliveCount.size).toBe(0)
  expect(button('Continue at')).toBeTruthy()
  await spaceBar()
  expect(aliveCount.size).toBe(1)
  await spaceBar()
  const types = (await log.everything()).map((e) => e.type)
  expect(types.filter((t) => t === 'end').length).toBe(types.filter((t) => t === 'attempt').length)
})
it('a clean lap goes up 5 and starts by itself; finishing saves it to the history', async () => {
  const [t] = aliveCount
  await act(async () => t.o.onEnd())
  await click('It was clean')
  expect(box.querySelector('.rungs .now')?.textContent).toBe('80')
  expect(aliveCount.size).toBe(1)
  await click('Finish and save')
  expect(useStore.getState().drills.spider).toMatchObject([{ v: 75, judgedBy: 'free' }])
})

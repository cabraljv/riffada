// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const audio = vi.hoisted(() => ({ now: 0, clicks: 0, drums: 0, guide: [] as number[][] }))
vi.mock('../src/audio/engine', async (real) => ({
  ...(await real<object>()),
  engine: new Proxy({}, { get: (_, k) => (
    k === 'now' ? audio.now : k === 'latency' ? 0
    : k === 'click' ? () => void audio.clicks++ : k === 'drum' ? () => void audio.drums++
    : k === 'strum' ? (n: { string: number; fret: number }[]) => void audio.guide.push(n.map((x) => x.fret)) : () => {}
  ) }),
}))
vi.mock('../src/ui/Guitar3D', async (real) => ({ ...(await real<object>()), Guitar3D: () => null }))
vi.mock('../src/ui/Icon', () => ({ Icon: () => null }))

import { engine } from '../src/audio/engine'
import { Judge } from '../src/audio/judge'
import { Transport } from '../src/audio/transport'
import { chordChart, withTuning } from '../src/music/chart'
import { STANDARD } from '../src/music/tuning'
import { EMPTY } from '../src/state/progress'
import { useStore } from '../src/state/store'
import { Player } from '../src/ui/Player'

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
const chart = chordChart('Em|G|D|C', 'down4', { bpm: 60 })
const tick = (t: Transport) => (t as unknown as { tick: () => void }).tick()

describe('judge after a jump', () => {
  const fresh = () => {
    const j = new Judge(chart.events, (i) => chart.events[i].beat, () => {})
    const play = (from: number, to: number) => { for (let i = from; i < to; i++) j.tap(i) }
    return { j, play }
  }
  it('going back only clears the outcome of what will be played again', () => {
    const { j, play } = fresh()
    play(0, 6)
    j.expire(8.5)
    expect(j.tally).toMatchObject({ perfect: 6, miss: 3 })
    j.seek(4)
    expect(j.tally).toMatchObject({ perfect: 4, miss: 0, combo: 0, best: 6 })
    play(4, 16)
    expect([j.tally.perfect, j.score, j.skipped]).toEqual([16, 1, 0])
  })
  it('what was skipped is not a miss and takes no tap, and going back restores it', () => {
    const { j, play } = fresh()
    play(0, 2)
    j.seek(12)
    j.tap(11)
    j.expire(11.5)
    expect([j.tally.perfect, j.tally.miss, j.skipped]).toEqual([2, 0, 10])
    j.seek(2)
    expect(j.skipped).toBe(0)
    play(2, 16)
    expect(j.tally.perfect).toBe(16)
  })
})

describe('starting midway', () => {
  beforeEach(() => void Object.assign(audio, { now: 0, clicks: 0, drums: 0, guide: [] }))
  const fresh = (c = chart) => new Transport({ chart: c, speed: 1, loop: false, guide: true, drums: true, click: false, onEnd: () => {} }, engine)
  it('counts in a whole bar, with no drums or guide, and only then comes in', () => {
    const t = fresh()
    t.play(8)
    for (; audio.now < 3.9; audio.now += 0.05) tick(t)
    expect(audio.clicks).toBe(4)
    expect([audio.drums, audio.guide.length]).toEqual([0, 0])
    for (; audio.now < 4.3; audio.now += 0.05) tick(t)
    expect(audio.drums).toBeGreaterThan(0)
    expect(audio.guide).toEqual([[0, 2, 3, 2]])
    t.stop()
  })
  it('with a capo or another tuning the guide sounds the same as the guitar of the person', () => {
    const t = fresh(withTuning(chart, STANDARD, 2))
    t.play(8)
    for (; audio.now < 4.3; audio.now += 0.05) tick(t)
    expect(audio.guide[0]).toEqual([2, 4, 5, 4])
    t.stop()
  })
})

describe('timeline on the screen', () => {
  const box = document.createElement('div')
  document.body.append(box)
  let root: ReturnType<typeof createRoot>
  const plays: number[] = []
  const alive = new Set<Transport>()
  const { play, stop } = Transport.prototype
  const slider = () => box.querySelector<HTMLElement>('[role=slider]')!
  const key = (key: string) => act(async () => void slider().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })))
  const pressPlay = () => act(async () => box.querySelector<HTMLElement>('.play')!.click())
  beforeEach(async () => {
    plays.length = 0
    vi.spyOn(Transport.prototype, 'play').mockImplementation(function (this: Transport, x) { alive.add(this); plays.push(x ?? 0); play.call(this, x) })
    vi.spyOn(Transport.prototype, 'stop').mockImplementation(function (this: Transport) { alive.delete(this); stop.call(this) })
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) as never)
    useStore.getState().restore({ ...EMPTY, started: true, judging: 'free' })
    root = createRoot(box)
    await act(async () => root.render(<Player timeline chart={chart} onDone={() => {}} />))
  })
  afterEach(async () => {
    await act(async () => root.unmount())
    expect(alive.size).toBe(0)
    vi.restoreAllMocks()
  })
  it('stopped, chooses where the song starts from', async () => {
    await key('End')
    expect(slider().getAttribute('aria-valuetext')).toBe('Bar 4 of 4, C')
    await pressPlay()
    expect(plays).toEqual([12])
  })
  it('playing, goes back without stopping and without adding another band', async () => {
    await key('End')
    await pressPlay()
    await key('ArrowLeft')
    await key('Home')
    expect(plays).toEqual([12, 8, 0])
    expect(alive.size).toBe(1)
  })
  it('clicking on a bar goes to its start', async () => {
    slider().getBoundingClientRect = () => ({ left: 0, width: 400 }) as DOMRect
    const pointer = (type: string, clientX: number) => act(async () => void slider().dispatchEvent(new PointerEvent(type, { clientX, bubbles: true, pointerType: 'mouse' })))
    await pressPlay()
    await pointer('pointerdown', 350)
    await pointer('pointermove', 260)
    expect(plays).toEqual([0])
    expect(box.querySelector('.timeline-bubble')?.textContent).toBe('Bar 3, D')
    await pointer('pointerup', 260)
    expect(plays).toEqual([0, 8])
  })
})

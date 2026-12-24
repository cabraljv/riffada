// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { act, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../src/ui/Guitar3D', async (real) => ({ ...(await real<object>()), Guitar3D: () => null }))
vi.mock('../src/ui/Icon', () => ({ Icon: () => null }))

import { EMPTY_TALLY, Judge, type Outcome } from '../src/audio/judge'
import { chordChart } from '../src/music/chart'
import { SAVE_KEY } from '../src/state/keys'
import { EMPTY, readBackup } from '../src/state/progress'
import { useStore } from '../src/state/store'
import type { HighwaySettings } from '../src/types/highway'
import { Signal } from '../src/play/signal'
import { HighwaySettingsPanel } from '../src/ui/hud/HighwaySettings'
import { Stage } from '../src/ui/hud/Stage'
import { FIRE_STREAK, type HudState } from '../src/ui/hud/types'

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
const chart = chordChart('Em|G|D|C', 'down4', { bpm: 60 })
const box = document.createElement('div')
document.body.append(box)
let root: ReturnType<typeof createRoot>
const render = (x: ReactNode) => act(async () => root.render(x))
const click = (name: string) => act(async () => [...document.querySelectorAll<HTMLElement>('button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent) === name)!.click())
const pressed = (name: string) => [...document.querySelectorAll('[role=radio]')].find((b) => b.textContent === name)?.getAttribute('aria-checked')
const nothing = () => {}
const hud = (p: Partial<HudState> = {}): HudState => ({
  chart, playing: true, preparing: false, count: 0, tally: EMPTY_TALLY, crowd: 0.5, marks: { notes: [] }, frets: [1, 4], guitar: null, frame: new Signal(), outcome: new Signal(), answers: [], seek: nothing,
  c: { toggle: nothing, speed: 1, step: nothing, slowest: false, fastest: false, mode: 'mic', loop: false, setLoop: nothing, guide: true, setGuide: nothing, drums: true, setDrums: nothing, click: false, setClick: nothing },
  ...p,
})
const stage = (p?: Partial<HudState>) => render(<Stage s={hud(p)} input={null} canGuide />)

beforeEach(() => {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(new Proxy({}, { get: () => () => ({ addColorStop() {}, width: 10 }), set: () => true }) as never)
  useStore.getState().restore({ ...EMPTY, started: true })
  root = createRoot(box)
})
afterEach(async () => {
  await act(async () => root.unmount())
  vi.restoreAllMocks()
})

describe('highway settings', () => {
  it('starts horizontal and with the chord name, even in a backup from before the choice existed', () => {
    expect(useStore.getState().highway).toEqual({ direction: 'horizontal', chord: 'name', effects: true })
    const { highway: _, ...old } = EMPTY
    expect(readBackup(JSON.stringify(old)).highway).toEqual(EMPTY.highway)
  })
  it('what the person chose still holds when the app opens again', async () => {
    const chosen: HighwaySettings = { direction: 'vertical', chord: 'frets', effects: true }
    localStorage.setItem(SAVE_KEY, JSON.stringify({ state: { ...EMPTY, fans: 90, highway: chosen }, version: 1 }))
    await useStore.persist.rehydrate()
    expect(useStore.getState()).toMatchObject({ fans: 90, highway: chosen })
  })
  it('each choice changes only what it says and is saved', async () => {
    await render(<HighwaySettingsPanel />)
    await click('Vertical')
    expect(useStore.getState().highway).toEqual({ direction: 'vertical', chord: 'name', effects: true })
    await click('Fret numbers')
    await act(async () => box.querySelector<HTMLElement>('input[type=checkbox]')!.click())
    expect(useStore.getState().highway).toEqual({ direction: 'vertical', chord: 'frets', effects: false })
    expect([pressed('Horizontal'), pressed('Vertical'), pressed('Fret numbers')]).toEqual(['false', 'true', 'true'])
  })
  it('can be changed while playing, without starting over', async () => {
    await stage()
    const canvas = box.querySelector('canvas')
    await click('Highway settings')
    await click('Horizontal')
    expect(box.querySelector('.stage-view')!.classList.contains('horizontal-mode')).toBe(true)
    expect(box.querySelector('canvas')).toBe(canvas)
    await click('Vertical')
    expect(box.querySelector('.stage-view')!.classList.contains('horizontal-mode')).toBe(false)
  })
})

describe('catching fire', () => {
  const judgedBy = () => {
    const j = new Judge(chart.events, (i) => i, () => {})
    return { j, tapAt: (i: number, off = 0) => j.tap(i + off) }
  }
  it('only counts perfect ones in a row', () => {
    const { j, tapAt } = judgedBy()
    for (let i = 0; i < 9; i++) tapAt(i)
    expect(j.tally.perfectStreak).toBe(9)
    tapAt(9, 0.12)
    expect(j.outcomes[9]?.v).toBe('good')
    expect([j.tally.combo, j.tally.perfectStreak]).toEqual([10, 0])
  })
  it('a wrong note and a jump in the song reset the count', () => {
    const { j, tapAt } = judgedBy()
    for (let i = 0; i < 5; i++) tapAt(i)
    j.expire(5.5)
    expect(j.tally.perfectStreak).toBe(0)
    tapAt(6)
    tapAt(7)
    expect(j.tally.perfectStreak).toBe(2)
    j.seek(8)
    expect(j.tally.perfectStreak).toBe(0)
  })
  it('lights up on the tenth and goes out when the streak breaks', async () => {
    await stage({ tally: { ...EMPTY_TALLY, combo: 30, perfectStreak: FIRE_STREAK - 1 } })
    expect(box.textContent).not.toContain('On fire!')
    await stage({ tally: { ...EMPTY_TALLY, combo: 31, perfectStreak: FIRE_STREAK } })
    expect(box.textContent).toContain('On fire!')
    await stage({ tally: { ...EMPTY_TALLY, combo: 32, perfectStreak: 0 } })
    expect(box.textContent).not.toContain('On fire!')
  })
  it('stopped or with the effects off, does not catch fire', async () => {
    const tally = { ...EMPTY_TALLY, combo: 12, perfectStreak: 12 }
    await stage({ tally, playing: false })
    expect(box.textContent).not.toContain('On fire!')
    useStore.getState().set({ highway: { ...EMPTY.highway, effects: false } })
    await stage({ tally })
    expect(box.textContent).not.toContain('On fire!')
  })
  it('hits and misses reach the highway without breaking in either direction', async () => {
    for (const direction of ['vertical', 'horizontal'] as const) {
      useStore.getState().set({ highway: { direction, chord: 'name', effects: true } })
      const s = hud()
      await render(<Stage s={s} input={null} canGuide />)
      const sendTo = (i: number, o: Outcome | null) => act(async () => { s.outcome.emit(i, o); s.frame.emit(i, 0) })
      await sendTo(0, { v: 'perfect' })
      await sendTo(1, { v: 'miss', reason: 'note', heardAs: 'A' })
      await sendTo(-1, null)
    }
    expect(box.querySelector('canvas')).toBeTruthy()
  })
})

// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/** The audio clock moves along with Vitest's fake clock. */
const sound = vi.hoisted(() => ({ zero: 0 }))
vi.mock('../src/audio/engine', async (real) => ({
  ...(await real<object>()),
  engine: new Proxy({}, { get: (_, k) => (k === 'now' ? (Date.now() - sound.zero) / 1000 : k === 'latency' ? 0 : () => {}), set: () => true }),
}))
vi.mock('../src/ui/Guitar3D', async (real) => ({ ...(await real<object>()), Guitar3D: () => null }))
vi.mock('../src/ui/Icon', () => ({ Icon: () => null }))

import { mic } from '../src/audio/mic'
import { EXERCISES, type LadderExercise } from '../src/data/exercises'
import { chordChart } from '../src/music/chart'
import { EMPTY } from '../src/state/progress'
import { getSave, useStore } from '../src/state/store'
import { Player } from '../src/ui/Player'
import { ChordCards } from '../src/ui/practice/ChordCards'
import { LadderDrill } from '../src/ui/practice/LadderDrill'

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
const chart = chordChart('Em|G|D|C', 'down4', { bpm: 75 })
const spider = EXERCISES.find((e) => e.id === 'spider') as LadderExercise
const box = document.createElement('div')
document.body.append(box)
let root: ReturnType<typeof createRoot>
const show = (screen: React.ReactNode) => act(async () => root.render(screen))
const button = (name: string) => [...box.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent)!.includes(name))
const click = (name: string) => act(async () => button(name)!.click())
const wait = (s: number) => act(async () => void vi.advanceTimersByTime(s * 1000))
const isPlaying = () => !!box.querySelector('.player.playing')
const notice = () => box.querySelector('.player-result[role=alert]')
const speed = () => box.querySelector('.stepper strong')!.textContent
const put = (p: object = {}) => useStore.getState().restore({ ...EMPTY, started: true, ...p })

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame'], now: 1e12 })
  sound.zero = Date.now()
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(new Proxy({}, { get: () => () => ({ addColorStop() {}, width: 10 }), set: () => true }) as never)
  root = createRoot(box)
})
afterEach(async () => {
  await act(async () => root.unmount())
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('an input that does not open', () => {
  const deny = () => vi.spyOn(mic, 'listen').mockRejectedValue(new DOMException('', 'NotAllowedError'))

  it('the song does not start, the notice is in plain sight and the choice does not change', async () => {
    deny()
    put({ judging: 'mic' })
    await show(<Player chart={chart} onDone={() => {}} />)
    await click('Play')
    expect([isPlaying(), getSave().judging]).toEqual([false, 'mic'])
    expect(notice()!.textContent).toContain('blocked')
  })
  it('you can tap the rhythm from right there, with one click', async () => {
    deny()
    put({ judging: 'mic' })
    await show(<Player chart={chart} onDone={() => {}} />)
    await click('Play')
    await act(async () => [...notice()!.querySelectorAll('button')].find((b) => b.textContent === 'Tap the rhythm')!.click())
    expect([isPlaying(), notice(), getSave().judging]).toEqual([true, null, 'tap'])
    expect(box.querySelector('.tap-pad')).toBeTruthy()
  })
  it('changing who judges in the picker also takes the notice away', async () => {
    deny()
    put({ judging: 'mic' })
    await show(<Player chart={chart} onDone={() => {}} />)
    await click('Play')
    await act(async () => box.querySelectorAll<HTMLElement>('[role=radio]')[0].click())
    expect([getSave().judging, notice()]).toEqual(['free', null])
  })
  it('access granted: trying again plays, listening', async () => {
    const open = deny()
    put({ judging: 'mic' })
    await show(<Player chart={chart} onDone={() => {}} />)
    await click('Play')
    open.mockResolvedValue(() => {})
    await click('Try again')
    expect([isPlaying(), notice(), getSave().judging]).toEqual([true, null, 'mic'])
  })
  it('on the ladder, it stops and explains, without changing who judges', async () => {
    deny()
    put({ judging: 'mic' })
    await show(<LadderDrill e={spider} onLeave={() => {}} />)
    await click('Climb the ladder')
    expect(box.querySelector('[role=alert]')!.textContent).toContain('blocked')
    expect(button('Continue at')).toBeTruthy()
    expect(getSave().judging).toBe('mic')
  })
})

describe('who judges', () => {
  const cards = EXERCISES.find((e) => e.type === 'cards')!
  const chosen = (name: string) => button(name)?.getAttribute('aria-checked')

  it('marking the cards or the ladder yourself does not turn off the judging in songs', async () => {
    put({ judging: 'mic' })
    await show(<ChordCards e={cards} variant="" focus={[]} onLeave={() => {}} />)
    expect(chosen('Listen to my guitar')).toBe('true')
    await click('I keep score')
    expect([chosen('I keep score'), getSave().judging]).toEqual(['true', 'mic'])
    await show(<LadderDrill e={spider} onLeave={() => {}} />)
    expect(chosen('I keep score')).toBe('true')
    await click('Tap the beat')
    await show(<Player chart={chart} onDone={() => {}} />)
    expect(chosen('Listen to my guitar')).toBe('true')
  })
  it('without a choice of its own, practice follows the songs; with one, it does not', async () => {
    put({ judging: 'tap' })
    await show(<LadderDrill e={spider} onLeave={() => {}} />)
    expect(chosen('Tap the beat')).toBe('true')
    await click('Listen to my guitar')
    await show(<Player chart={chart} onDone={() => {}} />)
    await click('Just play')
    await show(<LadderDrill e={spider} onLeave={() => {}} />)
    expect(chosen('Listen to my guitar')).toBe('true')
  })
})

describe('practicing only the piece', () => {
  const missAllButOne = async () => {
    await click('Play')
    // At 90%, a beat lasts 0.89 s; the count-in is one bar.
    await wait(0.12 + 4 * (60 / 75 / 0.9))
    await act(async () => void box.querySelector('.tap-pad')!.dispatchEvent(new Event('pointerdown', { bubbles: true })))
    await wait(25)
  }
  it('back in the whole song, the speed is the one from before', async () => {
    put({ judging: 'tap' })
    await show(<Player chart={chart} onDone={() => {}} />)
    await click('Faster')
    expect(speed()).toBe('90%')
    await missAllButOne()
    await click('Practice bars')
    expect(speed()).toBe('60%')
    await click('Back to the whole song')
    expect(speed()).toBe('90%')
  })
  it('changing songs in the middle of the piece also gives the speed back', async () => {
    put({ judging: 'tap' })
    await show(<Player chart={chart} onDone={() => {}} />)
    await click('Faster')
    await missAllButOne()
    await click('Practice bars')
    await show(<Player chart={chordChart('Am|C', 'down4', { bpm: 75 })} onDone={() => {}} />)
    expect(speed()).toBe('90%')
  })
})

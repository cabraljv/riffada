// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../src/audio/engine', async (real) => ({ ...(await real<object>()), engine: new Proxy({}, { get: (_, k) => (k === 'now' || k === 'latency' ? 0 : () => {}) }) }))
vi.mock('../src/ui/Player', () => ({ Player: ({ children }: { children?: React.ReactNode }) => <div>STAGE{children}</div> }))
vi.mock('../src/ui/Tuner', () => ({ Tuner: (p: { strings: number[]; checkOnly: boolean; skip: { act: () => void } }) => <button data-check={p.checkOnly} onClick={p.skip.act}>TUNER {p.strings.join()}</button> }))
vi.mock('../src/ui/useRecording', () => ({ useRecording: () => null }))
vi.mock('../src/ui/Icon', () => ({ Icon: () => null }))
vi.mock('../src/ui/Patch', () => ({ Picks: () => null }))

import { StrumEar } from '../src/audio/strum-ear'
import { SONGS } from '../src/data/songs'
import { STANDARD, VALID_FOR } from '../src/music/tuning'
import { remaining, toWarmUp, nextChord } from '../src/music/warmup'
import { chordNotes, rateFor, uniqueChords } from '../src/music/chart'
import { LIBRARY } from '../src/music/chords'
import { arrange } from '../src/music/simplify'
import { MySong } from '../src/pages/songs/MySong'
import { SongPage } from '../src/pages/songs/SongPage'
import { useTuningCheck } from '../src/state/tuning'
import { EMPTY } from '../src/state/progress'
import { useStore } from '../src/state/store'
import { listenTo, recordTape } from './guitarist'

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
const box = document.createElement('div')
document.body.append(box)
let root: ReturnType<typeof createRoot>
let now = 0
const open = (screen: React.ReactNode) => act(async () => root.render(screen))
const button = (name: string) => [...box.querySelectorAll('button')].find((b) => b.textContent?.includes(name))
const click = (name: string) => act(async () => button(name)!.click())
const wait = (ms: number) => act(async () => void (now += ms, vi.advanceTimersByTime(ms)))
const has = (t: string) => !!box.textContent?.includes(t)
const inTune = (strings = STANDARD, at = Date.now()) => useTuningCheck.setState({ checked: { at, strings } })

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  useStore.getState().restore({ ...EMPTY, started: true, judging: 'free' })
  useTuningCheck.setState({ checked: null })
  root = createRoot(box)
})
afterEach(async () => {
  await act(async () => root.unmount())
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const song = SONGS.find((s) => uniqueChords(s.chart).length === 3)!
const riff = SONGS.find((s) => s.type === 'riff')!
/** Plays what the card asks for until the song opens; returns the order of the cards. */
async function warmUp() {
  const order: string[] = []
  for (let i = 0; i < 40 && button('Go to the song')!.disabled; i++) {
    order.push(box.querySelector('.card:not(.card-behind, .card-gone) strong')!.textContent!)
    await click('I played')
    await wait(1000)
  }
  return order
}

describe('before the song', () => {
  it('only opens after tuning and playing each chord twice', async () => {
    await open(<SongPage id={song.id} />)
    expect([has('TUNER'), has('STAGE')]).toEqual([true, false])
    await click('TUNER')
    expect([has('TUNER'), has('STAGE')]).toEqual([false, false])
    expect(button('Go to the song')!.disabled).toBe(true)
    const order = await warmUp()
    expect(order).toEqual(uniqueChords(song.chart).flatMap((c) => [c, c]))
    // A moment to celebrate, and the song opens without anyone clicking.
    expect([has('STAGE'), has('The song is about to open')]).toEqual([false, true])
    await wait(700)
    expect(has('STAGE')).toBe(true)
  })
  it('picking a chord from the list holds the song until the click', async () => {
    inTune()
    await open(<SongPage id={song.id} />)
    await warmUp()
    await act(async () => box.querySelector<HTMLButtonElement>('.warmup-list button')!.click())
    await wait(3000)
    expect(has('STAGE')).toBe(false)
    await click('Go to the song')
    expect(has('STAGE')).toBe(true)
  })
  it('a double tap on the button counts once', async () => {
    inTune()
    await open(<SongPage id={song.id} />)
    await click('I played')
    await click('I played')
    expect(has('1 of 2')).toBe(true)
  })
  it('tuned less than 30 minutes ago, it does not ask again; after that, it does', async () => {
    inTune(STANDARD, Date.now() - VALID_FOR + 60_000)
    await open(<SongPage id={riff.id} />)
    expect(has('STAGE')).toBe(true)
    await act(async () => root.unmount())
    root = createRoot(box)
    inTune(STANDARD, Date.now() - VALID_FOR - 1)
    await open(<SongPage id={riff.id} />)
    expect(button('TUNER')!.dataset.check).toBe('true')
  })
  it('a song in another tuning asks to tune, even with a recent check', async () => {
    inTune()
    // A chord sheet pasted from a Brazilian site, in Portuguese on purpose.
    useStore.setState({ songs: [{ id: 'x', title: 'X', artist: '', text: 'Afinação: D A D G B E\n\nD   G\noi  oi', bpm: 90, strum: 'down4', beats: 4, at: 0 }] })
    await open(<MySong id="x" />)
    expect(button('TUNER')!.textContent).toContain('38,45')
    expect(button('TUNER')!.dataset.check).toBe('false')
  })
  it('switching to a version with a new chord closes the song again', async () => {
    inTune()
    await open(<SongPage id={song.id} />)
    await click('Power chords')
    expect((await warmUp()).every((c) => c.endsWith('5'))).toBe(true)
    await click('Go to the song')
    expect(has('STAGE')).toBe(true)
    await click('Original')
    expect(has('STAGE')).toBe(false)
  })
})

it('the next card is the one still missing, wrapping around', () => {
  expect(nextChord(['A', 'D', 'E'], { E: 2 }, 'E')).toBe('A')
  expect(nextChord(['A', 'D', 'E'], { A: 2, D: 2, E: 1 }, 'D')).toBe('E')
  expect(nextChord(['A'], { A: 2 }, 'A')).toBeNull()
  expect(remaining(toWarmUp(['A', 'A', 'N.C.']), { A: 1 })).toEqual(['A'])
})

describe('no song may get stuck in the warm-up', () => {
  const all = LIBRARY.flatMap((g) => g.chords)
  const worth = (playing: string, wanted: string, semis = 0) => {
    const ear = new StrumEar()
    let ok = false
    listenTo(recordTape([{ at: 0.3, notes: chordNotes(playing), semis }], 1.2), (f) => {
      const b = !ok && ear.hear({ ...f, rate: f.rate * rateFor(semis) }, wanted, chordNotes(wanted), all)
      if (b && b.right && b.counted) ok = true
    })
    return ok
  }
  const recognize = (name: string, semis = 0) => worth(name, name, semis)
  it('the app recognizes every chord of the built-in songs, in any version', () => {
    const names = new Set(SONGS.flatMap((s) => (['original', 'easy', 'power'] as const).flatMap((v) => arrange(uniqueChords(s.chart), v, { known: [], useCapo: false }).shapes)))
    for (const n of names) expect(recognize(n), n).toBe(true)
  }, 60_000)
  it('but the wrong chord does not count', () => {
    for (const [playing, wanted] of [['C', 'Am'], ['Em', 'E'], ['G', 'D'], ['A', 'Am'], ['C', 'C7'], ['D', 'D7']]) expect(worth(playing, wanted), `${playing} instead of ${wanted}`).toBe(false)
  })
  it('and also with a capo or the guitar tuned lower', () => {
    for (const s of [-2, -1, 2, 5]) for (const n of ['Em', 'G', 'C', 'D', 'A5', 'F']) expect(recognize(n, s), `${n} at ${s}`).toBe(true)
  }, 60_000)
})

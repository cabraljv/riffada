// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../src/audio/engine', async (real) => ({ ...(await real<object>()), engine: new Proxy({}, { get: (_, k) => (k === 'now' || k === 'latency' ? 0 : () => {}) }) }))
vi.mock('../src/ui/Player', () => ({ Player: ({ children }: { children?: React.ReactNode }) => <div>PALCO{children}</div> }))
vi.mock('../src/ui/Tuner', () => ({ Tuner: (p: { strings: number[]; checkOnly: boolean; skip: { act: () => void } }) => <button data-check={p.checkOnly} onClick={p.skip.act}>AFINADOR {p.strings.join()}</button> }))
vi.mock('../src/ui/useRecording', () => ({ useStorageStatus: () => null }))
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
let rootMidi: ReturnType<typeof createRoot>
let now = 0
const open = (screen: React.ReactNode) => act(async () => rootMidi.render(screen))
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
  rootMidi = createRoot(box)
})
afterEach(async () => {
  await act(async () => rootMidi.unmount())
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const song = SONGS.find((s) => uniqueChords(s.chart).length === 3)!
const riff = SONGS.find((s) => s.type === 'riff')!
/** Toca o que a carta pede até a música abrir; devolve a ordem das cartas. */
async function warmUp() {
  const order: string[] = []
  for (let i = 0; i < 40 && button('Ir para a música')!.disabled; i++) {
    order.push(box.querySelector('.card:not(.card-behind, .card-gone) strong')!.textContent!)
    await click('Toquei')
    await wait(1000)
  }
  return order
}

describe('antes da música', () => {
  it('só abre depois de afinar e de tocar cada acorde duas vezes', async () => {
    await open(<SongPage id={song.id} />)
    expect([has('AFINADOR'), has('PALCO')]).toEqual([true, false])
    await click('AFINADOR')
    expect([has('AFINADOR'), has('PALCO')]).toEqual([false, false])
    expect(button('Ir para a música')!.disabled).toBe(true)
    const order = await warmUp()
    expect(order).toEqual(uniqueChords(song.chart).flatMap((c) => [c, c]))
    // Um instante para comemorar, e a música abre sem ninguém clicar.
    expect([has('PALCO'), has('A música já vai abrir')]).toEqual([false, true])
    await wait(700)
    expect(has('PALCO')).toBe(true)
  })
  it('escolher um acorde na lista segura a música até clicar', async () => {
    inTune()
    await open(<SongPage id={song.id} />)
    await warmUp()
    await act(async () => box.querySelector<HTMLButtonElement>('.warmup-list button')!.click())
    await wait(3000)
    expect(has('PALCO')).toBe(false)
    await click('Ir para a música')
    expect(has('PALCO')).toBe(true)
  })
  it('toque duplo no botão vale um só', async () => {
    inTune()
    await open(<SongPage id={song.id} />)
    await click('Toquei')
    await click('Toquei')
    expect(has('1 de 2')).toBe(true)
  })
  it('afinada há menos de 30 minutos, não pede de novo; depois disso, pede', async () => {
    inTune(STANDARD, Date.now() - VALID_FOR + 60_000)
    await open(<SongPage id={riff.id} />)
    expect(has('PALCO')).toBe(true)
    await act(async () => rootMidi.unmount())
    rootMidi = createRoot(box)
    inTune(STANDARD, Date.now() - VALID_FOR - 1)
    await open(<SongPage id={riff.id} />)
    expect(button('AFINADOR')!.dataset.check).toBe('true')
  })
  it('música em outra afinação pede para afinar, mesmo com a conferência em dia', async () => {
    inTune()
    useStore.setState({ songs: [{ id: 'x', title: 'X', artist: '', text: 'Afinação: D A D G B E\n\nD   G\noi  oi', bpm: 90, strum: 'down4', beats: 4, at: 0 }] })
    await open(<MySong id="x" />)
    expect(button('AFINADOR')!.textContent).toContain('38,45')
    expect(button('AFINADOR')!.dataset.check).toBe('false')
  })
  it('trocar para uma versão com acorde novo fecha a música de novo', async () => {
    inTune()
    await open(<SongPage id={song.id} />)
    await click('Power chords')
    expect((await warmUp()).every((c) => c.endsWith('5'))).toBe(true)
    await click('Ir para a música')
    expect(has('PALCO')).toBe(true)
    await click('Original')
    expect(has('PALCO')).toBe(false)
  })
})

it('a próxima carta é a que falta, dando a volta', () => {
  expect(nextChord(['A', 'D', 'E'], { E: 2 }, 'E')).toBe('A')
  expect(nextChord(['A', 'D', 'E'], { A: 2, D: 2, E: 1 }, 'D')).toBe('E')
  expect(nextChord(['A'], { A: 2 }, 'A')).toBeNull()
  expect(remaining(toWarmUp(['A', 'A', 'N.C.']), { A: 1 })).toEqual(['A'])
})

describe('nenhuma música pode travar no aquecimento', () => {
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
  it('o app reconhece todo acorde das músicas prontas, em qualquer versão', () => {
    const names = new Set(SONGS.flatMap((s) => (['original', 'easy', 'power'] as const).flatMap((v) => arrange(uniqueChords(s.chart), v, { known: [], useCapo: false }).shapes)))
    for (const n of names) expect(recognize(n), n).toBe(true)
  }, 60_000)
  it('mas acorde trocado não conta', () => {
    for (const [playing, wanted] of [['C', 'Am'], ['Em', 'E'], ['G', 'D'], ['A', 'Am'], ['C', 'C7'], ['D', 'D7']]) expect(worth(playing, wanted), `${playing} no lugar de ${wanted}`).toBe(false)
  })
  it('e também com capotraste ou a guitarra mais grave', () => {
    for (const s of [-2, -1, 2, 5]) for (const n of ['Em', 'G', 'C', 'D', 'A5', 'F']) expect(recognize(n, s), `${n} a ${s}`).toBe(true)
  }, 60_000)
})

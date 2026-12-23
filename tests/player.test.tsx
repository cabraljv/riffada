// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/** O relógio do áudio anda junto com o relógio de mentira do Vitest. */
const sound = vi.hoisted(() => ({ zero: 0, volume: [] as number[], latency: 0 }))
vi.mock('../src/audio/engine', async (real) => ({
  ...(await real<object>()),
  engine: new Proxy({}, {
    get: (_, k) => (k === 'now' ? (Date.now() - sound.zero) / 1000 : k === 'latency' ? sound.latency : k === 'setDrumVolume' ? (v: number) => void sound.volume.push(v) : () => {}),
    set: () => true,
  }),
}))
const isFullscreen = vi.hoisted(() => ({ requests: 0 }))
vi.mock('../src/ui/fullscreen', () => ({ enterFullscreen: () => void isFullscreen.requests++ }))

import { mic, type MicFrame } from '../src/audio/mic'
import type { LogEvent } from '../src/log/events'
import { log } from '../src/log/log'
import { chordChart, type Chart } from '../src/music/chart'
import { EMPTY } from '../src/state/progress'
import { useStore } from '../src/state/store'
import type { Mode } from '../src/types/mode'
import { usePlayer } from '../src/ui/usePlayer'

/**
 * A ligação entre a tela e quem toca, com o relógio na mão do teste. Foi escrito antes de a sessão sair do React. A volta
 * em si, com som de guitarra, está em sessao.test.ts.
 */
vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
// A 0,8 da velocidade, que é como o player abre, um tempo dura um segundo.
const chart = chordChart('Em|G|D|C', 'down4', { bpm: 75 })
const COUNT_IN = 4.12
const box = document.createElement('div')
document.body.append(box)
let rootMidi: ReturnType<typeof createRoot>
let p: ReturnType<typeof usePlayer>
let events: LogEvent[] = []
let shown: number[] = []
const guitar = { strum: vi.fn(), markMiss: vi.fn() }
const spy = (x: typeof p) => {
  p = x
  ;(p.hud.guitar as { current: unknown }).current = guitar
}
function TestScreen({ c, ...o }: { c: Chart } & Parameters<typeof usePlayer>[1]) {
  spy(usePlayer(c, o))
  return <button>botão</button>
}
const open = async (judging: Mode, o: Parameters<typeof usePlayer>[1] = {}, c = chart) => {
  useStore.getState().restore({ ...EMPTY, started: true, judging })
  await act(async () => rootMidi.render(<TestScreen c={c} onEvent={(i) => shown.push(i)} {...o} />))
}
const begin = () => act(async () => { await p.start() })
const advance = (s: number) => act(async () => void vi.advanceTimersByTime(s * 1000))
/** Diz se o app tomou a tecla para si. */
const key = async (type: 'keydown' | 'keyup' = 'keydown', target: Element = document.body) => {
  const e = new KeyboardEvent(type, { code: 'Space', bubbles: true, cancelable: true })
  await act(async () => void target.dispatchEvent(e))
  return e.defaultPrevented
}
const types = () => events.map((e) => e.type)
const eventsOf = <T extends LogEvent['type']>(t: T) => events.filter((e): e is Extract<LogEvent, { type: T }> => e.type === t)

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame'], now: 1e12 })
  Object.assign(sound, { zero: Date.now(), volume: [], latency: 0 })
  isFullscreen.requests = 0
  events = []
  shown = []
  guitar.strum.mockClear()
  guitar.markMiss.mockClear()
  vi.spyOn(log, 'add').mockImplementation((e) => void events.push(e))
  rootMidi = createRoot(box)
})
afterEach(async () => {
  await act(async () => rootMidi.unmount())
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('uma volta', () => {
  it('batendo no ritmo: conta, acompanha, avalia e registra', async () => {
    await open('tap')
    await begin()
    expect([p.hud.playing, p.hud.count, isFullscreen.requests]).toEqual([true, 0, 1])
    await advance(1)
    expect([p.hud.count, p.hud.marks.notes.length > 0]).toEqual([1, true])
    await advance(COUNT_IN - 1)
    act(() => p.tap())
    await advance(0.05)
    expect(p.hud.count).toBe(0)
    expect(p.hud.tally).toMatchObject({ perfect: 1, miss: 0 })
    expect(p.hud.crowd).toBeCloseTo(0.55)
    expect(shown).toEqual([0])
    expect(guitar.strum).toHaveBeenLastCalledWith(chart.events[0].notes)
    await advance(1.05)
    act(() => p.tap())
    await advance(1.2)
    expect(p.hud.answers.slice(0, 3).map((o) => o?.v)).toEqual(['perfect', 'good', 'miss'])
    expect(shown).toEqual([0, 1, 2])
    await advance(20)
    expect(p.hud.playing).toBe(false)
    expect(p.result).toMatchObject({ silent: false, skipped: 0, spot: { from: 1, to: 3 } })
    expect(p.result!.score).toBeCloseTo(1.7 / 16)
    expect(types()).toEqual(['attempt', ...Array(16).fill('note'), 'end'])
    expect(eventsOf('attempt')[0]).toMatchObject({ tid: p.last, mode: 'tap', bpm: 75, speed: 0.8, bars: 4, events: 16, loop: false, guide: true, drums: true, click: false, input: '', cable: false })
    expect(eventsOf('note')[1]).toMatchObject({ i: 1, beat: 1, bar: 0, v: 'good', reason: 'late', bpm: 60, mode: 'tap', listening: true, target: { chord: 'Em' }, previous: 'Em' })
    expect(eventsOf('end')[0]).toMatchObject({ complete: true, perfect: 1, good: 1, miss: 14, streak: 2, ms: 20_625 })
  })
  it('sem nenhuma batida a volta não vale', async () => {
    await open('tap')
    await begin()
    await advance(25)
    expect(p.result).toMatchObject({ silent: true })
    expect(eventsOf('end')[0].score).toBeNull()
  })
  it('só tocar: não dá nota, e em loop não acaba sozinho', async () => {
    await open('free')
    await begin()
    await advance(25)
    expect(p.result).toEqual({ score: null, spot: null, silent: false, skipped: 0 })
    act(() => p.hud.c.setLoop(true))
    await begin()
    expect(p.result).toBeNull()
    await advance(40)
    expect(p.hud.playing).toBe(true)
    await act(async () => p.stop())
    expect(p.hud.playing).toBe(false)
    expect(p.result).toEqual({ score: null, spot: null })
    expect(eventsOf('end').map((f) => f.complete)).toEqual([true, false])
  })
  it('o atraso aprendido numa volta vale na próxima, no mesmo modo', async () => {
    await open('tap')
    const comeBack = async () => {
      await begin()
      await advance(COUNT_IN + 0.1)
      for (let i = 0; i < 16; i++) {
        act(() => p.tap())
        await advance(1)
      }
      await advance(2)
      return eventsOf('note').splice(-16)[0].v
    }
    expect([await comeBack(), await comeBack()]).toEqual(['good', 'perfect'])
  })
  it('um pedaço da música registra o compasso da música inteira', async () => {
    await open('tap', { section: [8, 12] })
    await begin()
    await advance(COUNT_IN + 5.1)
    expect(eventsOf('attempt')[0].section).toEqual([8, 12])
    expect(eventsOf('note').map((n) => n.bar)).toEqual([8, 8, 8, 8, 9])
  })
})

describe('stop', () => {
  it('no meio volta ao começo e registra que não terminou, uma vez só', async () => {
    await open('tap')
    await begin()
    await advance(COUNT_IN + 2)
    await act(async () => p.hud.c.toggle())
    expect([p.hud.playing, p.hud.count, p.hud.frame.last, p.hud.outcome.last]).toEqual([false, 0, [0, 0], [-1, null]])
    expect(p.result).toBeNull()
    await act(async () => p.stop())
    expect(eventsOf('end').map((f) => f.complete)).toEqual([false])
  })
  it('sair da tela, trocar de música ou esconder a aba também para', async () => {
    await open('free')
    await begin()
    await open('free', {}, chordChart('Am|C', 'down4', { bpm: 75 }))
    expect([p.hud.playing, eventsOf('end').length]).toEqual([false, 1])
    await begin()
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    await act(async () => void document.dispatchEvent(new Event('visibilitychange')))
    expect([p.hud.playing, eventsOf('end').length]).toEqual([false, 2])
    await begin()
    await act(async () => rootMidi.render(null))
    expect(eventsOf('end').length).toBe(3)
  })
})

describe('ir para outro ponto', () => {
  it('parada, larga dali; tocando, larga de novo e não conta o que pulou', async () => {
    await open('tap')
    act(() => p.hud.seek(8))
    expect([p.hud.frame.last, shown.at(-1)]).toEqual([[8, 0], 8])
    await begin()
    await advance(COUNT_IN)
    act(() => p.tap())
    await advance(0.05)
    expect(p.hud.answers.findIndex(Boolean)).toBe(8)
    act(() => p.hud.seek(12))
    expect(p.hud.tally).toMatchObject({ perfect: 1, miss: 0 })
    await advance(1)
    expect([p.hud.count, p.hud.frame.last?.[1]]).toEqual([1, 12])
    await advance(12)
    expect(p.result?.skipped).toBe(11)
  })
  it('parar no meio volta para onde largou', async () => {
    await open('free')
    act(() => p.hud.seek(8))
    await begin()
    await advance(COUNT_IN + 2)
    await act(async () => p.hud.c.toggle())
    expect(p.hud.frame.last).toEqual([8, 0])
  })
})

describe('entrada de áudio', () => {
  const ear = () => {
    const x = { onFrame: null as ((f: MicFrame) => void) | null, onLost: () => {}, closed: 0 }
    vi.spyOn(mic, 'listen').mockImplementation(async (f, onLost) => {
      x.onFrame = f
      x.onLost = onLost!
      return () => void x.closed++
    })
    return x
  }
  it('cabo solto no meio: para, avisa e fecha a entrada', async () => {
    const x = ear()
    await open('mic')
    await begin()
    expect([p.hud.playing, sound.volume.at(-1), eventsOf('attempt')[0].guide]).toEqual([true, 0.4, false])
    await act(async () => x.onLost())
    expect([p.hud.playing, x.closed, sound.volume.at(-1)]).toEqual([false, 1, 0.75])
    expect(p.error).toContain('desconectada')
    await begin()
    expect(p.error).toBe('')
  })
  it('pelo cabo a guia toca junto e a banda não baixa', async () => {
    ear()
    await open('mic')
    act(() => useStore.setState({ cable: true, input: { id: 'x', name: 'Linha' } }))
    await begin()
    expect([sound.volume.at(-1), eventsOf('attempt')[0]]).toMatchObject([0.75, { guide: true, cable: true, input: 'Linha' }])
  })
  it('entrada que não abre: sem cabo segue sem avaliar, com cabo para e mantém a escolha', async () => {
    vi.spyOn(mic, 'listen').mockRejectedValue(new DOMException('', 'NotAllowedError'))
    await open('mic')
    await begin()
    expect([p.hud.playing, p.hud.c.mode, eventsOf('attempt')[0].mode]).toEqual([true, 'free', 'free'])
    expect(p.error).toContain('bloqueou')
    await open('mic')
    await act(async () => p.stop())
    act(() => useStore.setState({ cable: true, judging: 'mic' }))
    await begin()
    expect([p.hud.playing, p.hud.c.mode, eventsOf('attempt').length]).toEqual([false, 'mic', 1])
  })
  it('desistir enquanto o navegador pede permissão não deixa a entrada aberta nem começa', async () => {
    let releaseInput: (close: () => void) => void
    vi.spyOn(mic, 'listen').mockReturnValue(new Promise((r) => (releaseInput = r)))
    await open('mic')
    let end: Promise<void>
    act(() => void (end = p.start()))
    await act(async () => p.stop())
    const close = vi.fn()
    await act(async () => {
      releaseInput!(close)
      await end
    })
    expect(close).toHaveBeenCalledOnce()
    expect([p.hud.playing, types(), isFullscreen.requests]).toEqual([false, [], 0])
  })
})

describe('barra de espaço', () => {
  it('começa e para; num botão em foco, não faz nada', async () => {
    await open('free')
    expect(await key('keydown', box.querySelector('button')!)).toBe(false)
    expect(p.hud.playing).toBe(false)
    expect(await key()).toBe(true)
    expect(p.hud.playing).toBe(true)
    expect(await key()).toBe(true)
    expect(p.hud.playing).toBe(false)
  })
  it('batendo no ritmo é sempre batida, mesmo com um botão em foco', async () => {
    await open('tap')
    await begin()
    await advance(COUNT_IN)
    expect(await key('keydown', box.querySelector('button')!)).toBe(true)
    expect(await key('keyup')).toBe(true)
    expect([p.hud.playing, p.hud.tally.perfect]).toEqual([true, 1])
  })
  it('quem controla as voltas decide o que ela faz com a música parada', async () => {
    const onPlay = vi.fn()
    await open('free', { onPlay })
    await key()
    expect([onPlay.mock.calls.length, p.hud.playing]).toEqual([1, false])
  })
})

it('mudar velocidade e interruptores vale na hora', async () => {
  await open('free')
  await begin()
  await advance(COUNT_IN + 0.05)
  act(() => p.hud.c.step(1))
  act(() => p.hud.c.step(1))
  expect(p.hud.c.speed).toBe(1)
  await advance(4)
  expect(p.hud.frame.last![0]).toBeCloseTo(5.05, 1)
})

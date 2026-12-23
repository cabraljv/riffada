// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const clock = vi.hoisted(() => ({ now: 0 }))
vi.mock('../src/audio/amp', () => ({ amp: () => node() }))
vi.mock('../src/audio/engine', () => ({
  pluckSamples: () => new Float32Array(1),
  engine: new Proxy({}, { get: (_, k) => (k === 'now' ? clock.now : k === 'latency' ? 0 : k === 'start' ? () => context : () => {}) }),
}))
/** Um nó de áudio de mentira: aceita tudo e não faz nada. */
// oxlint-disable-next-line typescript/no-explicit-any
const node = (): any => new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : node()), apply: () => node(), construct: () => node(), set: () => true })
const context = new Proxy({}, { get: (_, k) => (k === 'currentTime' ? clock.now : k === 'state' ? 'running' : node()) })
for (const n of ['GainNode', 'AnalyserNode', 'DynamicsCompressorNode', 'AudioBufferSourceNode', 'BiquadFilterNode']) vi.stubGlobal(n, function () { return node() })
vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

import { bandScript, streak, player } from '../src/audio/theory-sounds'
import { rng, THEORY, type Demo } from '../src/data/theory'
import { chordClip } from '../src/data/theory/helpers'
import { chordOffsets, mod12, pitch, SCALES, scalePitches } from '../src/music/scales'
import { showcaseOf } from '../src/ui/theory/Exercise'
import { DemoStage } from '../src/ui/theory/DemoStage'

const advanceTimer = (s: number) => act(async () => { clock.now += s; await vi.advanceTimersByTimeAsync(30) })
beforeEach(() => { vi.useFakeTimers(); clock.now = 0 })
afterEach(() => { player.stop(); vi.useRealTimers() })

const cards = THEORY.flatMap((l) => l.cards.map((c, i) => ({ c, where: `${l.id}/${i + 1}` })))
const onTrack = (clip: number[][]) => clip.some((g) => g.length) && clip.flat().every((m) => Number.isFinite(m) && m >= 26 && m <= 100)

describe('sons da teoria', () => {
  it('todo trecho de cartão toca notas que existem e tem um nome por acorde', () => {
    for (const { c, where } of cards) for (const t of c.listen ?? []) {
      expect(onTrack(t.clip), `${where} ${t.name}`).toBe(true)
      if (t.names) expect(t.names.length, `${where} ${t.name}`).toBe(t.clip.length)
      if (c.demo.t === 'voices') expect(t.names, `${where} ${t.name}`).toBeDefined()
    }
  })
  it('acordes com nome soam como o nome', () => {
    for (const { c, where } of cards) for (const t of c.listen ?? []) t.names?.forEach((n, i) => {
      const [, tonic, tail] = /([A-G][♯♭]*)(m7♭5|m7|maj7|m|7|°)?(?:\/[A-G][♯♭]*)?$/.exec(n)!
      const right = new Set(chordOffsets((tail ?? '') as '').map((d) => mod12(pitch(tonic) + d)))
      for (const m of t.clip[i]) expect(right.has(mod12(m)), `${where} ${t.name}: ${n} com ${m}`).toBe(true)
    })
  })
  it('frase marcada com uma escala só usa notas dela', () => {
    for (const { c, where } of cards) {
      if (c.demo.t !== 'steps') continue
      const { tonic } = c.demo as Extract<Demo, { t: 'steps' }>
      for (const t of c.listen ?? []) if (t.scale) {
        const has = scalePitches(pitch(tonic), t.scale)
        // Power chord traz a quinta junto: quem manda é a nota de baixo.
        for (const g of t.clip) if (g.length) expect(has, `${where} ${t.name} (${SCALES[t.scale].name})`).toContain(mod12(g[0]))
      }
    }
  })
  it('toda resposta tem um som para mostrar, menos o compasso, que toca o que a pessoa montou', () => {
    const r = rng(5)
    for (const l of THEORY) for (const [k, act] of Object.entries(l.questions)) for (let n = 0; n < 40; n++) {
      const q = act(r)
      const m = showcaseOf(q)
      if (q.t === 'bar') continue
      expect(m && onTrack(m.clip), `${l.id}#${k}: ${JSON.stringify(m)}`).toBe(true)
      if (m!.names) expect(m!.names.length, `${l.id}#${k}`).toBe(m!.clip.filter((g) => g.length).length)
    }
  })
  it('cifra põe o baixo pedido embaixo', () => {
    expect(chordClip('G/B').map(mod12)).toEqual([11, 7, 11, 2])
    expect(chordClip('F♯m').map(mod12)).toEqual([6, 6, 9, 1])
    for (const n of ['C', 'E7', 'B♭maj7', 'F♯°', 'Bm7♭5', 'A♭/C']) expect(chordClip(n)[0], n).toBeLessThan(Math.min(...chordClip(n).slice(1)))
  })
})

describe('player', () => {
  it('acende na hora em que a nota soa, passa pelo silêncio e para sozinho', async () => {
    player.play(streak('a', { name: '', clip: [[60], [], [64]], step: 0.5 }, 'piano'))
    expect(player.state).toEqual({ id: 'a', i: -1, notes: [] })
    await advanceTimer(0.1)
    expect(player.state?.notes).toEqual([60])
    await advanceTimer(0.6)
    expect(player.state?.notes).toEqual([60])
    await advanceTimer(0.45)
    expect(player.state).toEqual({ id: 'a', i: 1, notes: [64] })
    await advanceTimer(2)
    expect(player.state).toBeNull()
    expect(vi.getTimerCount()).toBeLessThanOrEqual(1)
  })
  it('a roda volta ao começo e só um roteiro toca por vez', async () => {
    player.play(bandScript('b', [[45, 60, 64, 69], [41, 60, 65, 69]], { beatLength: 0.5, beats: 2 }))
    await advanceTimer(1.2)
    expect(player.state?.i).toBe(1)
    await advanceTimer(1)
    expect(player.state?.i).toBe(0)
    player.play(streak('c', { name: '', clip: [[60]] }, 'clean'))
    expect(player.state?.id).toBe('c')
  })
})

describe('cartões', () => {
  let rootMidi: Root
  const box = document.createElement('div')
  document.body.append(box)
  beforeEach(() => { rootMidi = createRoot(box) })
  afterEach(() => act(async () => rootMidi.unmount()))
  it.each(cards)('$onde tem o que ouvir ou mexer', async ({ c, where }) => {
    await act(async () => rootMidi.render(<DemoStage c={c} id={where} />))
    const knobs = [...box.querySelectorAll<HTMLButtonElement>('.demo-body button, .tracks button')]
    expect(knobs.length).toBeGreaterThan(0)
    for (const b of knobs) expect(b.textContent || b.getAttribute('aria-label'), where).toBeTruthy()
    // Todo botão aguenta um clique, e nada fica tocando depois.
    for (const b of knobs) if (b.isConnected) await act(async () => b.click())
    await advanceTimer(0.2)
    await act(async () => player.stop())
    expect(player.state).toBeNull()
  })
})

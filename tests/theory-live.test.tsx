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
/** A fake audio node: takes everything and does nothing. */
// oxlint-disable-next-line typescript/no-explicit-any
const node = (): any => new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : node()), apply: () => node(), construct: () => node(), set: () => true })
const context = new Proxy({}, { get: (_, k) => (k === 'currentTime' ? clock.now : k === 'state' ? 'running' : node()) })
for (const n of ['GainNode', 'AnalyserNode', 'DynamicsCompressorNode', 'AudioBufferSourceNode', 'BiquadFilterNode']) vi.stubGlobal(n, function () { return node() })
vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

import { bandScript, player, sequence } from '../src/audio/theory-sounds'
import { cardsOf, rng, THEORY, type Demo } from '../src/data/theory'
import { chordClip } from '../src/data/theory/helpers'
import { chordOffsets, mod12, pitch, scalePitches } from '../src/music/scales'
import { showcaseOf } from '../src/ui/theory/Exercise'
import { DemoStage } from '../src/ui/theory/DemoStage'

const advanceTimer = (s: number) => act(async () => { clock.now += s; await vi.advanceTimersByTimeAsync(30) })
beforeEach(() => { vi.useFakeTimers(); clock.now = 0 })
afterEach(() => { player.stop(); vi.useRealTimers() })

const cards = THEORY.flatMap((l) => cardsOf(l).map((c, i) => ({ c, where: `${l.id}/${i + 1}` })))
const onTrack = (clip: number[][]) => clip.some((g) => g.length) && clip.flat().every((m) => Number.isFinite(m) && m >= 26 && m <= 100)

describe('theory sounds', () => {
  it('every card snippet plays notes that exist and has one name per chord', () => {
    for (const { c, where } of cards) for (const t of c.listen ?? []) {
      expect(onTrack(t.clip), `${where} ${t.name}`).toBe(true)
      if (t.names) expect(t.names.length, `${where} ${t.name}`).toBe(t.clip.length)
      if (c.demo.t === 'voices') expect(t.names, `${where} ${t.name}`).toBeDefined()
    }
  })
  it('named chords sound like their name', () => {
    for (const { c, where } of cards) for (const t of c.listen ?? []) t.names?.forEach((n, i) => {
      const [, tonic, tail] = /([A-G][♯♭]*)(m7♭5|m7|maj7|m|7|°)?(?:\/[A-G][♯♭]*)?$/.exec(n)!
      const right = new Set(chordOffsets((tail ?? '') as '').map((d) => mod12(pitch(tonic) + d)))
      for (const m of t.clip[i]) expect(right.has(mod12(m)), `${where} ${t.name}: ${n} with ${m}`).toBe(true)
    })
  })
  it('a phrase marked with a scale only uses its notes', () => {
    for (const { c, where } of cards) {
      if (c.demo.t !== 'steps') continue
      const { tonic } = c.demo as Extract<Demo, { t: 'steps' }>
      for (const t of c.listen ?? []) if (t.scale) {
        const has = scalePitches(pitch(tonic), t.scale)
        // A power chord brings the fifth along: the bass note is the one that counts.
        for (const g of t.clip) if (g.length) expect(has, `${where} ${t.name} (${t.scale})`).toContain(mod12(g[0]))
      }
    }
  })
  it('every answer has a sound to show, except the bar, which plays what the person built', () => {
    const r = rng(5)
    for (const l of THEORY) for (const [k, act] of Object.entries(l.questions)) for (let n = 0; n < 40; n++) {
      const q = act(r)
      const m = showcaseOf(q)
      if (q.t === 'bar') continue
      expect(m && onTrack(m.clip), `${l.id}#${k}: ${JSON.stringify(m)}`).toBe(true)
      if (m!.names) expect(m!.names.length, `${l.id}#${k}`).toBe(m!.clip.filter((g) => g.length).length)
    }
  })
  it('a chord symbol puts the bass it asks for at the bottom', () => {
    expect(chordClip('G/B').map(mod12)).toEqual([11, 7, 11, 2])
    expect(chordClip('F♯m').map(mod12)).toEqual([6, 6, 9, 1])
    for (const n of ['C', 'E7', 'B♭maj7', 'F♯°', 'Bm7♭5', 'A♭/C']) expect(chordClip(n)[0], n).toBeLessThan(Math.min(...chordClip(n).slice(1)))
  })
})

describe('player', () => {
  it('lights up when the note sounds, goes through the silence and stops by itself', async () => {
    player.play(sequence('a', { name: '', clip: [[60], [], [64]], step: 0.5 }, 'piano'))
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
  it('the loop goes back to the start and only one script plays at a time', async () => {
    player.play(bandScript('b', [[45, 60, 64, 69], [41, 60, 65, 69]], { beatLength: 0.5, beats: 2 }))
    await advanceTimer(1.2)
    expect(player.state?.i).toBe(1)
    await advanceTimer(1)
    expect(player.state?.i).toBe(0)
    player.play(sequence('c', { name: '', clip: [[60]] }, 'clean'))
    expect(player.state?.id).toBe('c')
  })
})

describe('cards', () => {
  let root: Root
  const box = document.createElement('div')
  document.body.append(box)
  beforeEach(() => { root = createRoot(box) })
  afterEach(() => act(async () => root.unmount()))
  it.each(cards)('$where has something to listen to or play with', async ({ c, where }) => {
    await act(async () => root.render(<DemoStage c={c} id={where} />))
    const knobs = [...box.querySelectorAll<HTMLButtonElement>('.demo-body button, .tracks button')]
    expect(knobs.length).toBeGreaterThan(0)
    for (const b of knobs) expect(b.textContent || b.getAttribute('aria-label'), where).toBeTruthy()
    // Every button survives a click, and nothing keeps playing afterwards.
    for (const b of knobs) if (b.isConnected) await act(async () => b.click())
    await advanceTimer(0.2)
    await act(async () => player.stop())
    expect(player.state).toBeNull()
  })
})

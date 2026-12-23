import { describe, expect, it } from 'vitest'
import { Judge, matches, type Verdict } from '../src/audio/judge'
import { pluckSamples } from '../src/audio/engine'
import { chordChart, noteMidi, riff, type Chart, type ChartEvent } from '../src/music/chart'

const RATE = 44100
/** Som de um evento, 170 ms depois do ataque. */
const sound = (e: ChartEvent) => {
  const parts = e.notes.map((n) => pluckSamples(noteMidi(n), RATE, 1))
  return Float32Array.from({ length: 8192 }, (_, i) => parts.reduce((s, p) => s + p[400 + i], 0) / parts.length)
}
const spb = 0.6
function play(c: Chart, o: { delay?: number; wrong?: boolean } = {}) {
  const seen: Verdict[] = []
  const at = (i: number) => c.events[i].beat * spb + 1
  const j = new Judge(c.events, at, (_, v) => seen.push(v))
  c.events.forEach((e, i) => {
    const t = at(i) + (o.delay ?? 0)
    j.onset(t)
    const heard = o.wrong ? { ...e, notes: e.notes.map((n) => ({ ...n, fret: n.fret + 1 })) } : e
    j.hear(sound(heard), RATE, t + 0.19)
    j.expire(t + 0.19, 0.42)
  })
  j.expire(Infinity)
  return { j, seen }
}

describe('juiz', () => {
  const melody = riff('6:0*1 6:3*1 5:2*1 4:2*1 3:0*1 2:1*1 1:0*1 1:3*1', { bpm: 100 })
  const chords = chordChart('Em | G | D | C', 'inteira', { bpm: 100 })
  it('aprova riff e acordes tocados certo', () => {
    expect(play(melody).j.score).toBe(1)
    expect(play(chords).j.score).toBe(1)
  })
  it('se adapta a um aparelho com atraso constante', () => {
    const { seen } = play(riff('6:0*1 6:3*1 5:2*1 4:2*1', { bpm: 100, repeat: 4 }), { delay: 0.12 })
    expect(seen.slice(-6)).toEqual(Array(6).fill('otimo'))
    expect(seen).not.toContain('erro')
  })
  it('reprova nota errada tocada no tempo certo', () => {
    expect(play(melody, { wrong: true }).j.score).toBe(0)
    expect(play(chords, { wrong: true }).j.score).toBe(0)
  })
  it('silêncio é erro em tudo', () => {
    const j = new Judge(melody.events, (i) => i, () => {})
    j.expire(Infinity)
    expect(j.tally).toMatchObject({ erro: 8, otimo: 0, bom: 0 })
  })
  it('no toque, cada evento conta uma vez e a sequência zera no erro', () => {
    const j = new Judge(melody.events, (i) => i, () => {})
    j.tap(0.01)
    j.tap(0.02)
    j.tap(1.12)
    expect(j.tally).toMatchObject({ otimo: 1, bom: 1, combo: 2 })
    j.expire(2.5)
    expect(j.tally).toMatchObject({ erro: 1, combo: 0, melhor: 2 })
  })
  it('power chord é reconhecido', () => {
    const [e] = riff('6:3:1+5:5:3+4:5:4*2', { bpm: 90 }).events
    expect(matches(e, sound(e), RATE)).toBe(true)
  })
})

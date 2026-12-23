import { describe, expect, it } from 'vitest'
import { Judge, ONSET_BACK, type Outcome } from '../src/audio/judge'
import { chordNotes, noteMidi, type ChartEvent, type Note } from '../src/music/chart'
import { chordTones, parseChordName } from '../src/music/theory'
import { explain } from '../src/ui/content'
import { listenTo, recordTape } from './guitarist'

type Played = Pick<Note, 'string' | 'fret'>[]
/** Plays the previous chord, then what the person did instead of what was asked, and returns what the app thought. */
function judgeIt(before: ChartEvent, wanted: ChartEvent, played: Played, drive = 0): Outcome {
  const events = [before, wanted, before].map((e, beat) => ({ ...e, beat }))
  const at = (i: number) => 0.6 + i * 0.6
  const j = new Judge(events, at, () => {})
  listenTo(recordTape([before.notes, played, before.notes].map((notes, i) => ({ at: at(i), notes })), 2.6, drive), (f) => {
    if (f.onset) j.onset(f.at - ONSET_BACK)
    j.hear(f.samples, f.rate, f.at)
    j.expire(f.at, 0.42)
  })
  j.expire(Infinity)
  return j.outcomes[1]!
}
const chord = (n: string): ChartEvent => ({ beat: 0, dur: 1, notes: chordNotes(n), chord: n })
const noteAt = (string: number, fret: number): ChartEvent => ({ beat: 0, dur: 1, notes: [{ string, fret, finger: fret ? 1 : 0 }] })
const CHORDS = ['E', 'Em', 'A', 'Am', 'D', 'Dm', 'C', 'A7', 'E7', 'B7', 'F', 'Bm', 'E5', 'A5', 'Fmaj7']
const NOTES: [number, number][] = [[0, 0], [0, 3], [1, 2], [2, 2], [3, 2], [4, 1], [5, 0], [5, 3], [1, 10]]

describe('a strum that is almost right', () => {
  it('a right chord is never accused of missing a string, not even with distortion', () => {
    for (const n of CHORDS) {
      expect(judgeIt(chord('G'), chord(n), chordNotes(n)), n).toMatchObject({ v: 'perfect' })
      for (const drive of [3, 8]) expect(judgeIt(chord('G'), chord(n), chordNotes(n), drive).reason, `${n} ${drive}`).not.toBe('partial')
    }
  }, 60_000)
  it('one finger one fret off: almost always noticed, and most never pass', () => {
    let total = 0
    let passed = 0
    for (const n of CHORDS) for (const x of chordNotes(n)) for (const d of [-1, 1]) {
      if (x.fret + d < 0 || chordTones(parseChordName(n)!).includes((noteMidi(x) + d) % 12)) continue
      total++
      const played = chordNotes(n).map((y) => (y.string === x.string ? { ...y, fret: y.fret + d } : y))
      if (judgeIt(chord('G'), chord(n), played).v === 'perfect') passed++
    }
    expect(passed / total).toBeLessThan(0.18)
  }, 60_000)
  it('says which string failed', () => {
    const without = (n: string, string: number) => judgeIt(chord('G'), chord(n), chordNotes(n).filter((x) => 6 - x.string !== string))
    const r = without('E', 3)
    expect(r).toMatchObject({ v: 'good', reason: 'partial', slip: { string: 3, how: 'muted' } })
    expect(explain(r, chord('E'))).toEqual({ title: 'Almost', text: 'The 3rd string did not ring' })
    // A string that does not belong: it shows up as a slip or, if it takes over the sound, as a miss. Never as perfect.
    expect(judgeIt(chord('G'), chord('D'), [...chordNotes('D'), { string: 0, fret: 0 }]).v).not.toBe('perfect')
  })
  it('a swapped chord, or the whole shape one fret over, is a miss', () => {
    for (const n of ['E', 'Am', 'D', 'C', 'F']) {
      expect(judgeIt(chord('G'), chord(n), chordNotes(n).map((x) => ({ ...x, fret: x.fret + 1 }))).v, n).toBe('miss')
      expect(judgeIt(chord('A'), chord(n), chordNotes('G')).v, n).toBe('miss')
    }
  })
  it('single note: wrong fret, wrong string and silence are misses; brushing the string next to it does not go unnoticed', () => {
    for (const [s, f] of NOTES) {
      const before = noteAt(s === 2 ? 3 : 2, 4)
      const given = (played: Played) => judgeIt(before, noteAt(s, f), played).v
      expect(given([{ string: s, fret: f }]), `${s}:${f}`).toBe('perfect')
      for (const d of [-2, -1, 1, 2]) if (f + d >= 0) expect(given([{ string: s, fret: f + d }]), `${s}:${f} fret ${f + d}`).toBe('miss')
      for (const d of [-1, 1]) if (s + d >= 0 && s + d < 6) {
        expect(given([{ string: s + d, fret: f }]), `${s}:${f} string ${s + d}`).toBe('miss')
        expect(given([{ string: s, fret: f }, { string: s + d, fret: 0 }]), `${s}:${f} with ${s + d} open`).not.toBe('perfect')
      }
      expect(given([])).toBe('miss')
    }
  }, 60_000)
})

import { describe, expect, it } from 'vitest'
import { explain, Judge, ONSET_BACK, type Outcome } from '../src/audio/judge'
import { chordNotes, noteMidi, type ChartEvent, type Note } from '../src/music/chart'
import { chordTones, parseChordName } from '../src/music/theory'
import { listenTo, recordTape } from './guitarist'

type Played = Pick<Note, 'string' | 'fret'>[]
/** Toca o acorde anterior, depois o que a pessoa fez no lugar do pedido, e devolve o que o app achou. */
function judgeIt(before: ChartEvent, wanted: ChartEvent, feat: Played, drive = 0): Outcome {
  const events = [before, wanted, before].map((e, beat) => ({ ...e, beat }))
  const at = (i: number) => 0.6 + i * 0.6
  const j = new Judge(events, at, () => {})
  listenTo(recordTape([before.notes, feat, before.notes].map((notes, i) => ({ at: at(i), notes })), 2.6, drive), (f) => {
    if (f.onset) j.onset(f.at - ONSET_BACK)
    j.hear(f.samples, f.rate, f.at)
    j.expire(f.at, 0.42)
  })
  j.expire(Infinity)
  return j.outcomes[1]!
}
const chord = (n: string): ChartEvent => ({ beat: 0, dur: 1, notes: chordNotes(n), chord: n })
const noteAt = (string: number, fret: number): ChartEvent => ({ beat: 0, dur: 1, notes: [{ string, fret, finger: fret ? 1 : 0 }] })
const CHORDS = ['E', 'Em', 'A', 'Am', 'D', 'Dm', 'C', 'A7', 'E7', 'B7', 'F', 'Bm', 'E5', 'A5', 'F7M']
const NOTES: [number, number][] = [[0, 0], [0, 3], [1, 2], [2, 2], [3, 2], [4, 1], [5, 0], [5, 3], [1, 10]]

describe('batida quase certa', () => {
  it('acorde certo nunca é acusado de falhar uma corda, nem com distorção', () => {
    for (const n of CHORDS) {
      expect(judgeIt(chord('G'), chord(n), chordNotes(n)), n).toMatchObject({ v: 'perfect' })
      for (const drive of [3, 8]) expect(judgeIt(chord('G'), chord(n), chordNotes(n), drive).reason, `${n} ${drive}`).not.toBe('partial')
    }
  }, 60_000)
  it('um dedo uma casa fora: quase sempre percebe, e nunca passa a maioria', () => {
    let total = 0
    let filled = 0
    for (const n of CHORDS) for (const x of chordNotes(n)) for (const d of [-1, 1]) {
      if (x.fret + d < 0 || chordTones(parseChordName(n)!).includes((noteMidi(x) + d) % 12)) continue
      total++
      const feat = chordNotes(n).map((y) => (y.string === x.string ? { ...y, fret: y.fret + d } : y))
      if (judgeIt(chord('G'), chord(n), feat).v === 'perfect') filled++
    }
    expect(filled / total).toBeLessThan(0.18)
  }, 60_000)
  it('diz qual corda falhou', () => {
    const without = (n: string, string: number) => judgeIt(chord('G'), chord(n), chordNotes(n).filter((x) => 6 - x.string !== string))
    const r = without('E', 3)
    expect(r).toMatchObject({ v: 'good', reason: 'partial', slip: { string: 3, how: 'muted' } })
    expect(explain(r, chord('E'))).toEqual({ title: 'Quase', text: 'A 3ª corda não soou' })
    // Corda que não entra: aparece como deslize ou, se tomar conta do som, como erro. Em cheio, nunca.
    expect(judgeIt(chord('G'), chord('D'), [...chordNotes('D'), { string: 0, fret: 0 }]).v).not.toBe('perfect')
  })
  it('acorde trocado ou uma casa inteira ao lado é erro', () => {
    for (const n of ['E', 'Am', 'D', 'C', 'F']) {
      expect(judgeIt(chord('G'), chord(n), chordNotes(n).map((x) => ({ ...x, fret: x.fret + 1 }))).v, n).toBe('miss')
      expect(judgeIt(chord('A'), chord(n), chordNotes('G')).v, n).toBe('miss')
    }
  })
  it('note: casa errada, corda errada e silêncio são erro; encostar na vizinha não passa em branco', () => {
    for (const [s, f] of NOTES) {
      const before = noteAt(s === 2 ? 3 : 2, 4)
      const given = (feat: Played) => judgeIt(before, noteAt(s, f), feat).v
      expect(given([{ string: s, fret: f }]), `${s}:${f}`).toBe('perfect')
      for (const d of [-2, -1, 1, 2]) if (f + d >= 0) expect(given([{ string: s, fret: f + d }]), `${s}:${f} casa ${f + d}`).toBe('miss')
      for (const d of [-1, 1]) if (s + d >= 0 && s + d < 6) {
        expect(given([{ string: s + d, fret: f }]), `${s}:${f} corda ${s + d}`).toBe('miss')
        expect(given([{ string: s, fret: f }, { string: s + d, fret: 0 }]), `${s}:${f} com a ${s + d} solta`).not.toBe('perfect')
      }
      expect(given([])).toBe('miss')
    }
  }, 60_000)
})

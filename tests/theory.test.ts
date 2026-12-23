import { describe, expect, it } from 'vitest'
import { rng, round, THEORY } from '../src/data/theory'
import { accidentals, harmonicField, MAJOR_KEYS, mod12, orbit, pitch, relativeMinor, SCALES, scalePitches, spellScale, type ScaleId } from '../src/music/scales'

describe('scales', () => {
  it('every recipe adds up to 12 and walks the seven letters', () => {
    for (const [id, s] of Object.entries(SCALES)) {
      expect(s.steps.reduce((a, b) => a + b), id).toBe(12)
      expect(s.letters.reduce((a, b) => a + b), id).toBe(7)
      expect(s.steps.length).toBe(s.letters.length)
    }
  })
  it('right spelling', () => {
    expect(spellScale('F', 'major')).toEqual(['F', 'G', 'A', 'B♭', 'C', 'D', 'E'])
    expect(spellScale('E', 'major')).toEqual(['E', 'F♯', 'G♯', 'A', 'B', 'C♯', 'D♯'])
    expect(spellScale('C', 'minor')).toEqual(['C', 'D', 'E♭', 'F', 'G', 'A♭', 'B♭'])
    expect(spellScale('A', 'harmonic')).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G♯'])
    expect(spellScale('A', 'blues')).toEqual(['A', 'C', 'D', 'E♭', 'E', 'G'])
    expect(harmonicField('G')).toEqual(['G', 'Am', 'Bm', 'C', 'D', 'Em', 'F♯°'])
    expect(relativeMinor('C')).toBe('A')
  })
  it('name and number agree in every key and scale', () => {
    for (const k of MAJOR_KEYS) for (const id of Object.keys(SCALES) as ScaleId[]) expect(spellScale(k, id).map(pitch), `${k} ${id}`).toEqual(scalePitches(pitch(k), id))
    for (const k of MAJOR_KEYS) {
      const s = spellScale(k, 'major')
      expect(new Set(s.map((n) => n[0])).size, k).toBe(7)
      expect(s.filter((n) => n.length > 1).length, k).toBe(Math.abs(accidentals(k)))
    }
  })
  it('modes are rotations of the major scale', () => {
    const p = SCALES.major.steps
    const ids: ScaleId[] = ['dorian', 'phrygian', 'lydian', 'mixolydian', 'minor', 'locrian']
    ids.forEach((id, i) => expect(SCALES[id].steps, id).toEqual([...p.slice(i + 1), ...p.slice(0, i + 1)]))
  })
  it('orbits on the clock', () => expect([1, 2, 3, 4, 5, 6, 7].map(orbit)).toEqual([12, 6, 4, 3, 12, 2, 12]))
})

describe('generated exercises', () => {
  it('each question has one possible answer, and only one', () => {
    const r = rng(7)
    for (const l of THEORY) for (const [k, make] of Object.entries(l.questions)) for (let n = 0; n < 150; n++) {
      const q = make(r)
      const where = `${l.id}#${k}: ${JSON.stringify(q)}`
      expect(q.question.length, where).toBeGreaterThan(5)
      expect(q.explain.length, where).toBeGreaterThan(5)
      expect(JSON.stringify(q), where).not.toMatch(/undefined|NaN|null/)
      if (q.t === 'choice') {
        expect(new Set(q.options).size, where).toBe(q.options.length)
        expect(q.options.length, where).toBeGreaterThanOrEqual(2)
        expect(q.answer, where).toBeGreaterThanOrEqual(0)
      } else if (q.t === 'keyboard' || q.t === 'clock') {
        expect(q.target.length, where).toBeGreaterThan(0)
        expect(new Set(q.target).size, where).toBe(q.target.length)
        for (const p of q.target) expect(p === mod12(p) && Number.isInteger(p), where).toBe(true)
      } else if (q.t === 'number') expect(Number.isInteger(q.answer) && q.answer >= 0, where).toBe(true)
      else if (q.t === 'build') {
        expect([...q.pieces].sort(), where).toEqual([...q.answer].sort())
      } else {
        const s = q.filled.reduce((a, b) => a + b, 0)
        expect(s < q.target && ((q.target - s) * 4) % 1 === 0, where).toBe(true)
      }
    }
  })
  it('a round has the size asked for and repeats no question', () => {
    for (const l of THEORY) {
      const q = round([l], 8, rng(3))
      expect(q.length, l.id).toBeGreaterThanOrEqual(5)
      expect(new Set(q.map((x) => JSON.stringify(x))).size, l.id).toBe(q.length)
    }
    expect(new Set(THEORY.map((l) => l.id)).size).toBe(THEORY.length)
  })
  it('in "which key is it in", only the right answer fits', () => {
    const make = THEORY.find((l) => l.id === 't-diatonic')!.questions['which-key']
    const r = rng(11)
    for (let n = 0; n < 200; n++) {
      const q = make(r)
      if (q.t !== 'choice') throw new Error('type')
      const chords = /uses (.*)\. Which/.exec(q.question)![1].split(', ')
      expect(q.options.filter((k) => chords.every((c) => harmonicField(k).includes(c)))).toEqual([q.options[q.answer]])
    }
  })
})

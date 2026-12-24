import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { FreeEar, placeOf, type Heard } from '../landing/ear'
import { chordNotes, noteMidi } from '../src/music/chart'
import { noteName } from '../src/music/theory'
import { listenTo, RATE, recordTape } from './guitarist'

/** The real recordings of tests/real: here nobody tells the ear what to expect. */
type Stroke = { at: number; notes: { string: number; fret: number }[] }
function load(name: string) {
  const b = readFileSync(new URL(`real/${name}.wav`, import.meta.url))
  const sound = Float32Array.from({ length: (b.length - 44) / 2 }, (_, i) => b.readInt16LE(44 + i * 2) / 32768)
  return { sound, strokes: JSON.parse(readFileSync(new URL(`real/${name}.json`, import.meta.url), 'utf8')) as Stroke[] }
}
function hears(sound: Float32Array) {
  const ear = new FreeEar()
  const out: { at: number; heard: Heard }[] = []
  listenTo(sound, (f) => {
    const heard = ear.feed(f)
    if (heard) out.push({ at: f.at, heard })
  })
  return out
}
const answers = ({ sound, strokes }: ReturnType<typeof load>) => {
  const out = hears(sound)
  return strokes.map((s) => out.find((o) => o.at > s.at + 0.1 && o.at < s.at + 0.8)?.heard)
}
/** The name of a major triad, in any inversion. */
const triad = (s: Stroke) => {
  const tones = [...new Set(s.notes.map((n) => noteMidi(n) % 12))]
  return noteName(tones.find((r) => tones.includes((r + 4) % 12) && tones.includes((r + 7) % 12))!)
}

describe('the ear of the landing page', () => {
  it.each(['notes', 'scale'])('names every note of a real guitar, octave included: %s', (name) => {
    const clip = load(name)
    expect(answers(clip)).toEqual(clip.strokes.map((s) => ({ midi: noteMidi(s.notes[0]) })))
  })
  it('names every chord of a real guitar, and never takes one for a low note', () => {
    const clip = load('chords')
    expect(answers(clip)).toEqual(clip.strokes.map((s) => ({ chord: triad(s) })))
  })
  it.each(['E', 'Em', 'A', 'Am', 'D', 'Dm', 'G', 'C', 'F'])('names the first chords people learn: %s', (name) => {
    expect(hears(recordTape([{ at: 0.5, notes: chordNotes(name) }], 2)).map((o) => o.heard)).toEqual([{ chord: name }])
  })
  it('says nothing about hiss or silence', () => {
    expect(hears(Float32Array.from({ length: RATE * 3 }, (_, i) => 0.01 * Math.sin(i * i * 12.9898)))).toEqual([])
    expect(hears(new Float32Array(RATE * 2))).toEqual([])
  })
  it('shows a note where it is easiest to play', () => {
    expect([placeOf(40), placeOf(45), placeOf(60), placeOf(83)]).toEqual([{ string: 0, fret: 0 }, { string: 1, fret: 0 }, { string: 4, fret: 1 }, { string: 5, fret: 19 }])
    expect([placeOf(30), placeOf(95)]).toEqual([null, null])
  })
})

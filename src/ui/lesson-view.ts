import type { Lesson, Spot, Step } from '../data/types'
import type { Note } from '../music/chart'
import type { Marks } from '../three/fingers'
import { chordMarks, fretRange } from './Guitar3D'

/** "5:3:3 6:0" becomes notes (string:fret:finger). */
export const parseMarks = (text: string): Note[] =>
  text.split(' ').map((n) => {
    const [s, fret, finger = 0] = n.split(':').map(Number)
    return { string: 6 - s, fret, finger }
  })

export type View = { marks: Marks; frets: [number, number]; spot: Spot }
const NONE: View = { marks: { notes: [] }, frets: [1, 4], spot: 'whole' }

export function viewOf(notes: Note[], marks: Marks = { notes }): View {
  const r = fretRange(notes)
  return { marks, frets: r[1] <= 4 ? [1, 4] : r, spot: 'hand' }
}
const chordView = (c: string) => {
  const marks = chordMarks(c)
  return viewOf(marks.notes, marks)
}

export function stepView(s: Step): View {
  if (s.t === 'read') {
    if (s.chord) return chordView(s.chord)
    const v = s.marks ? viewOf(parseMarks(s.marks)) : NONE
    return s.focus ? { ...v, spot: s.focus } : v
  }
  if (s.t === 'chord') return chordView(s.chord)
  if (s.t === 'quiz' && s.chord) return chordView(s.chord)
  if (s.t === 'change') return chordView(s.chords[0])
  if (s.t === 'play') {
    const e = s.chart.events[0]
    return e.chord ? chordView(e.chord) : viewOf(e.notes)
  }
  return NONE
}

/** What to show on the cover: the first step that puts fingers on the neck. */
export function lessonCover(l: Lesson): View {
  for (const s of l.steps) {
    const v = stepView(s)
    if (v.marks.notes.length) return v
  }
  return NONE
}

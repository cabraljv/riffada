import type { Lesson, Spot, Step } from '../data/types'
import type { Note } from '../music/chart'
import type { Marks } from '../three/guitar-scene'
import { chordMarks, fretRange } from './Guitar3D'

/** "5:3:3 6:0" → notas (corda:casa:dedo). */
export const parseMarks = (text: string): Note[] =>
  text.split(' ').map((n) => {
    const [s, fret, finger = 0] = n.split(':').map(Number)
    return { string: 6 - s, fret, finger }
  })

export type View = { marks: Marks; frets: [number, number]; spot: Spot }
const NONE: View = { marks: { notes: [] }, frets: [1, 4], spot: 'inteira' }

export function viewOf(notes: Note[], marks: Marks = { notes }): View {
  const r = fretRange(notes)
  return { marks, frets: r[1] <= 4 ? [1, 4] : r, spot: 'mao' }
}
const chordView = (c: string) => {
  const marks = chordMarks(c)
  return viewOf(marks.notes, marks)
}

export function stepView(s: Step): View {
  if (s.t === 'ler') {
    if (s.acorde) return chordView(s.acorde)
    const v = s.marcas ? viewOf(parseMarks(s.marcas)) : NONE
    return s.foco ? { ...v, spot: s.foco } : v
  }
  if (s.t === 'acorde') return chordView(s.acorde)
  if (s.t === 'quiz' && s.acorde) return chordView(s.acorde)
  if (s.t === 'troca') return chordView(s.acordes[0])
  if (s.t === 'tocar') {
    const e = s.chart.events[0]
    return e.chord ? chordView(e.chord) : viewOf(e.notes)
  }
  return NONE
}

/** O que mostrar na capa: o primeiro passo que põe dedos no braço. */
export function lessonCover(l: Lesson): View {
  for (const s of l.steps) {
    const v = stepView(s)
    if (v.marks.notes.length) return v
  }
  return NONE
}

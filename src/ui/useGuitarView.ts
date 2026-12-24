import { useMemo } from 'react'
import type { Chart } from '../music/chart'
import type { Marks } from '../three/fingers'
import { chordMarks, fretRange } from './Guitar3D'

/** The fingers of the current event, the outline of the next one, and the frets the camera should show. */
export function useGuitarView(chart: Chart, index: number) {
  const marks = useMemo<Marks>(() => {
    const at = Math.max(0, index)
    const e = chart.events[at]
    if (!e) return { notes: [] }
    const base: Marks = e.chord ? chordMarks(e.chord) : { notes: e.notes }
    const next = chart.events.slice(at + 1).find((n) => (n.chord ? n.chord !== e.chord : true))
    const soon = next && (!e.chord || next.beat - e.beat <= 1)
    return { ...base, next: soon ? next.notes : [] }
  }, [chart, index])
  const range = useMemo<[number, number]>(() => {
    const all = fretRange(chart.events.flatMap((e) => e.notes))
    if (all[1] - all[0] <= 5) return all[1] <= 4 ? [1, 4] : all
    const here = Math.max(0, index)
    const bar = Math.floor((chart.events[here]?.beat ?? 0) / chart.meter)
    return fretRange(chart.events.filter((e) => Math.abs(Math.floor(e.beat / chart.meter) - bar) <= 1).flatMap((e) => e.notes))
  }, [chart, index])
  const [a, b] = range
  const frets = useMemo<[number, number]>(() => [a, b], [a, b])
  return { marks, frets }
}

import { uniqueChordNames, type ChartEvent } from './chart'

/** A chord introduces itself when it changes and at the start of each bar. On the other strokes it is still the same. */
export const showsName = (events: ChartEvent[], i: number, meter: number) => {
  const e = events[i]
  return !e.chord || i === 0 || events[i - 1].chord !== e.chord || e.beat % meter === 0
}

/** Free beats until the next chord name: the room this one has to be written in. */
export function nameSpace(events: ChartEvent[], i: number, meter: number) {
  for (let k = i + 1; k < events.length; k++) if (showsName(events, k, meter)) return events[k].beat - events[i].beat
  return events[i].dur
}

/**
 * How much of the block is drawn: a gap at the end separates one stroke from the next without shortening the fast ones
 * too much.
 */
export const blockLength = (dur: number) => dur - Math.min(0.14, dur * 0.25)

/** Shortest distance between two events, in beats: it tells whether the notes fit side by side. */
export const minDistance = (events: ChartEvent[]) =>
  events.reduce((m, e, i) => (i && e.beat - events[i - 1].beat > 1e-6 ? Math.min(m, e.beat - events[i - 1].beat) : m), 1)

/** Each chord of the song gets a color, in the order it appears. Colors only repeat when they run out. */
export const chordColors = (events: ChartEvent[], colors: string[]) =>
  new Map(uniqueChordNames(events).map((name, i) => [name, colors[i % colors.length]]))

/** How an exercise is measured: speed, how many in a minute, or how much was right. */
export type Unit = 'bpm' | 'min' | 'pct'
/** Why the next mark is what it is. The words are in the language files. */
export type Goal = { v: number; unit: Unit } & (
  | { t: 'first' }
  /** Tried, but nothing clean yet. */
  | { t: 'nothingClean' }
  /** The last one fell well below the best. `last` is 0 when it had nothing clean. */
  | { t: 'recover'; best: number; last: number }
  | { t: 'allRight' }
  | { t: 'next'; best: number; reached: boolean }
)

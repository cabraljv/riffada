import { TUNING } from './theory'

export type Position = { string: number; fret: number }

/**
 * Where the person probably played, knowing only the note. The same note exists on several strings: the one closest to
 * what was asked wins, because the common slip is the string next to it or the neighboring fret. `exact` tells whether
 * the octave can be trusted.
 */
export function likelyPosition(midi: number, wanted: Position, exact = false): Position | null {
  let best: Position | null = null
  let lowest = Infinity
  TUNING.forEach((open, string) => {
    for (let fret = 0; fret <= 15; fret++) {
      if ((string === wanted.string && fret === wanted.fret) || (open + fret - midi) % 12) continue
      if (exact && open + fret !== midi) continue
      const distance = Math.abs(fret - wanted.fret)
      // An open string is the easiest slip: the pick only has to stray.
      const cost = Math.abs(string - wanted.string) + (fret === 0 ? Math.min(distance, 0.4) : distance)
      if (cost < lowest) {
        lowest = cost
        best = { string, fret }
      }
    }
  })
  return best
}

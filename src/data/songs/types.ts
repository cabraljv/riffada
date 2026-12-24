import type { Chart } from '../../music/chart'

export type Song = {
  id: string
  /** The original name, or the one it has in English. The language files can give another. */
  title: string
  artist: string
  type: 'riff' | 'chords'
  /** 1: a few open chords or a melody at the end of the neck. 2: barre chords, many changes or more agility. 3: fast. */
  level: 1 | 2 | 3
  /** A song under copyright only comes in as a simplified chord progression, never as a `riff`. */
  rights: 'public' | 'commercial'
  /** Only the chord progression, simplified. */
  loop?: boolean
  chart: Chart
}

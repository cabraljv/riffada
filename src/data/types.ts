import type { Chart } from '../music/chart'
import type { IconName } from '../types/icon'

export type PatchShape = 'circle' | 'shield' | 'diamond' | 'pick' | 'coffin' | 'hexagon' | 'banner'

export type Spot = 'cover' | 'whole' | 'body' | 'neck' | 'hand' | 'head' | 'pickups' | 'bridge' | 'knobs' | 'eyes'

/** What happens in each step. The words are in the language files, under the same `key`, chord or pair of chords. */
export type Step =
  | { t: 'read'; key: string; focus?: Spot; chord?: string; marks?: string }
  | { t: 'parts' }
  | { t: 'hand' }
  | { t: 'tune' }
  | { t: 'find'; targets: { string: number; fret: number }[] }
  | { t: 'quiz'; key: string; answer: number; chord?: string }
  | { t: 'chord'; chord: string }
  | { t: 'change'; chords: [string, string]; seconds: number; goal: number }
  | { t: 'play'; key: string; chart: Chart; times?: number }

export type Lesson = {
  id: string
  icon: IconName
  patch: PatchShape
  minutes: number
  /** Chords that count as known after the lesson. */
  teaches?: string[]
  show?: boolean
  steps: Step[]
}

export type StageId = 'garage' | 'bar' | 'club' | 'theater' | 'arena' | 'festival'
export type Stage = { id: StageId; icon: IconName; color: string; lessons: Lesson[] }

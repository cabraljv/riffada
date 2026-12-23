import type { Chart } from '../music/chart'
import type { IconName } from '../types/icon'

export type PatchShape = 'circle' | 'shield' | 'diamond' | 'pick' | 'coffin' | 'hexagon' | 'banner'

export type Spot = 'cover' | 'whole' | 'body' | 'neck' | 'hand' | 'head' | 'pickups' | 'bridge' | 'knobs' | 'eyes'

export type Step =
  | { t: 'read'; title: string; text: string[]; tip?: string; focus?: Spot; chord?: string; marks?: string }
  | { t: 'parts' }
  | { t: 'hand' }
  | { t: 'tune' }
  | { t: 'find'; targets: { string: number; fret: number }[] }
  | { t: 'quiz'; question: string; options: string[]; answer: number; explain: string; chord?: string }
  | { t: 'chord'; chord: string; tips: string[] }
  | { t: 'change'; chords: [string, string]; seconds: number; goal: number; tip: string }
  | { t: 'play'; title: string; text: string; chart: Chart; times?: number }

export type Lesson = {
  id: string
  title: string
  summary: string
  icon: IconName
  patch: PatchShape
  minutes: number
  /** Acordes que passam a contar como conhecidos ao concluir. */
  teaches?: string[]
  show?: boolean
  steps: Step[]
}

export type Stage = {
  id: string
  name: string
  objective: string
  crowd: string
  icon: IconName
  color: string
  lessons: Lesson[]
}

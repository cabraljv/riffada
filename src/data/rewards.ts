import type { IconName } from '../types/icon'

export type GuitarId = 'sangria' | 'midnight' | 'thunder' | 'venom' | 'amethyst' | 'doubloon'
export type Guitar = { id: GuitarId; body: 'v' | 'bolt' | 'strat'; color: string; edge: string; finish: 'metal' | 'gloss' | 'matte'; fans: number }
export const GUITARS: Guitar[] = [
  { id: 'sangria', body: 'v', color: '#a3121c', edge: '#efe7d2', finish: 'gloss', fans: 0 },
  { id: 'midnight', body: 'strat', color: '#1b2a6b', edge: '#efe7d2', finish: 'metal', fans: 400 },
  { id: 'thunder', body: 'bolt', color: '#efe7d2', edge: '#15161c', finish: 'gloss', fans: 1200 },
  { id: 'venom', body: 'v', color: '#2f8f3a', edge: '#0f1412', finish: 'metal', fans: 2500 },
  { id: 'amethyst', body: 'strat', color: '#5c2bb0', edge: '#ffc629', finish: 'metal', fans: 4500 },
  { id: 'doubloon', body: 'bolt', color: '#d59a1e', edge: '#1c1206', finish: 'metal', fans: 7000 },
]

/** Fans needed for each level. The names are in the language files, in the same order. */
export const RANKS = [0, 150, 500, 1200, 2500, 4500, 7000, 10000]
export function rankFor(fans: number) {
  const i = RANKS.findLastIndex((r) => fans >= r)
  const next = RANKS[i + 1] as number | undefined
  return { level: i + 1, next, progress: next ? (fans - RANKS[i]) / (next - RANKS[i]) : 1 }
}

export type TrophyId =
  | 'first' | 'streak3' | 'streak7' | 'streak30' | 'five' | 'ten' | 'change30' | 'change60' | 'flawless' | 'theory5' | 'theory' | 'imported' | 'hours' | 'vest'
export type Trophy = { id: TrophyId; icon: IconName }
export const TROPHIES: Trophy[] = [
  { id: 'first', icon: 'cable' },
  { id: 'streak3', icon: 'fire' },
  { id: 'streak7', icon: 'van' },
  { id: 'streak30', icon: 'skull' },
  { id: 'five', icon: 'horns' },
  { id: 'ten', icon: 'neck' },
  { id: 'change30', icon: 'bolt' },
  { id: 'change60', icon: 'pedal' },
  { id: 'flawless', icon: 'pick' },
  { id: 'theory5', icon: 'tuningFork' },
  { id: 'theory', icon: 'clock' },
  { id: 'imported', icon: 'tape' },
  { id: 'hours', icon: 'hourglass' },
  { id: 'vest', icon: 'vest' },
]

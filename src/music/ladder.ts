import type { Mode } from '../types/mode'

/** Speed ladder: a clean lap climbs, a lap with mistakes steps down, and three laps with mistakes end it. */
export type Lap = { bpm: number; clear: boolean; judgedBy: Mode; hits?: [number, number] }
export type Ladder = { bpm: number; laps: Lap[]; over: boolean }

export const STEP = 5
export const MAX_MISSES = 3
export const BPM_MIN = 40
export const BPM_MAX = 240
/** Share of right notes for the lap to count as clean. */
export const CLEAN = 0.85

export const clampBpm = (bpm: number) => Math.min(BPM_MAX, Math.max(BPM_MIN, bpm))
export const newLadder = (bpm: number): Ladder => ({ bpm: clampBpm(bpm), laps: [], over: false })
export const wasClean = (right: number, total: number) => total > 0 && right / total >= CLEAN

export function climb(e: Ladder, v: Omit<Lap, 'bpm'>, ceiling = BPM_MAX): Ladder {
  if (e.over) return e
  const laps = [...e.laps, { ...v, bpm: e.bpm }]
  const atTop = v.clear && e.bpm + STEP > ceiling
  return { bpm: atTop ? e.bpm : clampBpm(e.bpm + (v.clear ? STEP : -STEP)), laps, over: atTop || misses(laps) >= MAX_MISSES }
}

export const misses = (laps: Lap[]) => laps.filter((v) => !v.clear).length
/** The fastest clean lap, which is the result of the ladder. */
export const bestLap = (laps: Lap[]) => laps.reduce<Lap | null>((b, v) => (v.clear && v.bpm > (b?.bpm ?? 0) ? v : b), null)

const STRICTNESS: Mode[] = ['free', 'tap', 'mic']
/** If the mode changed halfway, the least strict one counts: the result never promises more than what was measured. */
export const judgeOf = (laps: Lap[]): Mode => laps.reduce<Mode>((j, v) => (STRICTNESS.indexOf(v.judgedBy) < STRICTNESS.indexOf(j) ? v.judgedBy : j), 'mic')

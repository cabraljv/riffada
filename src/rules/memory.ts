import type { ChordRecord, Save } from '../types/save'
import { dayKey } from './days'

const DAY = 86_400_000
const TOP_LEVEL = 5
/** Days each level holds without practice. */
const REST = [1, 2, 4, 7, 14, 30]

/** 0 = just played, 1 = time to review, above that it is getting rusty. */
export const rust = (c: ChordRecord, now: number) => (now - c.last) / (REST[Math.min(TOP_LEVEL, c.level)] * DAY)
export const rustyChords = (chords: Save['chords'], now: number) =>
  Object.entries(chords).filter(([, c]) => rust(c, now) >= 1).sort((a, b) => rust(b[1], now) - rust(a[1], now)).map(([n]) => n)

/** Adds the missing ones to the repertoire. Those already there stay as they are. */
export function learnChords(chords: Save['chords'], names: string[], level: number, now: number): Save['chords'] {
  const out = { ...chords }
  for (const n of names) out[n] ??= { level, last: now }
  return out
}

/** Goes up only once a day: repeating in the same session does not become long-term memory. */
export function playedChord(c: ChordRecord, clean: boolean, now: number): ChordRecord {
  if (!clean) return { level: Math.max(0, c.level - 1), last: now }
  const today = dayKey(c.last) === dayKey(now)
  return { level: today ? c.level : Math.min(TOP_LEVEL, c.level + 1), last: now }
}

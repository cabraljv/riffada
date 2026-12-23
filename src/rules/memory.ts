import type { ChordRecord, Save } from '../types/save'
import { dayKey } from './days'

const DAY = 86_400_000
const TOP_LEVEL = 5
/** Dias que cada nível aguenta parado. */
const REST = [1, 2, 4, 7, 14, 30]

/** 0 = acabou de tocar, 1 = hora de revisar, acima disso está enferrujando. */
export const rust = (c: ChordRecord, now: number) => (now - c.last) / (REST[Math.min(TOP_LEVEL, c.level)] * DAY)
export const rustyChords = (chords: Save['chords'], now: number) =>
  Object.entries(chords).filter(([, c]) => rust(c, now) >= 1).sort((a, b) => rust(b[1], now) - rust(a[1], now)).map(([n]) => n)

/** Põe no repertório os que faltam. Quem já estava fica como está. */
export function learnChords(chords: Save['chords'], names: string[], level: number, now: number): Save['chords'] {
  const out = { ...chords }
  for (const n of names) out[n] ??= { level, last: now }
  return out
}

/** Só sobe uma vez por dia: repetir na mesma sessão não vira memória de longo prazo. */
export function playedChord(c: ChordRecord, clean: boolean, now: number): ChordRecord {
  if (!clean) return { level: Math.max(0, c.level - 1), last: now }
  const today = dayKey(c.last) === dayKey(now)
  return { level: today ? c.level : Math.min(TOP_LEVEL, c.level + 1), last: now }
}

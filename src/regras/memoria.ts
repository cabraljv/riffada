import type { ChordRecord, Save } from '../tipos/salvo'
import { dayKey } from './dias'

const DAY = 86_400_000
const TOPO = 5
/** Dias que cada nível aguenta parado. */
const REST = [1, 2, 4, 7, 14, 30]

/** 0 = acabou de tocar, 1 = hora de revisar, acima disso está enferrujando. */
export const rust = (c: ChordRecord, now: number) => (now - c.ultimo) / (REST[Math.min(TOPO, c.nivel)] * DAY)
export const rustyChords = (chords: Save['chords'], now: number) =>
  Object.entries(chords).filter(([, c]) => rust(c, now) >= 1).sort((a, b) => rust(b[1], now) - rust(a[1], now)).map(([n]) => n)

/** Põe no repertório os que faltam. Quem já estava fica como está. */
export function aprende(chords: Save['chords'], nomes: string[], nivel: number, now: number): Save['chords'] {
  const out = { ...chords }
  for (const n of nomes) out[n] ??= { nivel, ultimo: now }
  return out
}

/** Só sobe uma vez por dia: repetir na mesma sessão não vira memória de longo prazo. */
export function tocou(c: ChordRecord, limpo: boolean, now: number): ChordRecord {
  if (!limpo) return { nivel: Math.max(0, c.nivel - 1), ultimo: now }
  const hoje = dayKey(c.ultimo) === dayKey(now)
  return { nivel: hoje ? c.nivel : Math.min(TOPO, c.nivel + 1), ultimo: now }
}

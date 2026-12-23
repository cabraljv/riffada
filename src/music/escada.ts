import type { Mode } from '../ui/hud/types'

/** Escada de velocidade: volta limpa sobe, volta com erro desce, e três voltas com erro encerram. */
export type Volta = { bpm: number; limpa: boolean; juiz: Mode; de?: [number, number] }
export type Escada = { bpm: number; voltas: Volta[]; fim: boolean }

export const PASSO = 5
export const ERROS = 3
export const BPM_MIN = 40
export const BPM_MAX = 240
/** Fração de notas certas para a volta contar como limpa. */
export const LIMPA = 0.85

export const prende = (bpm: number) => Math.min(BPM_MAX, Math.max(BPM_MIN, bpm))
export const novaEscada = (bpm: number): Escada => ({ bpm: prende(bpm), voltas: [], fim: false })
export const foiLimpa = (certas: number, total: number) => total > 0 && certas / total >= LIMPA

export function sobe(e: Escada, v: Omit<Volta, 'bpm'>, teto = BPM_MAX): Escada {
  if (e.fim) return e
  const voltas = [...e.voltas, { ...v, bpm: e.bpm }]
  const topo = v.limpa && e.bpm + PASSO > teto
  return { bpm: topo ? e.bpm : prende(e.bpm + (v.limpa ? PASSO : -PASSO)), voltas, fim: topo || erros(voltas) >= ERROS }
}

export const erros = (voltas: Volta[]) => voltas.filter((v) => !v.limpa).length
/** A volta limpa mais rápida, que é o resultado da escada. */
export const melhorVolta = (voltas: Volta[]) => voltas.reduce<Volta | null>((b, v) => (v.limpa && v.bpm > (b?.bpm ?? 0) ? v : b), null)

const RIGOR: Mode[] = ['livre', 'toque', 'mic']
/** Se o modo mudou no meio, vale o menos rigoroso: o resultado nunca promete mais do que foi medido. */
export const juizDe = (voltas: Volta[]): Mode => voltas.reduce<Mode>((j, v) => (RIGOR.indexOf(v.juiz) < RIGOR.indexOf(j) ? v.juiz : j), 'mic')

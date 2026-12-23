import { lessonById } from '../data/curriculum'
import type { Lesson } from '../data/types'
import { feito, guarda, type Feito } from '../music/evolucao'
import type { Save, Tentativa } from '../tipos/salvo'
import { dayKey } from './dias'
import { aprende } from './memoria'

/*
 * O que cada coisa que a pessoa faz muda no progresso (`muda`) e quantos fãs ela vale. Nada aqui soma os fãs nem
 * confere troféu: isso é premiar, em premios.ts, que o store chama em seguida.
 */

export type Reward = { fas: number; palhetas: number; primeira: boolean }

/** Nota de 0 a 1 vira de 1 a 3 palhetas. */
export const picksFor = (score: number) => (score >= 0.85 ? 3 : score >= 0.55 ? 2 : 1)

/** A primeira vez vale quatro vezes mais, mesmo que a pessoa tenha dito que já sabia. Show vale em dobro. */
export function licao(s: Pick<Save, 'lessons' | 'chords'>, l: Pick<Lesson, 'id' | 'ensina' | 'show'>, score: number, now: number): { muda: Partial<Save>; rende: Reward } {
  const old = s.lessons[l.id]
  const primeira = old?.status !== 'feita'
  const palhetas = picksFor(score)
  const base = (60 + palhetas * 20) * (l.show ? 2 : 1)
  return {
    muda: {
      lessons: { ...s.lessons, [l.id]: { status: 'feita', palhetas: Math.max(palhetas, old?.palhetas ?? 0), em: now } },
      chords: aprende(s.chords, l.ensina ?? [], 1, now),
    },
    rende: { fas: primeira ? base : Math.round(base / 4), palhetas, primeira },
  }
}

/** Música pode ser repetida à vontade: paga sempre igual. */
export function musica(score: number): Reward {
  const palhetas = picksFor(score)
  return { fas: 20 + palhetas * 10, palhetas, primeira: true }
}

/** Sem `id` é o laboratório: paga como repetição e não guarda nada. */
export function teoria(s: Pick<Save, 'teoria'>, id: string | null, score: number, now: number): { muda: Partial<Save>; rende: Reward } {
  const palhetas = picksFor(score)
  const old = id ? s.teoria[id] : undefined
  const primeira = !!id && !old
  return {
    muda: id ? { teoria: { ...s.teoria, [id]: { palhetas: Math.max(palhetas, old?.palhetas ?? 0), em: now } } } : {},
    rende: { fas: primeira ? 50 + palhetas * 20 : 10 + palhetas * 5, palhetas, primeira },
  }
}

export function troca(s: Pick<Save, 'trocas'>, par: string, quantas: number): { muda: Partial<Save>; recorde: boolean; fas: number } {
  const recorde = quantas > (s.trocas[par] ?? 0)
  return {
    muda: recorde ? { trocas: { ...s.trocas, [par]: quantas } } : {},
    recorde,
    fas: Math.min(30, Math.round(quantas / 2)) + (recorde && quantas > 0 ? 10 : 0),
  }
}

export function exercicio(s: Pick<Save, 'treinos'>, chave: string, t: Tentativa): { muda: Partial<Save>; feito: Feito; fas: number } {
  const antes = s.treinos[chave] ?? []
  const f = feito(antes, t)
  return { muda: { treinos: { ...s.treinos, [chave]: guarda(antes, t) } }, feito: f, fas: 10 + (f === 'recorde' ? 10 : f === 'primeira' ? 5 : 0) }
}

export const FAS_DA_META = 50
/** `confere` diz que este tempo pode ter mudado a sequência de dias ou batido a meta. */
export function tempo(s: Pick<Save, 'dias' | 'metas' | 'meta'>, segundos: number, now: number): { muda: Partial<Save>; meta: boolean; confere: boolean } {
  const dia = dayKey(now)
  const total = (s.dias[dia] ?? 0) + segundos
  const meta = total >= s.meta * 60 && !s.metas[dia]
  return {
    muda: { dias: { ...s.dias, [dia]: total }, ...(meta ? { metas: { ...s.metas, [dia]: true } } : {}) },
    meta,
    confere: meta || (total >= 60 && total - segundos < 60),
  }
}

/** O que a pessoa diz que já sabe entra no nível 2: demora mais para enferrujar do que o recém-aprendido. */
export function jaSabe(s: Pick<Save, 'lessons' | 'chords'>, ids: string[], now: number): Pick<Save, 'lessons' | 'chords'> {
  const lessons = { ...s.lessons }
  for (const id of ids) lessons[id] ??= { status: 'sabia', palhetas: 0, em: now }
  return { lessons, chords: aprende(s.chords, ids.flatMap((id) => lessonById(id)?.ensina ?? []), 2, now) }
}

export function naoSabe(s: Pick<Save, 'lessons' | 'chords'>, id: string): Pick<Save, 'lessons' | 'chords'> {
  const { [id]: _l, ...lessons } = s.lessons
  const esquece = new Set(lessonById(id)?.ensina)
  return { lessons, chords: Object.fromEntries(Object.entries(s.chords).filter(([c]) => !esquece.has(c))) }
}

import { lessonById } from '../data/curriculum'
import type { Lesson } from '../data/types'
import { feat, keepAttempt, type Feat } from '../music/history'
import type { Save, Attempt } from '../types/save'
import { dayKey } from './days'
import { learnChords } from './memory'

/*
 * O que cada coisa que a pessoa faz muda no progresso (`muda`) e quantos fãs ela vale. Nada aqui soma os fãs nem
 * confere troféu: isso é premiar, em premios.ts, que o store chama em seguida.
 */

export type Reward = { fans: number; picks: number; first: boolean }

/** Nota de 0 a 1 vira de 1 a 3 palhetas. */
export const picksFor = (score: number) => (score >= 0.85 ? 3 : score >= 0.55 ? 2 : 1)

/** A primeira vez vale quatro vezes mais, mesmo que a pessoa tenha dito que já sabia. Show vale em dobro. */
export function lesson(s: Pick<Save, 'lessons' | 'chords'>, l: Pick<Lesson, 'id' | 'teaches' | 'show'>, score: number, now: number): { changes: Partial<Save>; reward: Reward } {
  const old = s.lessons[l.id]
  const first = old?.status !== 'done'
  const picks = picksFor(score)
  const base = (60 + picks * 20) * (l.show ? 2 : 1)
  return {
    changes: {
      lessons: { ...s.lessons, [l.id]: { status: 'done', picks: Math.max(picks, old?.picks ?? 0), at: now } },
      chords: learnChords(s.chords, l.teaches ?? [], 1, now),
    },
    reward: { fans: first ? base : Math.round(base / 4), picks, first },
  }
}

/** Música pode ser repetida à vontade: paga sempre igual. */
export function song(score: number): Reward {
  const picks = picksFor(score)
  return { fans: 20 + picks * 10, picks, first: true }
}

/** Sem `id` é o laboratório: paga como repetição e não guarda nada. */
export function theory(s: Pick<Save, 'theory'>, id: string | null, score: number, now: number): { changes: Partial<Save>; reward: Reward } {
  const picks = picksFor(score)
  const old = id ? s.theory[id] : undefined
  const first = !!id && !old
  return {
    changes: id ? { theory: { ...s.theory, [id]: { picks: Math.max(picks, old?.picks ?? 0), at: now } } } : {},
    reward: { fans: first ? 50 + picks * 20 : 10 + picks * 5, picks, first },
  }
}

export function chordChange(s: Pick<Save, 'changes'>, pair: string, howMany: number): { changes: Partial<Save>; isRecord: boolean; fans: number } {
  const isRecord = howMany > (s.changes[pair] ?? 0)
  return {
    changes: isRecord ? { changes: { ...s.changes, [pair]: howMany } } : {},
    isRecord,
    fans: Math.min(30, Math.round(howMany / 2)) + (isRecord && howMany > 0 ? 10 : 0),
  }
}

export function exercise(s: Pick<Save, 'drills'>, key: string, t: Attempt): { changes: Partial<Save>; feat: Feat; fans: number } {
  const before = s.drills[key] ?? []
  const f = feat(before, t)
  return { changes: { drills: { ...s.drills, [key]: keepAttempt(before, t) } }, feat: f, fans: 10 + (f === 'record' ? 10 : f === 'first' ? 5 : 0) }
}

export const GOAL_FANS = 50
/** `confere` diz que este tempo pode ter mudado a sequência de dias ou batido a meta. */
export function time(s: Pick<Save, 'days' | 'goalsMet' | 'goal'>, seconds: number, now: number): { changes: Partial<Save>; goal: boolean; check: boolean } {
  const day = dayKey(now)
  const total = (s.days[day] ?? 0) + seconds
  const goal = total >= s.goal * 60 && !s.goalsMet[day]
  return {
    changes: { days: { ...s.days, [day]: total }, ...(goal ? { goalsMet: { ...s.goalsMet, [day]: true } } : {}) },
    goal,
    check: goal || (total >= 60 && total - seconds < 60),
  }
}

/** O que a pessoa diz que já sabe entra no nível 2: demora mais para enferrujar do que o recém-aprendido. */
export function markKnown(s: Pick<Save, 'lessons' | 'chords'>, ids: string[], now: number): Pick<Save, 'lessons' | 'chords'> {
  const lessons = { ...s.lessons }
  for (const id of ids) lessons[id] ??= { status: 'known', picks: 0, at: now }
  return { lessons, chords: learnChords(s.chords, ids.flatMap((id) => lessonById(id)?.teaches ?? []), 2, now) }
}

export function unmarkKnown(s: Pick<Save, 'lessons' | 'chords'>, id: string): Pick<Save, 'lessons' | 'chords'> {
  const { [id]: _l, ...lessons } = s.lessons
  const forgets = new Set(lessonById(id)?.teaches)
  return { lessons, chords: Object.fromEntries(Object.entries(s.chords).filter(([c]) => !forgets.has(c))) }
}

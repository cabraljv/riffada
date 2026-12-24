import { lessonById } from '../data/curriculum'
import type { Lesson } from '../data/types'
import { feat, keepAttempt, type Feat } from '../music/history'
import type { Save, Attempt } from '../types/save'
import { dayKey } from './days'
import { learnChords } from './memory'

/*
 * What each thing the person does changes in the progress (`changes`) and how many fans it is worth. Nothing here adds the
 * fans or checks trophies: that is `grantAwards`, in awards.ts, which the store calls next.
 */

export type Reward = { fans: number; picks: number; first: boolean }

/** A score from 0 to 1 becomes 1 to 3 picks. */
export const picksFor = (score: number) => (score >= 0.85 ? 3 : score >= 0.55 ? 2 : 1)

/** The first time is worth four times more, even if the person said they already knew it. A show is worth double. */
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

/** A song can be repeated as much as you like: it always pays the same. */
export function song(score: number): Reward {
  const picks = picksFor(score)
  return { fans: 20 + picks * 10, picks, first: true }
}

/** Without an `id` it is the lab: it pays like a repetition and stores nothing. */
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
/** `check` says that this time may have changed the streak or reached the goal. */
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

/** What the person says they already know starts at level 2: it takes longer to rust than what was just learned. */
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

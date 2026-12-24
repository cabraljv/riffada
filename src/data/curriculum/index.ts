import type { Lesson, Stage, Step } from '../types'
import { arena } from './arena'
import { bar } from './bar'
import { club } from './club'
import { festival } from './festival'
import { garage } from './garage'
import { theater } from './theater'

export const STAGES: Stage[] = [garage, bar, club, theater, arena, festival]
export const LESSONS: Lesson[] = STAGES.flatMap((s) => s.lessons)
export const lessonById = (id: string) => LESSONS.find((l) => l.id === id)
export const stageOf = (id: string) => STAGES.find((s) => s.lessons.some((l) => l.id === id))!
export const nextLesson = (done: Record<string, unknown>) => LESSONS.find((l) => !done[l.id])
/** Where to go after this one: the next one missing, and only then the ones left behind. */
export const nextLessonAfter = (id: string, done: Record<string, unknown>) => {
  const i = LESSONS.findIndex((l) => l.id === id) + 1
  return [...LESSONS.slice(i), ...LESSONS.slice(0, i)].find((l) => !done[l.id])
}

/** Name of the step in the practice history and in the language files. It stays the same if the lesson gains steps or changes order. */
export function stepKey(s: Step): string {
  switch (s.t) {
    case 'read': case 'play': case 'quiz': return s.key
    case 'chord': return `chord:${s.chord}`
    case 'change': return `change:${s.chords.join('>')}`
    default: return s.t
  }
}

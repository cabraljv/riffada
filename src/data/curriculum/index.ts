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
/** Para onde ir depois desta: a próxima que falta, e só então as que ficaram para trás. */
export const nextLessonAfter = (id: string, done: Record<string, unknown>) => {
  const i = LESSONS.findIndex((l) => l.id === id) + 1
  return [...LESSONS.slice(i), ...LESSONS.slice(0, i)].find((l) => !done[l.id])
}

/** Nome do passo para o histórico de treino. Vem do conteúdo, então não muda se a lição ganhar passos ou trocar a ordem. */
export function stepKey(s: Step): string {
  switch (s.t) {
    case 'read': case 'play': return `${s.t}:${s.title}`
    case 'quiz': return `quiz:${s.question}`
    case 'chord': return `chord:${s.chord}`
    case 'change': return `change:${s.chords.join('>')}`
    default: return s.t
  }
}

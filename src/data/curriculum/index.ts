import type { Lesson, Stage, Step } from '../types'
import { arena } from './arena'
import { bar } from './bar'
import { clube } from './clube'
import { festival } from './festival'
import { garagem } from './garagem'
import { teatro } from './teatro'

export const STAGES: Stage[] = [garagem, bar, clube, teatro, arena, festival]
export const LESSONS: Lesson[] = STAGES.flatMap((s) => s.lessons)
export const lessonById = (id: string) => LESSONS.find((l) => l.id === id)
export const stageOf = (id: string) => STAGES.find((s) => s.lessons.some((l) => l.id === id))!
export const nextLesson = (feitas: Record<string, unknown>) => LESSONS.find((l) => !feitas[l.id])
/** Para onde ir depois desta: a próxima que falta, e só então as que ficaram para trás. */
export const nextLessonAfter = (id: string, feitas: Record<string, unknown>) => {
  const i = LESSONS.findIndex((l) => l.id === id) + 1
  return [...LESSONS.slice(i), ...LESSONS.slice(0, i)].find((l) => !feitas[l.id])
}

/** Nome do passo para o histórico de treino. Vem do conteúdo, então não muda se a lição ganhar passos ou trocar a ordem. */
export function chaveDoPasso(s: Step): string {
  switch (s.t) {
    case 'ler': case 'tocar': return `${s.t}:${s.titulo}`
    case 'quiz': return `quiz:${s.pergunta}`
    case 'acorde': return `acorde:${s.acorde}`
    case 'troca': return `troca:${s.acordes.join('>')}`
    default: return s.t
  }
}

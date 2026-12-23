import { chordsTheme } from './chords'
import { shuffle } from './helpers'
import { distancesTheme } from './distances'
import { scalesTheme } from './scales'
import { notesTheme } from './notes'
import { earTheme } from './ear'
import { progressionsTheme } from './progressions'
import { rhythm } from './rhythm'
import type { Question, Rng, Theme, TheoryLesson } from './types'
import { keysTheme } from './keys'

export { NOTE_VALUES, rng } from './helpers'
export type * from './types'

export const THEMES: Theme[] = [notesTheme, distancesTheme, scalesTheme, keysTheme, chordsTheme, progressionsTheme, rhythm, earTheme]
export const THEORY: TheoryLesson[] = THEMES.flatMap((t) => t.lessons)
export const theoryById = (id: string) => THEORY.find((l) => l.id === id)
/** Para onde ir depois desta: a próxima que falta, sem mandar de volta para o que já foi feito. */
export const nextTheoryAfter = (id: string, done: Record<string, unknown>) => {
  const i = THEORY.findIndex((l) => l.id === id) + 1
  return [...THEORY.slice(i), ...THEORY.slice(0, i)].find((l) => !done[l.id])
}
export const themeOf = (id: string) => THEMES.find((t) => t.lessons.some((l) => l.id === id))!

/** `skill` diz de qual gerador veio ("t-maior#receita"), para medir o que a pessoa domina. */
export type Asked = Question & { skill: string }
/** Rodada de exercícios: passa por todos os tipos da lição antes de repetir. */
export function round(lessons: TheoryLesson[], size: number, r: Rng): Asked[] {
  const makers = shuffle(r, lessons.flatMap((l) => Object.entries(l.questions).map(([k, make]) => ({ make, skill: `${l.id}#${k}` }))))
  const out: Asked[] = []
  for (let i = 0, guard = 0; out.length < size && guard < size * 20; i++, guard++) {
    const { make, skill } = makers[i % makers.length]
    const q: Asked = { ...make(r), skill }
    if (!out.some((x) => x.question === q.question && JSON.stringify(x) === JSON.stringify(q))) out.push(q)
  }
  return out
}

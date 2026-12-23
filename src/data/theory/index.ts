import { t } from '../../i18n'
import type { TheoryCardText, TheoryLessonText } from '../../i18n/shape'
import { chordsTheme } from './chords'
import { shuffle } from './helpers'
import { distancesTheme } from './distances'
import { scalesTheme } from './scales'
import { notesTheme } from './notes'
import { earTheme } from './ear'
import { progressionsTheme } from './progressions'
import { rhythm } from './rhythm'
import type { Card, Question, Rng, Theme, TheoryLesson } from './types'
import { keysTheme } from './keys'

export { NOTE_VALUES, rng } from './helpers'
export type * from './types'

export const THEMES: Theme[] = [notesTheme, distancesTheme, scalesTheme, keysTheme, chordsTheme, progressionsTheme, rhythm, earTheme]
export const THEORY: TheoryLesson[] = THEMES.flatMap((x) => x.lessons)
export const theoryById = (id: string) => THEORY.find((l) => l.id === id)
/** Where to go after this one: the next that is missing, without sending the person back to what is done. */
export const nextTheoryAfter = (id: string, done: Record<string, unknown>) => {
  const i = THEORY.findIndex((l) => l.id === id) + 1
  return [...THEORY.slice(i), ...THEORY.slice(0, i)].find((l) => !done[l.id])
}
export const themeOf = (id: string) => THEMES.find((x) => x.lessons.some((l) => l.id === id))!

const ORDER = ['first', 'second', 'third', 'fourth', 'fifth']
/** The cards of a lesson with their title and paragraphs, in the language in use. */
export function cardsOf(lesson: TheoryLesson): (Card & TheoryCardText)[] {
  const texts = (t.theory[themeOf(lesson.id).id].lessons as Record<string, TheoryLessonText>)[lesson.id].cards
  return lesson.cards().map((c, i) => ({ ...c, title: texts[ORDER[i]].title, text: texts[ORDER[i]].text }))
}

/** `skill` says which generator it came from ("t-major#recipe"), to measure what the person has mastered. */
export type Asked = Question & { skill: string }
/** A round of exercises: goes through every kind in the lesson before repeating. */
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

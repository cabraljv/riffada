import { acordes } from './acordes'
import { shuffle } from './ajuda'
import { distancias } from './distancias'
import { escalas } from './escalas'
import { notas } from './notas'
import { ritmo } from './ritmo'
import type { Question, Rng, Theme, TheoryLesson } from './tipos'
import { tons } from './tons'

export { FIGURAS, rng } from './ajuda'
export type * from './tipos'

export const THEMES: Theme[] = [notas, distancias, escalas, tons, acordes, ritmo]
export const THEORY: TheoryLesson[] = THEMES.flatMap((t) => t.lessons)
export const theoryById = (id: string) => THEORY.find((l) => l.id === id)
export const themeOf = (id: string) => THEMES.find((t) => t.lessons.some((l) => l.id === id))!

/** `skill` diz de qual gerador veio ("t-maior#receita"), para medir o que a pessoa domina. */
export type Asked = Question & { skill: string }
/** Rodada de exercícios: passa por todos os tipos da lição antes de repetir. */
export function round(lessons: TheoryLesson[], size: number, r: Rng): Asked[] {
  const makers = shuffle(r, lessons.flatMap((l) => Object.entries(l.perguntas).map(([k, make]) => ({ make, skill: `${l.id}#${k}` }))))
  const out: Asked[] = []
  for (let i = 0, guard = 0; out.length < size && guard < size * 20; i++, guard++) {
    const { make, skill } = makers[i % makers.length]
    const q: Asked = { ...make(r), skill }
    if (!out.some((x) => x.pergunta === q.pergunta && JSON.stringify(x) === JSON.stringify(q))) out.push(q)
  }
  return out
}

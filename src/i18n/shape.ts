/*
 * The shape of texts that go in lists. `texts` keeps the keys of the English file, so the typecheck asks every language
 * for the same ones, while optional fields stay optional.
 */

export const texts = <V>() => <K extends string>(all: Record<K, V>): Record<K, V> => all

/** Text with math in LaTeX between dollar signs. Raw, so the backslash does not have to be doubled. */
export const tex = String.raw
/** "1 half step", "3 half steps". */
export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** `title` and `artist` only when the language has its own name for them, like Ode à Alegria for Ode to Joy. */
export type SongText = { about: string; title?: string; artist?: string }

/**
 * A lesson. The keys in `steps` match src/data/curriculum: "read1" is the first page to read, "play2" the second thing to
 * play, "Em" the step that teaches that chord and "Em>E" the change between two. They go into the practice history, so
 * a key that exists is never reused for something else.
 */
export type LessonText = { title: string; summary: string; steps: Record<string, StepText> }
export type StepText = ReadText | QuizText | PlayText | { tips: string[] } | { tip: string }
export type ReadText = { title: string; text: string[]; tip?: string }
/** The options come in the order of the data file, where `answer` says which one is right. */
export type QuizText = { question: string; options: string[]; explain: string }
export type PlayText = { title: string; text: string }

/** What the screen needs from a theory lesson. The cards are "first", "second"... in the order of src/data/theory. */
export type TheoryLessonText = { title: string; summary: string; cards: Record<string, TheoryCardText> }
/** Starting with `$$...$$`, the math of a paragraph stands out and the rest becomes its caption. */
export type TheoryCardText = { title: string; text: string[] }

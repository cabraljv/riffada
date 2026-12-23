import { playedFret, type Outcome } from '../audio/judge'
import type { MicProblem } from '../audio/mic'
import type { Song } from '../data/songs/types'
import type { Step } from '../data/types'
import { songById } from '../data/songs'
import type { ExerciseId } from '../data/exercises'
import { t } from '../i18n'
import * as say from '../i18n/say'
import type { LessonText, PlayText, QuizText, ReadText, SongText, StepText } from '../i18n/shape'
import { noteMidi, type ChartEvent } from '../music/chart'
import { noteName } from '../music/theory'
import type { SetItem } from '../types/save'

/* The words for what is in src/data and for what the app hears, in the language in use. */

/** The title of a song in this language, with what to know about it. */
export const song = (s: Pick<Song, 'id' | 'title' | 'artist'>): { title: string; artist: string; about: string } =>
  ({ title: s.title, artist: s.artist, ...(t.catalog as Record<string, SongText>)[s.id] })

const lessons = (): Record<string, LessonText> => Object.assign({}, ...Object.values(t.lessons).map((s) => s.lessons)) as Record<string, LessonText>
export const lesson = (id: string): LessonText => lessons()[id]
/** The words of a step. Steps that are always the same, like the parts of the guitar, have theirs in `t.lesson`. */
export function step(lessonId: string, s: Extract<Step, { t: 'read' }>): ReadText
export function step(lessonId: string, s: Extract<Step, { t: 'quiz' }>): QuizText
export function step(lessonId: string, s: Extract<Step, { t: 'play' }>): PlayText
export function step(lessonId: string, s: Extract<Step, { t: 'chord' }>): { tips: string[] }
export function step(lessonId: string, s: Extract<Step, { t: 'change' }>): { tip: string }
export function step(lessonId: string, s: Step): StepText {
  const key = s.t === 'chord' ? s.chord : s.t === 'change' ? s.chords.join('>') : 'key' in s ? s.key : ''
  return lesson(lessonId).steps[key]
}

export const theoryLesson = (id: string) => (Object.assign({}, ...Object.values(t.theory).map((x) => x.lessons)) as Record<string, { title: string; summary: string }>)[id]

/** An item of the setlist of the day: what to do and why today. */
export function setItem(i: SetItem): { title: string; text: string } {
  const p = t.practice.setlist
  const w = i.why
  const exercise = t.practice.exercises[i.id as ExerciseId] as { name: string; summary: string } | undefined
  if (w.t === 'goal') return { title: exercise!.name, text: say.goal(w.goal) }
  if (w.t === 'summary') return { title: exercise!.name, text: exercise!.summary }
  if (w.t === 'theory') return { title: theoryLesson(i.route[1]).title, text: p.theory }
  if (w.t === 'song') {
    const s = song(songById(i.route[1])!)
    return { title: s.title, text: p.song(s.artist) }
  }
  if (w.t === 'tune') return { title: p.tune.title, text: p.tune.text }
  const change = i.id === 'change'
  return {
    title: change ? p.change(say.chord(i.route[2]), say.chord(i.route[3])) : t.practice.exercises.cards.name,
    text: w.t === 'rusty' ? (change ? p.rustyPair : p.rustyDeck) : change ? p.record : p.everything,
  }
}

export const problem = (p: MicProblem | { t: 'recording' }) => (p.t === 'unplugged' ? t.errors.unplugged(p.name) : t.errors[p.t])

/** A short sentence about a note, to read at a glance while playing. */
export function explain(o: Outcome, e: Pick<ChartEvent, 'chord' | 'notes'>, tapping = false): { title: string; text: string } {
  const x = t.player.outcome
  const [n] = e.notes
  const target = e.chord ? say.chord(e.chord) : `${say.string(n.string)}, ${n.fret ? t.music.fret(n.fret) : t.music.openString}`
  if (o.v === 'perfect') return { title: x.perfect, text: target }
  if (o.slip) return { title: x.almost, text: x.slips[o.slip.how](o.slip.string) }
  if (o.reason === 'early') return { title: x.early, text: target }
  if (o.reason === 'late') return { title: x.late, text: target }
  if (o.reason === 'silence') return { title: tapping ? x.missed : x.notHeard, text: x.itWas(target) }
  const heard = o.heardAs && say.chord(o.heardAs)
  const fret = playedFret(o, e)
  if (fret !== null) return { title: x.heard(heard!), text: x.wrongFret(fret, n.fret) }
  return { title: heard ? x.heard(heard) : x.muffled, text: x.itWas(e.notes.length === 1 ? `${target} (${noteName(noteMidi(n))})` : target) }
}

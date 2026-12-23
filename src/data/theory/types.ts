import type { Drums } from '../../music/chart'
import type { ChordTail, ScaleId } from '../../music/scales'
import type { Band, Track } from '../../music/snippet'
import type { IconName } from '../../types/icon'
import type { PatchShape } from '../types'

/** Sound to listen to: a list of groups of notes (midi) played in a row. */
export type Clip = number[][]
/** A snippet to listen to. With `band`, the groups are chords (bass first) played by bass, guitar and drums. */
export type Snippet = Track & {
  band?: Omit<Band, 'loops'>
  /** The scale the drawing shows while this snippet plays. */
  scale?: ScaleId
  /** The clock draws the path note by note. */
  draws?: boolean
}
/** What plays after the answer, so the explanation is heard too. */
export type Showcase = Omit<Snippet, 'name' | 'scale' | 'draws' | 'loops'>
export type Question = Prompt & { showcase?: Showcase }
type Prompt =
  /** `step` is how long each group of the sound lasts, in seconds. */
  | { t: 'choice'; question: string; options: string[]; answer: number; explain: string; listen?: Clip; step?: number }
  /** Playing keys. `order` asks for the sequence; without it, the set is enough. */
  | { t: 'keyboard'; question: string; target: number[]; order: boolean; given?: number[]; explain: string; listen?: Clip }
  | { t: 'clock'; question: string; target: number[]; given?: number[]; explain: string }
  | { t: 'number'; question: string; answer: number; suffix?: string; explain: string }
  | { t: 'build'; question: string; pieces: string[]; answer: string[]; explain: string }
  /** Filling the bar with note values until they add up to `target` beats. */
  | { t: 'bar'; question: string; target: number; filled: number[]; explain: string }

export type Demo =
  | { t: 'piano'; notes: number[]; labels?: string[] }
  | { t: 'clock'; notes: number[]; start?: 'polygon' | 'fifths' }
  | { t: 'wave' }
  /** The scale as a ruler and a polygon. With `compare`, it changes recipe without leaving the root. */
  | { t: 'steps'; scale: ScaleId; tonic: string; compare?: ScaleId[]; mood?: boolean }
  | { t: 'values' }
  /** The string divided in parts: each harmonic sounds when touched. */
  | { t: 'string' }
  /** Equal notes grouped by accents. `beats` is how long the whole row lasts. `shared` is the button that plays the rows at the same time. */
  | { t: 'pulses'; rows: Pulse[]; drums?: Drums; foot?: number | 'group'; shared?: string }
  /** Rows of chords, one under the other. `common` shows the notes the row shares. */
  | { t: 'grid'; rows: { name: string; chords: string[] }[]; common?: boolean }
  /** The twelve equal steps of the octave, in hertz. */
  | { t: 'semitones' }
  /** A string with frets, to measure distance with a finger. */
  | { t: 'frets' }
  /** Adding on the clock: where it starts and how far it goes. */
  | { t: 'sum'; from: number; advance: number }
  | { t: 'intervals' }
  /** Two waves on top of each other, with the points where they fit. */
  | { t: 'wave-fit' }
  | { t: 'distortion' }
  /** The drawing stays still and the home note moves. */
  | { t: 'home'; scale: ScaleId; tonic: string; degrees: number[] }
  /** Playing over a band, with only the notes that work. */
  | { t: 'improv'; notes: number[]; names: string[]; base: number[][]; band: Omit<Band, 'loops'>; piano?: boolean }
  | { t: 'fifths' }
  | { t: 'transpose' }
  /** Chords as stacks of thirds. */
  | { t: 'stack'; options: { name: string; tail: ChordTail | '+'; line: string }[] }
  | { t: 'inversion' }
  | { t: 'field' }
  /** The snippets of the card with the voices linked from chord to chord. */
  | { t: 'voices'; bass?: boolean }
  /** The snippets of the card drawn as a melody. */
  | { t: 'melody' }
  | { t: 'dot' }
  | { t: 'tempo' }
  | { t: 'claps' }
  | { t: 'time-signature' }
export type Pulse = { name: string; groups: number[]; beats: number }
/** The title and the paragraphs are in the language file: see `cardsOf`. */
export type Card = { demo: Demo; listen?: Snippet[] }
export type TheoryLesson = {
  id: string; icon: IconName; patch: PatchShape
  /** A function because the names of the snippets are read in the language in use. */
  cards: () => Card[]
  /** The key of each question goes into the practice history: never change or reuse one, only add. */
  questions: Record<string, (r: Rng) => Question>
}
export type ThemeId = 'notes' | 'distances' | 'scales' | 'keys' | 'chords' | 'progressions' | 'rhythm' | 'ear'
export type Theme = { id: ThemeId; color: string; lessons: TheoryLesson[] }

export type Rng = () => number

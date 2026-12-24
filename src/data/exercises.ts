import { chordChart, bluesShuffle, riff, type Chart } from '../music/chart'
import type { Measure } from '../music/history'
import type { IconName } from '../types/icon'

export type Group = 'chords' | 'picking' | 'neck' | 'riffs'
export const GROUPS: Group[] = ['chords', 'picking', 'neck', 'riffs']

/** A variant with chords is called by them; the others have a name in the language files. */
export type Variant = { id: string; chords?: string[]; chart?: Chart }
/** Kept in people's history: never change one that exists. The names and tips are in the language files, by this id. */
export type ExerciseId =
  | 'cards' | 'changes' | 'chords-in-time' | 'classic-strum' | 'alternate' | 'gallop' | 'punk' | 'accents' | 'fingerpicking' | 'spider' | 'pentatonic' | 'legato' | 'notes'
  | 'open-gate' | 'mountain-king' | 'blues-shuffle' | 'strum'
type Base = {
  id: ExerciseId
  icon: IconName
  group: Group
  minutes: number
  measure: Measure
  /** The lesson that teaches this. The app only suggests it after that, but it can be practiced before. */
  after?: string
  /** Each variant has its own history. */
  variants?: Variant[]
}
export type LadderExercise = Base & { type: 'ladder'; chart?: Chart; hear: number }
export type Exercise = LadderExercise | (Base & { type: 'cards' | 'changes' | 'notes' | 'band' })

/** The bpm of the chart is always the goal: the play screen shows how much of it you have reached. */
const ladder = (e: Omit<LadderExercise, 'type' | 'measure' | 'minutes'> & { start: number; goal: number }): LadderExercise => {
  const { start, goal, ...rest } = e
  const at = (c: Chart): Chart => ({ ...c, bpm: goal })
  return {
    ...rest, type: 'ladder', minutes: 3, measure: { unit: 'bpm', start, goal },
    ...(rest.chart ? { chart: at(rest.chart) } : {}),
    ...(rest.variants ? { variants: rest.variants.map((v) => (v.chart ? { ...v, chart: at(v.chart) } : v)) } : {}),
  }
}

/** The five shapes of the A minor pentatonic: hand position and two frets per string, from the 6th to the 1st. */
const BOX_SHAPES: { pos: number; frets: [number, number][] }[] = [
  { pos: 5, frets: [[5, 8], [5, 7], [5, 7], [5, 7], [5, 8], [5, 8]] },
  { pos: 7, frets: [[8, 10], [7, 10], [7, 10], [7, 9], [8, 10], [8, 10]] },
  { pos: 9, frets: [[10, 12], [10, 12], [10, 12], [9, 12], [10, 13], [10, 12]] },
  { pos: 12, frets: [[12, 15], [12, 15], [12, 14], [12, 14], [13, 15], [12, 15]] },
  { pos: 2, frets: [[3, 5], [3, 5], [2, 5], [2, 5], [3, 5], [3, 5]] },
]
function boxChart({ pos, frets }: (typeof BOX_SHAPES)[number]): Chart {
  const up = frets.flatMap((c, i) => c.map((f) => `${6 - i}:${f}`))
  // Up and down without repeating the top note; the last one rests until the bar ends.
  const down = [...up].reverse().slice(1)
  return riff([...up, ...down.slice(0, -1), `${down[down.length - 1]}*1`].join(' '), { bpm: 100, pos, tone: 'crunch', drums: 'slow' })
}

const loop = (seq: string, strum: 'down4' | 'whole' = 'down4') => chordChart(seq.split(' ').join('|'), strum, { bpm: 120 })
const progression = (seq: string): Variant => ({ id: seq.replaceAll(' ', '-'), chords: [...new Set(seq.split(' '))], chart: loop(seq) })

export const EXERCISES: Exercise[] = [
  {
    id: 'cards', type: 'cards', group: 'chords', icon: 'tape', minutes: 2,
    measure: { unit: 'min', start: 10, goal: 30 },
    variants: [{ id: 'shape' }, { id: 'memory' }],
  },
  {
    id: 'changes', type: 'changes', group: 'chords', icon: 'hourglass', minutes: 2,
    measure: { unit: 'min', start: 15, goal: 60 },
  },
  ladder({
    id: 'chords-in-time', group: 'chords', icon: 'metronome', start: 60, goal: 120, hear: 160,
    variants: ['Em E Em E', 'E Am E Am', 'A D E A', 'Em G D C', 'G C D G', 'Am C D Em', 'Am F C G', 'Bm G D A'].map(progression),
  }),
  ladder({
    id: 'classic-strum', group: 'picking', icon: 'pick', start: 60, goal: 120, hear: 160, after: 'classic-strum',
    chart: chordChart('Em|Em|Em|Em', 'classic', { bpm: 120 }),
  }),
  ladder({
    id: 'alternate', group: 'picking', icon: 'bolt', start: 50, goal: 110, hear: 120, after: 'downstrokes',
    chart: riff('5:5 5:7 5:8 5:7 5:5 5:7 5:8 5:7 4:5 4:7 4:8 4:7 4:5 4:7 4:8 4:7'.replace(/\S+/g, '$&*0.25'), { bpm: 110, repeat: 2, pos: 5, drums: 'rock', tone: 'crunch' }),
  }),
  ladder({
    id: 'gallop', group: 'picking', icon: 'skull', start: 60, goal: 120, hear: 130, after: 'gallop',
    chart: riff('6:0. 6:0.*0.25 6:0.*0.25 6:0. 6:0.*0.25 6:0.*0.25 6:3. 6:3.*0.25 6:3.*0.25 6:2. 6:2.*0.25 6:2.*0.25', { bpm: 130, repeat: 2, pos: 2, drums: 'metal' }),
  }),
  ladder({
    id: 'punk', group: 'picking', icon: 'amp', start: 70, goal: 160, hear: 170, after: 'movable-power',
    chart: chordChart('G5|C5|A5|G5', 'down8', { bpm: 160, drums: 'punk', tone: 'metal' }),
  }),
  ladder({
    id: 'accents', group: 'picking', icon: 'pedal', start: 60, goal: 130, hear: 140, after: 'accent-riff',
    chart: riff('6:0+5:2:1+4:2:2 6:0. 6:0. 6:0+5:2:1+4:2:2 6:0. 6:0. 6:0+5:2:1+4:2:2 6:0.', { bpm: 130, repeat: 4, drums: 'metal' }),
  }),
  ladder({
    id: 'fingerpicking', group: 'picking', icon: 'headphones', start: 50, goal: 110, hear: 120, after: 'fingerpicking',
    chart: riff('5:0 4:2:2 3:2:3 2:1:1 1:0 2:1:1 3:2:3 4:2:2 5:3:3 4:2:2 3:0 2:1:1 1:0 2:1:1 3:0 4:2:2 6:3:2 4:0 3:0 2:0 1:3:3 2:0 3:0 4:0 6:0 4:2:3 3:0 2:0 1:0 2:0 3:0 4:2:3', { bpm: 110, drums: 'slow', tone: 'clean' }),
  }),
  ladder({
    id: 'spider', group: 'neck', icon: 'spider', start: 75, goal: 150, hear: 240,
    // As in the lesson: one note per beat. No drums, because the hi-hat hits twice per beat and is confusing.
    chart: riff('6:1 6:2 6:3 6:4 5:1 5:2 5:3 5:4 4:1 4:2 4:3 4:4 3:1 3:2 3:3 3:4 2:1 2:2 2:3 2:4 1:1 1:2 1:3 1:4'.replace(/\S+/g, '$&*1'), { bpm: 150, drums: 'none', tone: 'clean' }),
  }),
  ladder({
    id: 'pentatonic', group: 'neck', icon: 'neck', start: 60, goal: 140, hear: 160, after: 'pentatonic',
    variants: BOX_SHAPES.map((c, i) => ({ id: String(i + 1), chart: boxChart(c) })),
  }),
  ladder({
    id: 'legato', group: 'neck', icon: 'cable', start: 50, goal: 120, hear: 130, after: 'legato',
    chart: riff('6:5 6:8h 5:5 5:7h 4:5 4:7h 3:5 3:7h 2:5 2:8h 1:5 1:8h 1:8 1:5p 2:8 2:5p 3:7 3:5p 4:7 4:5p 5:7 5:5p 6:8 6:5p', { bpm: 120, pos: 5, drums: 'slow', tone: 'crunch' }),
  }),
  {
    id: 'notes', type: 'notes', group: 'neck', icon: 'tuningFork', minutes: 2, after: 'fretboard-map',
    measure: { unit: 'min', start: 8, goal: 30 },
    variants: [{ id: 'low' }, { id: 'all' }, { id: 'sharps' }],
  },
  ladder({
    id: 'open-gate', group: 'riffs', icon: 'garage', start: 60, goal: 130, hear: 140, after: 'show-garage',
    chart: riff('6:0 6:0 6:3*1 6:0 6:0 6:5*1 6:0 6:0 6:3*1 6:2*1 6:0*1', { bpm: 130, repeat: 2, pos: 2, drums: 'rock' }),
  }),
  ladder({
    id: 'mountain-king', group: 'riffs', icon: 'horns', start: 60, goal: 150, hear: 160, after: 'show-theater',
    chart: riff('6:0 6:2 6:3 5:0 5:2 6:3 5:2*1 5:1 6:2 5:1*1 5:0 6:1 5:0*1 6:0 6:2 6:3 5:0 5:2 6:3 5:2 4:2 4:0 5:2 6:3 5:2 4:0*2', { bpm: 150, drums: 'metal' }),
  }),
  ladder({
    id: 'blues-shuffle', group: 'riffs', icon: 'bar', start: 60, goal: 140, hear: 150, after: 'blues',
    chart: riff(bluesShuffle([[5, 4], [4, 3], [5, 4], [6, 5]]), { bpm: 140, tone: 'crunch' }),
  }),
  {
    id: 'strum', type: 'band', group: 'riffs', icon: 'drums', minutes: 4,
    measure: { unit: 'pct', start: 60, goal: 95 },
  },
]

export const exercise = (id: string) => EXERCISES.find((e) => e.id === id)
/** Where the history is kept: the exercise and, if there is one, the variant. */
export const drillKey = (id: string, variant?: string) => (variant ? `${id}:${variant}` : id)
export const chartOf = (e: LadderExercise, variant?: string): Chart => (e.variants?.find((v) => v.id === variant) ?? e.variants?.[0])?.chart ?? e.chart!

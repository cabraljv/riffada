import type { Notation } from '../../music/theory'

const ordinal = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`
const FINGERS = ['', 'index', 'middle', 'ring', 'pinky']

/** Notes, chords, strings and scales, as a guitar player says them. */
export const music = {
  /** How chord symbols are written: Fmaj7 here, F7M in Brazil. */
  notation: 'international' as Notation,
  /** The twelve notes by their full name, to be read aloud, starting at C. */
  notes: ['C', 'C sharp', 'D', 'E flat', 'E', 'F', 'F sharp', 'G', 'G sharp', 'A', 'B flat', 'B'],
  /** The seven letters by the name people sing. */
  letters: { C: 'C', D: 'D', E: 'E', F: 'F', G: 'G', A: 'A', B: 'B' } as Record<string, string>,
  sharp: 'sharp',
  flat: 'flat',
  /** Open strings in standard tuning, from the 6th to the 1st. */
  openStrings: ['low E', 'A', 'D', 'G', 'B', 'high E'],
  ordinal,
  string: (n: number) => `${ordinal(n)} string`,
  /** "the 6th and 5th strings" */
  strings: (list: number[]) => `${list.map(ordinal).join(list.length > 2 ? ', ' : ' and ').replace(/, ([^,]*)$/, ' and $1')} ${list.length > 1 ? 'strings' : 'string'}`,
  fret: (n: number) => `fret ${n}`,
  openString: 'open',
  mutedString: 'muted',
  qualities: {
    maj: 'major', m: 'minor', '7': 'seventh', m7: 'minor seventh', maj7: 'major seventh', '5': 'power chord', sus4: 'suspended fourth', sus2: 'suspended second',
    add9: 'added ninth', '6': 'sixth', m6: 'minor sixth', mM7: 'minor major seventh', dim7: 'diminished seventh', m7b5: 'half-diminished', aug: 'augmented',
  },
  overBass: (chord: string, bass: string) => `${chord} over ${bass}`,
  fingers: FINGERS,
  fingerBarre: (finger: number, fret: number, from: number, to: number) => `Lay your ${FINGERS[finger]} finger across fret ${fret}, from the ${ordinal(from)} to the ${ordinal(to)} string`,
  fingerOn: (finger: number, strings: number[], fret: number) => `${FINGERS[finger][0].toUpperCase()}${FINGERS[finger].slice(1)} finger on the ${strings.map(ordinal).join(' and ')} ${strings.length > 1 ? 'strings' : 'string'}, fret ${fret}`,
  tunings: {
    standard: 'Standard tuning',
    /** How far the whole guitar is from standard, in semitones. */
    shifted: { [-1]: 'Half step down', [-2]: 'Whole step down', [-3]: 'One and a half steps down', [-4]: 'Two steps down', 1: 'Half step up', 2: 'Whole step up' } as Record<number, string>,
    drop: (note: string) => `Drop ${note}`,
  },
  strums: {
    whole: 'One per bar', down4: 'Four downstrokes', down8: 'Punk, eight downstrokes', classic: 'Classic rock strum', upDown: 'Down and up nonstop',
    breath: 'Strum with a breath', gallop: 'Gallop', six: 'Ballad in six', waltz: 'Three downstrokes',
  },
  scales: {
    major: { name: 'Major', mood: 'Open and bright. The ruler everything else is measured with.' },
    minor: { name: 'Natural minor', mood: 'Dark. Home of heavy rock and sad ballads.' },
    'penta-major': { name: 'Major pentatonic', mood: 'The major scale without the two notes that clash. Country, soul and choruses.' },
    'penta-minor': { name: 'Minor pentatonic', mood: 'Five notes that always work. Almost every rock solo.' },
    blues: { name: 'Blues', mood: 'The minor pentatonic with a "dirty" note in the middle.' },
    harmonic: { name: 'Harmonic minor', mood: 'Has a leap of 3 near the end. A neoclassical, Middle Eastern sound.' },
    melodic: { name: 'Melodic minor', mood: 'Starts sad and ends almost major. Jazz and progressive metal.' },
    dorian: { name: 'Dorian', mood: 'Minor with a ray of sun. Classic rock and funk.' },
    phrygian: { name: 'Phrygian', mood: 'Starts with a half step. Tense, flamenco and thrash metal.' },
    lydian: { name: 'Lydian', mood: 'Major and floating. Space movie soundtracks.' },
    mixolydian: { name: 'Mixolydian', mood: 'Major with an attitude. Hard rock and blues rock.' },
    locrian: { name: 'Locrian', mood: 'Unstable, never rests. Extreme metal.' },
  },
  /** Distances by number of semitones, from 0 to 12. */
  intervals: ['unison', 'minor second', 'major second', 'minor third', 'major third', 'perfect fourth', 'tritone', 'perfect fifth', 'minor sixth', 'major sixth', 'minor seventh', 'major seventh', 'octave'],
  /** The same black key by its two names. */
  eitherName: (sharp: string, flat: string) => `${sharp} or ${flat}`,
  /** How long a note lasts, as written on paper. */
  noteValues: {
    whole: { one: 'whole note', many: 'whole notes' },
    half: { one: 'half note', many: 'half notes' },
    quarter: { one: 'quarter note', many: 'quarter notes' },
    eighth: { one: 'eighth note', many: 'eighth notes' },
    sixteenth: { one: 'sixteenth note', many: 'sixteenth notes' },
  },
  /** Groups of the chord library. */
  library: { first: 'First chords', power: 'Power chords', color: 'Easy colors', barre: 'Barre chords' },
  /** Name of a tab with no title in the pasted sheet. */
  untitledTab: 'Tab',
}

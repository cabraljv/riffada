import { plural } from '../../shape'
import { music } from '../music'

export const keys = {
  name: 'Keys', objective: 'What it means for a song to be "in G", and how to change that.',
  lessons: {
    't-fifths': {
      title: 'Circle of fifths', summary: 'The map of every key, 7 at a time',
      cards: {
        first: {
          title: 'Seven at a time',
          text: [
            'Start at C and add 7: G. Add 7 more: D. 7 more: A. You go through all twelve notes before you get back, because 7 and 12 have no common divisor.',
            'Each step to the right adds one sharp to the scale. To the left, one flat.',
          ],
          listen: ['7 at a time: all twelve', '3 at a time: only four', '4 at a time: only three'],
        },
        second: {
          title: 'Counting sharps and flats',
          text: [
            'C has none. G has 1 sharp, D has 2, A has 3. On the other side, F has 1 flat, B♭ has 2, E♭ has 3.',
            'And a surprise: seven notes in a row on the circle, F C G D A E B, are exactly the C major scale.',
          ],
        },
      },
      questions: {
        accidentals: {
          ask: (key: string) => `How many sharps or flats does ${key} major have?`,
          /** Above zero, sharps. Below zero, flats. */
          count: (n: number) => (n > 0 ? plural(n, 'sharp', 'sharps') : plural(-n, 'flat', 'flats')),
          explain: (key: string, steps: number, notes: string) => `${key} is ${plural(steps, 'step', 'steps')} away from C on the circle: ${notes}.`,
        },
        'fifth-above': {
          ask: (from: string) => `Mark the fifth above ${from}`,
          explain: (from: string, to: string) => `${from} plus 7 half steps is ${to}.`,
        },
        'why-twelve': {
          ask: 'Why does going 7 at a time pass through all twelve notes?',
          right: 'Because 7 and 12 have no common divisor',
          wrong: ['Because 7 is odd', 'Because there are 7 white keys', 'Because 7 is more than half of 12'],
          explain: 'Going 3 at a time you only visit 4 notes, because 3 divides 12. 7 does not divide 12 or share a divisor with it, so it only comes back after all twelve.',
        },
        sequence: {
          ask: (from: string) => `Continue the circle of fifths from ${from}`,
          explain: (notes: string) => `Always 7 more: ${notes}.`,
        },
      },
    },
    't-degrees': {
      title: 'Degrees', summary: 'Home, tension and the way back',
      cards: {
        first: {
          title: 'Numbers instead of names',
          text: [
            'Number the notes of the scale from I to VII. The I is home. The V is the tension that wants to go back home. The IV is a walk outside.',
            'When you think in degrees, a song becomes a recipe: I V vi IV is the same in any key.',
          ],
          listen: ['I IV V I in C', 'I V vi IV in G', 'I V vi IV in C'],
        },
      },
      questions: {
        'note-name': { ask: (n: number, degree: string, key: string) => `What is the ${music.ordinal(n)} note (degree ${degree}) of ${key} major?` },
        'play-fifth': {
          ask: (key: string) => `Play degree V of ${key} major`,
          explain: (note: string) => `Degree V is 7 half steps up: ${note}.`,
        },
        'hear-cadence': {
          ask: 'Does this sequence end at home or hang in the air?', home: 'It ends at home', open: 'It hangs in the air',
          explainHome: 'The last chord is the I: it rests.', explainOpen: 'It stopped on the V: your ear asks for the way back.',
        },
      },
    },
    't-transpose': {
      title: 'Changing keys', summary: 'Adding the same number to everything',
      cards: {
        first: {
          title: 'Just one sum',
          text: [
            'Transposing is adding the same distance to every note. From C to D is 2: so C F G becomes D G A.',
            'The distances between the chords do not change, so it is still the same song. That is what the key button does on the song page.',
            'A capo is the same math on the guitar: on fret 2, everything sounds 2 half steps higher.',
          ],
        },
      },
      questions: {
        sequence: {
          ask: (chords: string, from: string, to: string) => `Move ${chords} from ${from} to ${to}`,
          explain: (n: number, chords: string) => `Add ${plural(n, 'half step', 'half steps')} to each one: ${chords}.`,
        },
        capo: {
          ask: (fret: number, shape: string) => `Capo on fret ${fret}, ${shape} shape. Which chord do you hear?`,
          explain: (shape: string, fret: number, chord: string) => `${shape} plus ${fret} is ${chord}.`,
        },
        semitones: {
          ask: (from: string, to: string) => `To go from ${from} up to ${to}, how many half steps do you add?`,
          explain: (a: number, b: number, n: number) => `On the clock, from ${a} to ${b} is ${n}.`,
        },
      },
    },
  },
}

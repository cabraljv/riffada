import { plural, tex } from '../../shape'
import { music } from '../music'

export const scales = {
  name: 'Scales', objective: 'Picking some of the twelve notes. The choice is the mood of the song.',
  lessons: {
    't-major': {
      title: 'Major scale', summary: 'The 2 2 1 2 2 2 1 recipe',
      cards: {
        first: {
          title: 'A recipe of steps',
          text: [
            'Start on any note and go: whole, whole, half, whole, whole, whole, half. In numbers: 2 2 1 2 2 2 1.',
            tex`$$2 + 2 + 1 + 2 + 2 + 2 + 1 = \dest{12}$$ It has to add up to 12, or you do not make it back home.`,
          ],
        },
        second: {
          title: 'Each letter once',
          text: ['In F major the fourth note is B flat, not A sharp, even though it is the same key on the piano. The rule is to use each letter only once: F G A B♭ C D E.'],
          listen: ['Just the 4th note: B♭', 'If it were B natural'],
        },
      },
      questions: {
        play: {
          ask: (key: string) => `Play the ${key} major scale, in order, starting on ${key}`,
          explain: (notes: string) => `${notes}. The steps are 2 2 1 2 2 2 1.`,
        },
        recipe: { ask: 'Build the recipe of the major scale', tone: 'whole', semitone: 'half', explain: 'Whole, whole, half, whole, whole, whole, half.' },
        'missing-note': {
          ask: (key: string, notes: string) => `Which note is missing from ${key} major? ${notes}`,
          explain: (from: string, steps: number, to: string) => `From ${from} to the next one is ${plural(steps, 'half step', 'half steps')}: ${to}.`,
        },
        spelling: { ask: (key: string) => `Which is the right spelling of ${key} major?`, explain: 'Each letter shows up once, with no repeats and no gaps.' },
      },
    },
    't-minor': {
      title: 'Minor scale', summary: 'The same notes, another home',
      cards: {
        first: {
          title: 'The minor recipe',
          text: ['Now the steps are 2 1 2 2 1 2 2. The half step comes early, between the second and third notes, and that is what makes it dark.'],
          listen: ['Minor gallop'],
        },
        second: {
          title: 'The relative minor',
          text: [
            'A minor uses exactly the notes of C major. The only thing that changes is which note is home.',
            'Every major key has a minor one hidden three half steps below. C is 0, and 0 − 3 = −3, which on the clock is 9: A.',
          ],
        },
      },
      questions: {
        relative: {
          ask: (key: string) => `What is the relative minor of ${key} major?`,
          explain: (key: string, minor: string) => `Three half steps below ${key}: ${minor} minor. It is also the sixth note of the scale.`,
        },
        play: {
          ask: (key: string) => `Play the ${key} minor scale, in order`,
          explain: (notes: string, major: string) => `${notes}. The same notes as ${major} major.`,
        },
        recipe: { ask: 'Build the recipe of the natural minor scale', tone: 'whole', semitone: 'half', explain: 'Whole, half, whole, whole, half, whole, whole.' },
        listen: {
          ask: 'Listen to the scale. Is it major or minor?', major: 'Major', minor: 'Minor',
          explainMajor: 'The third note is 4 half steps above the first.', explainMinor: 'The third note is only 3 half steps above the first.',
        },
      },
    },
    't-penta': {
      title: 'Pentatonics', summary: 'Drop two notes and you can hardly go wrong',
      cards: {
        first: {
          title: 'Subtracting the clash',
          text: [
            'In the major scale, the two half steps are where notes rub against each other. Take one note out of each pair, the 4th and the 7th, and the five that are left all get along.',
            'The major pentatonic is 2 2 3 2 3. Start on the sixth note of the scale and the same five become the minor pentatonic: 3 2 2 3 2.',
          ],
          listen: ['The five notes starting on A', 'Rock lick in A'],
        },
        second: {
          title: 'Black on white',
          text: [
            'The five black keys of the piano make a pentatonic: G♭ major, or E♭ minor. Improvise on the black keys only and everything sounds good.',
            tex`$$7 + 5 = \dest{12}$$ Five is what seven is missing: take the C major scale off the clock and a pentatonic is left.`,
          ],
        },
      },
      questions: {
        'major-clock': {
          ask: (key: string) => `Mark the five notes of the ${key} major pentatonic`,
          explain: (notes: string) => `${notes}: the major scale without the 4th and the 7th.`,
        },
        'minor-play': {
          ask: (key: string) => `Play the ${key} minor pentatonic, in order`,
          explain: (notes: string) => `${notes}. Steps 3 2 2 3 2.`,
        },
        'dropped-notes': {
          ask: 'Which notes leave the major scale to make it pentatonic?',
          right: 'The 4th and the 7th', wrong: ['The 2nd and the 5th', 'The 3rd and the 6th', 'The 1st and the 5th'],
          explain: 'They are the two that sit a half step from a neighbor.',
        },
        recipe: {
          ask: (steps: string) => `Complete the recipe of the minor pentatonic: ${steps}`,
          explain: (sum: string) => `It has to add up to 12: ${sum}.`,
        },
      },
    },
    't-modes': {
      title: 'Modes', summary: 'Turning the scale like a steering wheel',
      cards: {
        first: {
          title: 'Rotation',
          text: [
            'Take 2 2 1 2 2 2 1 and send the first number to the end: 2 1 2 2 2 1 2. Dorian is born. Turn it again and you get Phrygian.',
            'There are seven numbers, so there are seven rotations, and each one is a mode. The notes do not change, only which one is home.',
          ],
        },
        second: {
          title: 'The mood of each one',
          text: ['Ionian is the major scale itself. Dorian is a hopeful minor. Phrygian starts with a half step and sounds threatening, a thrash favorite. Lydian floats. Mixolydian is rock and blues. Aeolian is the natural minor. Locrian never rests.'],
          listen: ['Phrygian riff', 'Dorian lick', 'Mixolydian riff', 'Lydian lick'],
        },
      },
      questions: {
        steps: {
          /** In the order of the rotations of the major scale. */
          names: ['Ionian', 'Dorian', 'Phrygian', 'Lydian', 'Mixolydian', 'Aeolian', 'Locrian'],
          ask: (steps: string) => `Which mode has the steps ${steps}?`,
          explain: (n: number, mode: string) => `It is the major scale starting on the ${music.ordinal(n)} note: ${mode}.`,
        },
        rotate: {
          ask: (n: number) => `Turn 2 2 1 2 2 2 1 to the left by ${plural(n, 'position', 'positions')}`,
          explain: (n: number, steps: string) => `The first ${n === 1 ? 'number goes' : `${n} numbers go`} to the end: ${steps}.`,
        },
        listen: {
          ask: 'Which of these scales is playing?',
          explain: {
            phrygian: 'It starts with a half step, already tense.', lydian: 'The fourth note is higher than in the major scale: it floats.',
            major: '2 2 1 at the start: the scale you know.', minor: '2 1 2 at the start: sad, with no extra tension.',
          },
        },
      },
    },
  },
}

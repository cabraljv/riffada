import { plural, tex } from '../../shape'
import { music } from '../music'

const halfSteps = (n: number) => plural(n, 'half step', 'half steps')

export const distances = {
  name: 'Distances', objective: 'Measuring the space between two notes. Everything else is made of it.',
  lessons: {
    't-steps': {
      title: 'Whole and half steps', summary: 'The smallest distance and its double',
      cards: {
        first: {
          title: 'Counting steps',
          text: [
            'A half step takes you to the very next key, white or black. A whole step is two half steps.',
            'From C to D is a whole step, because there is a black key in between. From E to F is only a half step.',
            'On guitar it is even simpler: one fret is one half step.',
          ],
          listen: ['Half step', 'Whole step'],
        },
        second: {
          title: 'Measure with your finger',
          text: [
            'The next fret over is a half step. Skip one and you moved a whole step. That is true on any string, anywhere on the neck.',
            'Heavy riffs love the half step: it squeezes. The whole step breathes. Compare the two.',
          ],
          listen: ['Half step riff', 'Whole step riff'],
        },
      },
      questions: {
        'up-semitones': {
          ask: (n: number, from: string) => `Go up ${halfSteps(n)} from ${from}`,
          explain: (n: number, from: string, to: string) => `${from} plus ${n} is ${to}.`,
        },
        'down-tones': {
          ask: (n: number, from: string) => `Go down ${plural(n, 'whole step', 'whole steps')} from ${from}`,
          explain: (n: number, to: string) => `${plural(n, 'whole step is', 'whole steps are')} ${2 * n} half steps: you land on ${to}.`,
        },
        naturals: {
          ask: (from: string, to: string) => `How far is it from ${from} up to ${to}?`,
          semitone: 'A half step', tone: 'A whole step', toneAndHalf: 'A step and a half',
          explainSemitone: 'There is no black key between them.', explainTone: 'There is a black key in the middle, so it is two half steps.',
        },
        'hear-tone': {
          ask: 'Listen. Is it a half step or a whole step?', semitone: 'Half step', tone: 'Whole step',
          explainSemitone: 'Very tight, like the theme from Jaws.', explainTone: 'A roomier step, like the start of the major scale.',
        },
      },
    },
    't-clock': {
      title: 'The twelve-hour clock', summary: 'Adding notes is adding hours',
      cards: {
        first: {
          title: 'After 11 comes 0',
          text: [
            'Give each note a number: C is 0, C♯ is 1, all the way to B, which is 11. After 11 you are back at 0, like on a clock.',
            'Going up a distance is adding. Went past 12? Subtract 12. From A, which is 9, go up a fifth, which is 7:',
            tex`$$9 + 7 = 16 \\ 16 - 12 = \dest{4}$$ And 4 is E.`,
            'In math this is called arithmetic modulo 12.',
          ],
        },
      },
      questions: {
        sum: {
          ask: (a: number, b: number) => `What is ${a} + ${b} on the 12-note clock?`,
          explainAround: (a: number, b: number) => tex`$${a} + ${b} = ${a + b}$, and $${a + b} - 12 = \dest{${a + b - 12}}$.`,
          explainFits: (a: number, b: number) => tex`$${a} + ${b} = \dest{${a + b}}$, which still fits on the clock.`,
        },
        mark: {
          ask: (n: number, from: string) => `Mark the note ${n} half steps above ${from}`,
          explainAround: (a: number, n: number, to: string) => tex`$${a} + ${n} = ${a + n}$, and $${a + n} - 12 = \dest{${a + n - 12}}$: ${to}.`,
          explainFits: (a: number, n: number, to: string) => tex`$${a} + ${n} = ${a + n}$: ${to}.`,
        },
        orbit: {
          ask: (k: number) => `Jumping ${k} at a time around the clock, how many different notes do you visit before you are back at the start?`,
          explain: (k: 2 | 3 | 4 | 6, visits: number) =>
            tex`$\frac{12}{${k}} = \dest{${visits}}$. ${{ 2: 'That is the whole tone scale.', 3: 'Those are the notes of the diminished seventh chord.', 4: 'Those are the notes of the augmented chord.', 6: 'Just the tritone: half the clock.' }[k]}`,
        },
        distance: {
          ask: (from: string, a: number, to: string, b: number) => `How many half steps going up from ${from} (${a}) to ${to} (${b})?`,
          explain: (a: number, b: number) => `${b} − ${a} = ${b - a}.`,
          explainNegative: (a: number, b: number) => `${b} − ${a} is negative, so add 12: ${b + 12} − ${a} = ${b + 12 - a}.`,
        },
      },
    },
    't-intervals': {
      title: 'Intervals', summary: 'The name and the character of each distance',
      cards: {
        first: {
          title: 'Distances with names',
          text: [
            '3 half steps is a minor third, 4 is a major third. 5 is a fourth, 7 is a fifth, 12 is an octave.',
            'Each one has a personality: the fifth is solid, the major third is happy, the minor third is sad and the tritone, with 6, is unsettling.',
          ],
        },
        second: {
          title: 'Why the fifth sounds so solid',
          text: [
            'When two notes vibrate in a simple ratio, their waves fit together. The fifth is almost 3 to 2: for every three vibrations of one note, the other makes two.',
            tex`$$2^{\frac{7}{12}} \approx \dest{1.498} \approx \frac{3}{2}$$ The fifth, seven steps up: right next to 3 to 2.`,
            tex`$$2^{\frac{6}{12}} = \sqrt{2} \approx 1.414$$ The tritone, six steps up: it fits nothing.`,
            'That is why a power chord, just the root and the fifth, can take distortion.',
          ],
        },
      },
      questions: {
        name: {
          ask: (n: number) => `What do you call a distance of ${halfSteps(n)}?`,
          explain: (n: number, interval: string) => `${plural(n, 'half step is', 'half steps make')} a ${interval}.`,
        },
        semitones: {
          ask: (interval: string) => `How many half steps are in a ${interval}?`,
          explain: (interval: string, n: number) => `A ${interval} has ${n} half steps.`,
        },
        play: {
          ask: (interval: string, from: string) => `Play the ${interval} above ${from}`,
          explain: (n: number, from: string, to: string) => `${n} half steps above ${from} is ${to}.`,
        },
        listen: { ask: 'Which interval is this?', explain: (n: number, interval: string) => `It is ${n} half steps: ${interval}.` },
      },
    },
    't-harmonics': {
      title: 'Harmonics', summary: 'The chord hidden inside every note',
      cards: {
        first: {
          title: 'One note is a whole family',
          text: [
            'A string vibrates as a whole, but also in halves, in thirds, in quarters, all at once. Each part adds a higher sound on top of the full string. Those are the harmonics.',
            'The math is multiplying. Harmonic number $n$ vibrates $n$ times faster than the full string:',
            tex`$$f_n = n \times 110\,\text{ Hz}$$ The 1st is the note itself, 110. Then come 220, 330, 440. Tap each number and listen.`,
          ],
        },
        second: {
          title: 'A free chord',
          text: [
            'From the 2nd to the 6th harmonic of a C you get C, G, C, E, G. That is a C major chord, inside a single note.',
            'Each instrument brings out some harmonics and hides others. That mix is the tone: it is why a flute and a guitar sound different playing the same note.',
          ],
          listen: ['From the 1st to the 6th in C', 'One on top of the other'],
        },
        third: {
          title: 'The secret of the power chord',
          text: [
            'Distortion invents new sounds, from the sum and the difference of the frequencies that go in. A root at 100 Hz with a fifth at 150:',
            tex`$$150 - 100 = \dest{50}$$ The same root, an octave lower. The chord gets fatter without getting muddy.`,
            tex`$$125 - 100 = 25$$ With the major third you get a sound that does not fit. That is why full chords turn to mush under heavy distortion.`,
          ],
        },
      },
      questions: {
        frequency: {
          ask: (f: number, k: number) => `A string vibrates at ${f} Hz. How many hertz is the ${music.ordinal(k)} harmonic?`,
          explain: (f: number, k: number) => tex`Just multiply: $${f} \times ${k} = \dest{${f * k}}$.`,
        },
        note: {
          ask: (k: number, of: string) => `Which note is the ${music.ordinal(k)} harmonic of ${of}?`,
          explain: (k: 3 | 5 | 6, to: string) =>
            `${{ 3: 'Three times the frequency is an octave plus a fifth', 5: 'Five times the frequency is two octaves plus a major third', 6: 'Six times is double three: the same fifth, an octave higher' }[k]}. That gives ${to}.`,
        },
        multiple: {
          ask: (f: number) => `Which of these frequencies is a harmonic of ${f} Hz?`,
          explain: (f: number, k: number) => tex`A harmonic is a whole multiple: $\frac{${f * k}}{${f}} = \dest{${k}}$. The other divisions do not come out even.`,
        },
        difference: {
          ask: (root: number, fifth: number) => `Power chord with distortion: the root at ${root} Hz and the fifth at ${fifth} Hz. What frequency comes from the difference?`,
          explain: (root: number, fifth: number) => tex`$${fifth} - ${root} = \dest{${fifth - root}}$, half of the root: the same note, an octave lower.`,
        },
        'why-fifth': {
          ask: 'Why does a power chord sound solid with distortion?',
          right: 'Because the sounds distortion creates land on top of the root',
          wrong: ['Because it only has low notes', 'Because the fifth has no harmonics', 'Because distortion erases the third'],
          explain: 'The sum and the difference of the root and the fifth reinforce the chord itself. With the third, they land in places that get in the way.',
          names: ['with the fifth', 'with the third'],
        },
      },
    },
  },
}

import { tex } from '../../shape'

export const notes = {
  name: 'Notes', objective: 'The twelve sounds that exist, and what makes one higher than another.',
  lessons: {
    't-twelve': {
      title: 'Twelve sounds', summary: 'Seven letters and five neighbors',
      cards: {
        first: {
          title: 'There are only twelve',
          text: [
            'C, D, E, F, G, A, B. Those are the white keys. If you ever sang do, re, mi, it is the same seven, starting at C.',
            'Five black keys live in between. Going up one key you add ♯ (sharp), going down you add ♭ (flat). The same sound can have two names: C♯ and D♭ are the same key.',
          ],
          listen: ['The seven white keys', 'All twelve, one by one', 'C♯ going up, D♭ coming down'],
        },
        second: {
          title: 'Where the black key is missing',
          text: [
            'There is no black key between E and F. None between B and C either. Those pairs are already right next to each other.',
            'Remember this uneven spot: it is what gives scales their shape.',
          ],
          listen: ['E and F, side by side', 'B and C, side by side', 'C and D, with the black key between', 'E and F in a riff'],
        },
      },
      questions: {
        key: { ask: (note: string) => `Play the note ${note}`, explain: (note: string) => `${note} is right there.` },
        enharmonic: {
          ask: (sharp: string) => `What is the other name for ${sharp}?`,
          explain: (sharp: string, below: string, flat: string, above: string) => `${sharp} is one key above ${below}, and ${flat} is one key below ${above}. It is the same key.`,
        },
        'no-black-key': {
          ask: 'Which two notes have no black key between them?',
          right: ['E and F', 'B and C'], wrong: ['C and D', 'F and G', 'A and B', 'D and E', 'G and A'],
          explain: 'E and F, and B and C, are already neighbors: nothing fits in between.',
        },
        letter: {
          /** The seven notes as people sing them, from C. */
          names: ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Ti'],
          ask: (name: string) => `In do, re, mi, which letter is ${name}?`,
          explain: 'Do is C, Re is D, Mi is E. After G the letters start over: La is A and Ti is B.',
        },
      },
    },
    't-octave': {
      title: 'Sound is a number', summary: 'Frequency, octaves and the twelfth root of two',
      cards: {
        first: {
          title: 'Higher means faster',
          text: [
            'A note is something vibrating many times per second. That count is the frequency, in hertz. The A of a tuning fork vibrates 440 times.',
            'Double the frequency and you hear the same note, only higher. That is an octave: 220, 440, 880.',
          ],
          listen: ['A 220 and A 440'],
        },
        second: {
          title: 'Twelve equal steps',
          text: [
            'The octave is split into twelve steps, and each one multiplies the frequency by the same number. After all twelve, it has to double:',
            tex`$$x^{12} = 2 \\ x = \sqrt[12]{2} \approx \dest{1.0595}$$`,
            'To find any note, start at A, 440 Hz, and go up $n$ steps:',
            tex`$$f = 440 \times 2^{\frac{n}{12}}$$ Three steps up, $n = 3$, gives 523 Hz: that is C.`,
          ],
        },
      },
      questions: {
        'octave-hz': {
          askUp: (f: number) => `A note vibrates at ${f} Hz. How many hertz is the octave above?`,
          askDown: (f: number) => `A note vibrates at ${f} Hz. How many hertz is the octave below?`,
          explainUp: (f: number, to: number) => tex`An octave up doubles: $${f} \times 2 = \dest{${to}}$.`,
          explainDown: (f: number, to: number) => tex`An octave down divides by two: $\frac{${f}}{2} = \dest{${to}}$.`,
        },
        'up-octaves': {
          ask: (octaves: number) => `Starting at 110 Hz, how many hertz after going up ${octaves} octaves?`,
          explain: (octaves: number, to: number) => tex`Each octave doubles: $110 \times 2^{${octaves}} = \dest{${to}}$.`,
        },
        'twelfth-root': {
          ask: 'Why does each half step multiply the frequency by about 1.0595?',
          right: 'Because multiplying by it twelve times gives 2',
          wrong: ['Because 1.0595 × 12 is 440', 'Because it is half of a whole step', 'Because it was measured on the first piano'],
          explain: tex`Multiplied by itself twelve times, it gives exactly one octave: $1.0595^{12} \approx \dest{2}$.`,
        },
        'hear-higher': {
          ask: 'Listen to the two notes. Is the second one higher or lower?', higher: 'Higher', lower: 'Lower', same: 'The same',
          explainHigher: 'The second one vibrates faster.', explainLower: 'The second one vibrates slower.',
        },
        'hear-octave': {
          ask: 'Is this an octave?', yes: 'Yes, it is the same note', no: 'No',
          explainYes: 'The two blend into one: the higher note vibrates exactly twice as fast.',
          explainNo: (semitones: number) => `This is ${semitones} half steps, and an octave has 12.`,
        },
      },
    },
  },
}

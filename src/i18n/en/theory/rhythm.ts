import { plural, tex } from '../../shape'

/** Where eighth note `p` (counting from zero) lands in a bar of 4. */
const spot = (p: number) => (p % 2 ? `On the "and" of ${(p + 1) / 2}` : `On beat ${p / 2 + 1}`)
const spotInside = (p: number) => spot(p).replace('On', 'on')

export const rhythm = {
  name: 'Rhythm', objective: 'Split time into pieces that add up.',
  lessons: {
    't-note-values': {
      title: 'Note values and bars', summary: 'Fractions that add up to four',
      cards: {
        first: {
          title: 'Each value is half of the one before',
          text: [
            'A whole note lasts 4 beats, a half note 2, a quarter note 1, an eighth note ½ and a sixteenth note ¼.',
            'A 4/4 bar is a box that holds 4 beats. Any combination works, as long as it adds up.',
          ],
        },
        second: {
          title: 'The dot',
          text: [
            'A dot next to a note adds half of its value.',
            tex`$$2 + 1 = \dest{3}$$ Dotted half note: three beats.`,
            tex`$$1 + \frac{1}{2} = \dest{1\frac{1}{2}}$$ Dotted quarter note: a beat and a half.`,
          ],
        },
      },
      questions: {
        complete: { ask: 'Fill the 4-beat bar', explain: (had: string, missing: string) => `There was already ${had}, so ${missing} was missing.` },
        'how-many-fit': {
          ask: (small: string, big: string) => `How many ${small} fit in a ${big}?`,
          explain: (big: string, small: string, n: number) => `${big} divided by ${small} is ${n}.`,
        },
        dotted: {
          ask: (value: string) => `How long is a dotted ${value}?`,
          /** `text` is the number already written, like 1½. */
          beats: (n: number, text: string) => (n > 1 ? `${text} beats` : n === 1 ? `${text} beat` : `${text} of a beat`),
          explain: (value: string, half: string) => `${value} plus half of that, ${half}.`,
        },
      },
    },
    't-bpm': {
      title: 'The math of tempo', summary: 'From beats per minute to milliseconds',
      cards: {
        first: {
          title: '60,000 divided by the bpm',
          text: [
            'A minute has 60,000 milliseconds. Divide by the bpm and you know how long each beat lasts. At 120 bpm:',
            tex`$$\frac{60,000}{120} = \dest{500}\,\text{ ms}$$ An eighth note lasts half of that: 250 ms.`,
            'Use it to set your delay time, and to understand why 10 more bpm feel so heavy on your hands.',
          ],
        },
      },
      questions: {
        beat: {
          ask: (bpm: number) => `At ${bpm} bpm, how many milliseconds does one beat last?`,
          explain: (bpm: number, ms: number) => tex`$\frac{60,000}{${bpm}} = \dest{${ms}}$.`,
        },
        eighth: {
          ask: (bpm: number) => `At ${bpm} bpm, how many milliseconds does an eighth note last?`,
          explain: (beat: number, eighth: number) => `The beat lasts ${beat}, and an eighth note is half of it: ${eighth}.`,
        },
        bars: {
          ask: (minutes: number, bpm: number) => `How many 4-beat bars fit in ${plural(minutes, 'minute', 'minutes')} at ${bpm} bpm?`,
          explain: (beats: number, bars: number) => tex`That is ${beats} beats in groups of 4: $\frac{${beats}}{4} = \dest{${bars}}$.`,
        },
      },
    },
    't-triplets': {
      title: 'Triplets and 6/8', summary: 'When the beat splits in three',
      cards: {
        first: {
          title: 'Three in the place of two',
          text: [
            'A beat usually splits in 2 or in 4. In a triplet it splits into 3 equal parts, and each one lasts ⅓ of a beat.',
            'To feel it, tap your foot and say trip-o-let on every beat, one syllable per note.',
          ],
          rows: ['Eighth notes, 2 per beat', 'Triplets, 3 per beat'],
        },
        second: {
          title: 'Compound meter',
          text: [
            'When the whole song moves in threes, it is written in 6/8 or 12/8: six or twelve eighth notes, in groups of 3. Your foot taps once per group, 2 times in 6/8 and 4 in 12/8.',
            '3/4 and 6/8 have the same six eighth notes. In 3/4 they move in twos, in 6/8 in threes. It is the difference between a waltz and The House of the Rising Sun.',
          ],
        },
      },
      questions: {
        'how-many': {
          ask: (beats: number) => `How many triplet notes fit in ${beats} beats?`,
          explain: (beats: number, total: number) => tex`There are 3 per beat: $${beats} \times 3 = \dest{${total}}$.`,
        },
        'foot-on-floor': {
          ask: (eighths: number) => `In a bar of ${eighths}/8, in groups of 3, how many times does your foot tap?`,
          explain: (eighths: number, taps: number) => tex`${eighths} eighth notes in groups of 3: $\frac{${eighths}}{3} = \dest{${taps}}$.`,
        },
        complete: {
          ask: 'Fill the 6/8 bar, which holds six eighth notes',
          explain: (had: number, missing: number) =>
            `There ${had === 1 ? 'was' : 'were'} already ${plural(had, 'eighth note', 'eighth notes')}, so ${missing} ${missing === 1 ? 'was' : 'were'} missing. A quarter note is worth 2 eighth notes and a half note is worth 4.`,
        },
        duration: {
          ask: (bpm: number) => `At ${bpm} bpm, how many milliseconds does each triplet note last?`,
          explain: (bpm: number, beat: number, note: number) => tex`The beat lasts $\frac{60,000}{${bpm}} = ${beat}$. Split in three: $\frac{${beat}}{3} = \dest{${note}}$.`,
        },
        listen: {
          ask: 'The high note is the accent. How often does it come?',
          option: (n: number) => `Every ${n} notes`,
          explain: { 2: 'One strong and one weak: a simple split.', 3: 'One strong and two weak: that is the sway of 6/8.', 4: 'One strong and three weak: sixteenth notes in a regular bar.' },
        },
      },
    },
    't-syncopation': {
      title: 'Syncopation', summary: 'Accents where nobody expects them',
      cards: {
        first: {
          title: 'Strong and weak beats',
          text: [
            'In a bar of 4, beat 1 is the strongest and 3 comes right behind. 2 and 4 are weak, and the "ands" in between are weaker still.',
            'Syncopation is hitting a weak spot and holding it over the strong one. Your body waits for the beat, it comes early, and your head starts nodding on its own.',
          ],
          rows: ['Everything on the beat', 'The second hit comes early'],
        },
        second: {
          title: '3 + 3 + 2',
          text: [
            'A bar has eight eighth notes: 1 and 2 and 3 and 4 and. Group them 4 + 4 and the accent lands square, on 1 and 3. Group them 3 + 3 + 2 and it lands on 1, on the "and" of 2 and on 4.',
            tex`$$3 + 3 + 2 = 4 + 4 = \dest{8}$$ The total does not change, so the band ends together.`,
            'Plenty of rock riffs and a lot of Latin music live on this math.',
          ],
        },
        third: {
          title: 'The rock backbeat',
          text: [
            'In rock the snare hits on 2 and 4, right on the weak beats. That is called the backbeat.',
            'When you clap at a show, clap on 2 and 4.',
          ],
        },
      },
      questions: {
        where: {
          ask: (groups: string, accent: 2 | 3) => `Eight eighth notes in ${groups}. Where does the ${accent === 2 ? 'second' : 'third'} accent land?`,
          option: spot,
          explain: (before: number) => `${before} eighth notes go by before it, so it is number ${before + 1}: it lands ${spotInside(before)}.`,
        },
        counting: {
          ask: (n: number) => `Count 1 and 2 and 3 and 4 and. Where does eighth note number ${n} land?`,
          option: spot,
          explain: (n: number) => `Odd eighth notes land on the number, even ones land on the "and". Number ${n} lands ${spotInside(n - 1)}.`,
          names: ['1', '&', '2', '&', '3', '&', '4', '&'],
        },
        'close-bar': {
          ask: (total: number, eighths: boolean, accents: string) => `The bar has ${total} ${eighths ? 'eighth' : 'sixteenth'} notes. Complete the accents: ${accents}`,
          explain: (total: number, accents: string) => tex`It has to add up to ${total}: $${accents} = \dest{${total}}$.`,
        },
        snare: {
          ask: 'In the most common rock beat, which beats does the snare hit?',
          right: 'On 2 and 4', wrong: ['On 1 and 3', 'Only on 1', 'On all four'],
          explain: 'The kick takes care of 1 and 3, and the snare answers on 2 and 4. That is the backbeat.',
        },
        listen: {
          ask: 'The accent is the high note. How are the eight eighth notes grouped?',
          explainEven: 'Accents always the same distance apart: everything on the beat.',
          explainSyncopated: 'Two long groups and a short one: the last accent comes early.',
        },
      },
    },
    't-odd-meters': {
      title: 'Odd meters', summary: 'Adding 2s and 3s to get 5 or 7',
      cards: {
        first: {
          title: 'What the fraction says',
          text: [
            'The top number says how many notes fit in the bar. The bottom one says which note: 4 is a quarter note, 8 is an eighth note.',
            'So 5/4 is five quarter notes, and 7/8 is seven eighth notes. Money, by Pink Floyd, moves in 7. Take Five, a jazz classic, moves in 5.',
          ],
        },
        second: {
          title: 'Chunks of 2 and 3',
          text: [
            'Nobody counts to seven calmly. The trick is to break it into chunks:',
            tex`$$7 = 2 + 2 + \dest{3} \\ 5 = \dest{3} + 2$$ The chunk of 3 is the stumble you feel.`,
            'Listen and say it out loud: one-two, one-two, one-two-three.',
          ],
        },
        third: {
          title: 'Riffs that drift apart',
          text: [
            'A riff of 3 eighth notes over a bar of 8 starts in a different place every time. The two only start together again after 24 eighth notes, the least common multiple of 3 and 8.',
            'Progressive metal loves this math: the drums hold the 4 and the guitar turns on top.',
          ],
          rows: ['Riff of 3', 'Bar of 8'], shared: 'Both together',
        },
      },
      questions: {
        sixteenths: {
          ask: (signature: string) => `How many sixteenth notes fit in a bar of ${signature}?`,
          explain: (n: number, eighths: boolean, each: number, total: number) =>
            tex`That is ${n} ${eighths ? 'eighth' : 'quarter'} notes, each with ${each} sixteenth notes: $${n} \times ${each} = \dest{${total}}$.`,
        },
        complete: {
          ask: (signature: string) => `Fill the ${signature} bar`,
          explain: (signature: string, total: string, had: string, missing: string) => `${signature} adds up to ${total} quarter-note beats. There was already ${had}, so ${missing} was missing.`,
        },
        split: { ask: (total: number, chunks: string) => `Break ${total} into chunks of 2 and 3: ${chunks}` },
        meeting: {
          ask: (riff: number, bar: number) => `A riff of ${riff} eighth notes repeats over a bar of ${bar} eighth notes. After how many eighth notes do the two start together again?`,
          explain: (riff: number, bar: number, total: number) => `It is the least common multiple of ${riff} and ${bar}: ${total}. That is ${total / riff} laps of the riff and ${total / bar} bars.`,
        },
        listen: {
          ask: 'The high note marks the start of the bar. How many notes does it have?',
          explainFour: 'Four: the usual ground.', explain: (n: number) => `Count from one high note to the next: ${n}.`,
        },
      },
    },
  },
}

/** The start of tunes almost everybody knows, to give each leap an anchor. By number of half steps. */
const ANCHORS: Record<number, string> = {
  3: 'like the start of Greensleeves', 4: 'like the start of When the Saints Go Marching In', 5: 'like the start of Here Comes the Bride, by Wagner',
  7: 'like the start of Twinkle, Twinkle, Little Star', 12: 'the same note, only higher',
}

export const ear = {
  name: 'Ear', objective: 'Recognize by sound what you can already explain.',
  lessons: {
    't-hear-leaps': {
      title: 'Recognizing leaps', summary: 'Sing it, compare it and only then name it',
      cards: {
        first: {
          title: 'Sing before you answer',
          text: [
            'Listen, repeat it with your voice and only then name it. To sing it, your brain has to measure the distance, and that is exactly what you want to train.',
            'It does not have to be pretty. Humming is enough.',
          ],
          listen: ['Sing this', 'Now going down', 'A step and a leap'],
        },
        second: {
          title: 'Tunes to lean on',
          text: [
            'Tie each leap to the start of a tune you already know. Minor third: Greensleeves. Major third: When the Saints Go Marching In.',
            'Perfect fourth: Here Comes the Bride, by Wagner. Perfect fifth: Twinkle, Twinkle, Little Star, in the leap between the two "twinkles".',
          ],
          listen: ['Minor third: Greensleeves', 'Major third: When the Saints', 'Fourth: Here Comes the Bride', 'Fifth: Twinkle, Twinkle'],
        },
      },
      questions: {
        leap: { ask: 'Which leap is this, from low to high?', explain: (semitones: number) => `${semitones} half steps: ${ANCHORS[semitones]}.` },
        imitate: {
          ask: 'Listen to the three notes and play them back, starting with the marked one',
          explain: (notes: string) => `They were ${notes}. If you got stuck, sing the tune and look for one note at a time.`,
        },
        bigger: {
          ask: 'You will hear two leaps. Which one is bigger?', first: 'The first', second: 'The second',
          explain: (first: number, second: number) => `The first has ${first} ${first === 1 ? 'half step' : 'half steps'} and the second has ${second}.`,
        },
        contour: {
          ask: 'What shape does the melody make?', upUp: 'Up and up', downDown: 'Down and down', upDown: 'Up and down', downUp: 'Down and up',
          explain: 'Follow it with your hand in the air while you listen: it shows where the voice went.',
        },
      },
    },
    't-hear-chords': {
      title: 'Working out chords by ear', summary: 'First the bass, then major or minor',
      cards: {
        first: {
          title: 'Start with the bass',
          text: [
            'To work out a song, do not hunt for the whole chord. Sing the lowest note of each bar and find it on your guitar. It is almost always the root.',
            'Then decide just one thing: is it major or minor?',
          ],
        },
        second: {
          title: 'Find home',
          text: [
            'Home is the chord where the song could end. Find home and you have the key, and with it the seven chords that belong there.',
            'Try the I, the IV, the V and the vi first. In rock and pop they cover most songs.',
          ],
          listen: ['Where is home?'],
        },
      },
      questions: {
        'second-chord': {
          ask: (first: string) => `The first chord is ${first}. What is the second?`,
          explain: { 3: 'The bass went up 5 half steps: it is the IV.', 4: 'The bass went up 7 half steps: it is the V.', 5: 'The bass went up 9 half steps and the chord is minor: it is the vi.' },
        },
        intruder: {
          ask: 'Two chords are major and one is minor. Which one is minor?', options: ['The first', 'The second', 'The third'],
          explain: 'In the minor chord the middle note is a half step lower, and the sound closes up.',
        },
        bass: {
          ask: 'Play the bass of these three chords, in order, starting with the marked note',
          explain: (notes: string) => `The bass played ${notes}. Notice that it is the root of each chord.`,
        },
        loop: {
          ask: 'Which progression is playing?',
          /** By the degree of the second chord, counting from zero. */
          explain: {
            4: 'The second bass note jumped a long way up, to G, and the third chord is minor.', 5: 'The second chord is already minor: it is Am.',
            3: 'No minor chord, and the last one is the same as the first.',
          },
        },
      },
    },
  },
}

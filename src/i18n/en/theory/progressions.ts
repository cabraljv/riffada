import { tex } from '../../shape'

export const progressions = {
  name: 'Progressions', objective: 'How one chord pulls the next: leave home, build tension and come back.',
  lessons: {
    't-tension': {
      title: 'Tension and resolution', summary: 'Why the V7 wants to go home',
      cards: {
        first: {
          title: 'The magnet inside the V7',
          text: [
            'The seventh chord on the 5th degree is called the dominant. In the key of C it is G7: G B D F.',
            'Between B and F there are 6 half steps: the tritone, the most restless distance of all. The B goes up a half step and becomes C. The F goes down a half step and becomes E. The tension closes up inside the C chord.',
          ],
          listen: ['G7 and C', 'Just the tritone'],
        },
        second: {
          title: 'Four ways to end',
          text: [
            'The end of a phrase is called a cadence. V and then I is the period at the end of the sentence. IV and then I is the amen you hear in church, gentler.',
            'Stopping on the V leaves the question hanging. And V followed by vi is the deceptive cadence: you expect home and land on its sad neighbor.',
          ],
          listen: ['V7 and I: full stop', 'IV and I: amen', 'Stops on the V: left hanging', 'V7 and vi: deceptive'],
        },
      },
      questions: {
        dominant: {
          ask: (key: string) => `Which chord pulls hardest toward ${key}?`,
          explain: (key: string, dominant: string, notes: string) => `The V7 of ${key} is ${dominant}: ${notes}. Its tritone closes into ${key}.`,
        },
        resolve: {
          ask: (dominant: string) => `Which chord does ${dominant} want to resolve to?`,
          explain: (root: string, key: string) => `The dominant lives 7 half steps above home. Go down a fifth from ${root} and you land on ${key}.`,
        },
        tritone: {
          ask: (chord: string) => `Play the two notes of the tritone inside ${chord}`,
          explain: (chord: string, notes: string, third: string, seventh: string) => `${chord} is ${notes}. From the third, ${third}, to the seventh, ${seventh}, there are 6 half steps.`,
        },
        step: {
          ask: (chord: string, key: string, from: string) => `${chord} resolves to ${key}. The ${from} moves a half step: mark where it lands`,
          explainUp: (from: string, to: string, key: string, notes: string) => `${from} goes up a half step and becomes ${to}, the root of ${key} (${notes}).`,
          explainDown: (from: string, to: string, key: string, notes: string) => `${from} goes down a half step and becomes ${to}, the third of ${key} (${notes}).`,
        },
        listen: {
          ask: 'How does this phrase end?',
          options: { home: 'It got home', open: 'It was left hanging', deceptive: 'It fooled you: it fell on the vi' },
          explain: { home: 'V7 and then I: full stop.', open: 'It stopped on the V7: the way back is missing.', deceptive: 'The V7 promised home, but the vi came instead, and it is minor.' },
        },
      },
    },
    't-three-minors': {
      title: 'The three minor scales', summary: 'Harmonic and melodic, and what they are for',
      cards: {
        first: {
          title: 'The missing V',
          text: [
            'In natural minor the V comes out minor. In A minor it is Em, which barely pulls you home, because the 7th note is far from the root: a whole step away.',
            'Raise that note a half step, from G to G♯, and the V becomes E7. Now it really pulls. That is the harmonic minor, and the leap of 3 half steps it leaves behind is the flavor of neoclassical metal.',
          ],
          listen: ['Em and Am: barely pulls', 'E7 and Am: now it pulls'],
        },
        second: {
          title: 'The melodic minor',
          text: [
            'The leap of 3 is hard to sing. Raise the 6th note too and it is gone: 2 1 2 2 2 2 1. That is the melodic minor, sad at the bottom and almost major at the top.',
            'In the classical tradition it goes up like this and comes down as natural minor. Nobody has to pick just one: the same song can use all three.',
          ],
          listen: ['Neoclassical lick'],
        },
      },
      questions: {
        'leading-tone': {
          ask: (seventh: string, key: string) => `Which note replaces ${seventh} to turn ${key} minor into harmonic minor?`,
          explain: (from: string, to: string, key: string) => `The 7th note goes up a half step: ${from} becomes ${to}, right next to the root, ${key}.`,
        },
        spelling: {
          ask: (scale: string, key: string) => `Which one is the ${key} ${scale.toLowerCase()} scale?`,
          explain: {
            harmonic: 'From natural minor, only the 7th note goes up a half step.',
            melodic: 'From natural minor, the 6th and the 7th go up a half step. The 3rd stays minor.',
          },
        },
        recipe: {
          ask: (scale: string) => `Build the steps of the ${scale.toLowerCase()} scale, in half steps`,
          explain: {
            harmonic: (steps: string) => `${steps}. The 3 is the leap that shows up when the 7th goes up.`,
            melodic: (steps: string) => `${steps}. It starts like minor, 2 1 2, and ends like major, 2 2 1.`,
          },
        },
        dominant: {
          ask: (key: string) => `In ${key} minor, which chord does the harmonic minor create to pull back to ${key}m?`,
          explain: (chord: string, notes: string, fresh: string) => `The V becomes major with a seventh: ${chord}, with the notes ${notes}. The ${fresh} is the new note.`,
        },
        listen: {
          ask: 'Which of the three minor scales is playing?',
          explain: {
            minor: 'The ending is wide, a whole step before the root.', harmonic: 'Near the end there is a big leap of 3 half steps.',
            melodic: 'It starts sad and the end climbs just like the major scale.',
          },
        },
      },
    },
    't-progressions': {
      title: 'Famous progressions', summary: 'Why so many songs use the same four chords',
      cards: {
        first: {
          title: 'Three families',
          text: [
            'Home: I and vi. Away: IV and ii. Tension: V and vii°. The two in each family share two notes, and that is why one can stand in for the other.',
            'In C: C and Am share C and E. F and Dm share F and A. A progression is a trip: leave home, build tension, come back.',
          ],
          rows: ['Home', 'Away', 'Tension'],
        },
        second: {
          title: 'The most played',
          text: [
            'I V vi IV is the one from pop and rock: Let It Be starts with it. I vi IV V is the one from old school dances, as in Stand by Me. ii V I is the backbone of jazz.',
            'Start the first one on the vi and it becomes vi IV I V. Same four chords, rotated like a mode. That is the loop of Zombie.',
          ],
        },
        third: {
          title: 'In the dark',
          text: [
            'In a minor key the degrees are counted from the minor home. i VI VII is the heavy metal gallop: in A minor, Am F G.',
            'i VII VI V goes down like stairs and ends on a major V: Am G F E. That is the Andalusian cadence, from flamenco to rock.',
          ],
          listen: ['Am F G Am: gallop', 'Am G F E: Andalusian'],
        },
      },
      questions: {
        build: {
          ask: (degrees: string, key: string) => `Build ${degrees} in ${key} major`,
          explain: (key: string, field: string, chords: string) => `The chords of ${key} major are ${field}. Picking the degrees in order: ${chords}.`,
        },
        degrees: {
          ask: (key: string, chords: string) => `In ${key} major, which degrees are ${chords}?`,
          /** Each pair is a chord and its degree. */
          explain: (key: string, pairs: string[][]) => `Count from ${key}: ${pairs.map(([chord, degree]) => `${chord} is the ${degree}`).join(', ')}.`,
        },
        family: {
          ask: {
            home: (key: string) => `In ${key} major, which chord is in the home family?`,
            away: (key: string) => `In ${key} major, which chord is in the away family?`,
            tension: (key: string) => `In ${key} major, which chord is in the tension family?`,
          },
          /** `f` is the seven chords of the key, in order. */
          explain: (f: string[]) => `Home is I and vi (${f[0]} and ${f[5]}), away is IV and ii (${f[3]} and ${f[1]}), tension is V (${f[4]}).`,
        },
        minor: {
          ask: (key: string) => `In ${key} minor, which chords are i VI VII?`,
          explain: (key: string, notes: string, sixth: string, seventh: string) => `${key} minor is ${notes}. The 6th note is ${sixth} and the 7th is ${seventh}, and both give you a major chord.`,
        },
        listen: {
          ask: 'The four chords are the same. Does the loop start on the I or on the vi?', major: 'On the I, which is major', minor: 'On the vi, which is minor',
          explainMajor: 'I V vi IV: the first chord is major and the loop sounds more open.', explainMinor: 'vi IV I V: the first chord is minor and the loop sounds more dramatic.',
        },
      },
    },
    't-blues': {
      title: 'Twelve-bar blues', summary: 'Three chords, three phrases and one blue note',
      cards: {
        first: {
          title: 'The form',
          text: [
            'The blues has twelve bars, in three phrases of four. It only uses I7, IV7 and V7. Here the seventh is not asking to resolve: it is the house seasoning.',
            'The chart shows a blues in A. The first phrase stays home, the second goes out to the IV and the third brings the tension. Many bands swap the last bar for the V, to push into the next round. Rock and roll was born inside this form.',
          ],
          rows: ['1st phrase', '2nd phrase', '3rd phrase'],
          listen: ['All twelve with the band', 'Just the chords, fast'],
        },
        second: {
          title: 'The blue note',
          text: [
            'Take the minor pentatonic and add a note between the 4th and the 5th, 6 half steps from the root. That is the blue note. Pass through it, do not live on it.',
            'The charm is in the mix: a minor melody over a major chord. The two thirds do not match, and that friction is exactly what we love.',
          ],
          listen: ['Passing through the blue note'],
        },
        third: {
          title: 'Now it is your turn',
          text: [
            'The band holds A7, D7 and E7. You only have the notes of the A blues scale under your fingers, so nothing will sound out of place.',
            'Start with two or three notes and repeat them. Leave silence between phrases. On E♭, the blue note, just pass through.',
          ],
        },
      },
      questions: {
        'which-bar': {
          ask: (key: string, bar: number) => `Basic blues in ${key}. Which chord plays in bar ${bar}?`,
          explain: (phrases: string[]) => `Three phrases: ${phrases.join(', then ')}.`,
        },
        count: {
          ask: (chord: string) => `In the basic blues, how many of the twelve bars are on the ${chord}?`,
          explain: tex`There are 8 on the I, 3 on the IV and 1 on the V: $8 + 3 + 1 = \dest{12}$.`,
        },
        ending: {
          ask: (key: string) => `Build the last phrase of the basic blues in ${key}`,
          explain: (chords: string) => `V IV I I: ${chords}. The tension arrives in bar 9 and steps down until it gets home.`,
        },
        'blue-note': {
          ask: (key: string) => `Play the blue note of ${key}`,
          explain: (key: string, note: string) => `Six half steps above ${key}, between the 4th and the 5th: ${note}.`,
        },
        scale: {
          ask: (key: string) => `Mark the six notes of the ${key} blues scale`,
          explain: (notes: string) => `${notes}. Steps 3 2 1 1 3 2.`,
        },
      },
    },
    't-borrowed': {
      title: 'Borrowed chords', summary: 'Getting some shade from the key next door',
      cards: {
        first: {
          title: 'The dark neighbor',
          text: [
            'C major and C minor share the same home but have different chords. A song in C major can take a chord from the minor for a moment and give it back. That is modal interchange.',
            'The most rock and roll of them is the ♭VII, a whole step below home. In D it is C: D C G D is the verse of Sweet Child O’ Mine, and all of hard rock loves the idea.',
          ],
          listen: ['I ♭VII IV I in D', 'Nothing borrowed: I V IV I'],
        },
        second: {
          title: 'The IV that turns sad',
          text: [
            'Play the IV and then the same chord as a minor, before going back home: F, Fm, C. One note comes down a half step at a time, from A to A♭ and from A♭ to G.',
            'Creep, by Radiohead, ends its loop this way: G B C Cm.',
          ],
        },
      },
      questions: {
        'flat-seven': {
          ask: (key: string) => `In the key of ${key} major, which chord is the ♭VII?`,
          explain: (key: string, root: string, notes: string) => `A whole step below ${key} is ${root}. The chord is major: ${notes}.`,
        },
        borrowed: {
          ask: (key: string) => `Which of these chords was borrowed from ${key} minor for a song in ${key} major?`,
          explain: (key: string, field: string, chord: string, minorNotes: string) => `The chords of ${key} major are ${field}. ${chord} comes from ${key} minor, which is ${minorNotes}.`,
        },
        'falling-note': {
          ask: (major: string, minor: string) => `From ${major} to ${minor}, one note drops a half step. Play the new note`,
          explain: (from: string, to: string) => `Only the third changes: ${from} becomes ${to}.`,
        },
        loop: {
          ask: (key: string) => `Build I ♭VII IV I in ${key}`,
          explain: (flatSeven: string, four: string, chords: string) => `${flatSeven} is a whole step below home and ${four} is the IV: ${chords}.`,
        },
        listen: {
          ask: 'The second and third chords have the same root. Did the third stay major or turn minor?', minor: 'It turned minor', major: 'It stayed major',
          explainMinor: 'IV and then iv: the middle note dropped a half step, and the mood closed in.', explainMajor: 'The IV repeated unchanged and went back home.',
        },
      },
    },
    't-secondary': {
      title: 'Secondary dominants', summary: 'A private V for every chord',
      cards: {
        first: {
          title: 'Pulling toward another chord',
          text: [
            'The V7 pulls to the I. You can build that same pull toward any chord: right before it, play the dominant seventh that lives 7 half steps above.',
            'In C, E7 pulls to Am. It is written V7/vi and you say five of six. The E7 brings in a G♯, which is not in the key: it is the note that climbs to the A.',
          ],
          listen: ['C G Am: smooth', 'C E7 Am: pushes'],
        },
        second: {
          title: 'In a chain',
          text: [
            'One dominant can pull another: E7 pulls A7, which pulls D7, which pulls G7, which lands on C.',
            'Each move goes down a fifth. It is the circle of fifths running backwards, and on the clock the path draws a star.',
          ],
          listen: ['The roots on the clock', 'E7 A7 D7 G7 C with the band'],
        },
      },
      questions: {
        which: {
          ask: (key: string, chord: string) => `In ${key} major, which chord is the dominant of ${chord}?`,
          explain: (target: string, root: string, dominant: string, degree: string) => `Seven half steps above ${target} is ${root}. With a seventh: ${dominant}, written V7/${degree}.`,
        },
        'outside-note': {
          ask: (chord: string, key: string) => `Which note of ${chord} does not belong to ${key} major?`,
          explain: (chord: string, notes: string, outside: string, target: string) => `${chord} is ${notes}. The ${outside} comes from outside and goes up a half step to ${target}, the root of the next chord.`,
        },
        chain: {
          ask: (end: string) => `Build the chain of four dominants that ends on ${end}`,
          /** `next` is the root one fifth above the end, and `second` is what pulls to it. */
          explain: (end: string, first: string, next: string, second: string, chain: string) =>
            `Work backwards: ${first} is what pulls to ${end}, ${second} is what pulls to ${next}, and so on. ${chain}.`,
        },
        listen: {
          ask: 'Is the middle chord in the key or is it a secondary dominant?', outside: 'Secondary dominant', inKey: 'In the key',
          explainOutside: 'I, V7/vi, vi: a note from outside showed up, and it pushes toward the last chord.', explainInKey: 'I, V, vi: every note is in the key, and the path sounds smooth.',
        },
      },
    },
  },
}

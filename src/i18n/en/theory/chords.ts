export const chords = {
  name: 'Chords', objective: 'Stack notes and find out which chords live together.',
  lessons: {
    't-triads': {
      title: 'Triads', summary: '4 plus 3 is happy, 3 plus 4 is sad',
      cards: {
        first: {
          title: 'Three stacked notes',
          text: [
            'Major chord: 4 half steps, then 3. C major is 0, 4, 7: C E G.',
            'Swap the order, 3 then 4, and it turns minor: 0, 3, 7. One note drops a half step and the whole mood changes.',
            '3 and 3 gives you diminished, tense. 4 and 4 gives you augmented, strange.',
          ],
          options: [
            { name: 'Major', line: '4 and 3: happy, open.' }, { name: 'Minor', line: '3 and 4: sad, closed.' },
            { name: 'Diminished', line: '3 and 3: tense, squeezed.' }, { name: 'Augmented', line: '4 and 4: strange, nothing to stand on.' },
          ],
        },
      },
      questions: {
        build: {
          ask: (root: string, minor: boolean) => `Build the ${root} ${minor ? 'minor' : 'major'} chord`,
          explain: (minor: boolean) => `From the root, ${minor ? '3 half steps and then 4' : '4 half steps and then 3'}.`,
        },
        listen: {
          ask: 'What kind of chord is this?',
          options: { major: 'Major', minor: 'Minor', diminished: 'Diminished' },
          explain: { major: 'A third of 4 half steps: open.', minor: 'A third of 3 half steps: closed.', diminished: 'The fifth shrank too: unstable.' },
        },
        clock: {
          ask: (root: string) => `Mark the notes of ${root} major on the clock`,
          explain: (root: number) => `${root}, ${root} + 4 and ${root} + 7. The triangle is always the same, it only turns.`,
        },
        'major-to-minor': {
          ask: 'What changes from a major chord to a minor one?',
          right: 'The middle note drops a half step', wrong: ['The top note goes up a whole step', 'The root changes', 'A fourth note comes in'],
          explain: 'Only the third changes: from 4 to 3 half steps.',
          names: ['major', 'minor'],
        },
      },
    },
    't-diatonic': {
      title: 'Chords of the key', summary: 'The seven chords that go together',
      cards: {
        first: {
          title: 'One chord per degree',
          text: [
            'Build a triad on each note of the scale, using only notes from it. The order always comes out the same: major, minor, minor, major, major, minor, diminished.',
            'In C: C Dm Em F G Am B°. In G: G Am Bm C D Em F♯°.',
            'That is why you can guess the key just by looking at the chords.',
          ],
        },
      },
      questions: {
        degree: {
          ask: (key: string, degree: string) => `In ${key} major, which chord is the ${degree}?`,
          explain: (key: string, field: string) => `Chords of ${key} major: ${field}.`,
        },
        'which-key': {
          ask: (chords: string) => `A song uses ${chords}. Which major key is it in?`,
          explain: (key: string, field: string) => `They all live in the key of ${key}: ${field}.`,
        },
        intruder: {
          ask: (key: string) => `Which chord does not belong to the key of ${key} major?`,
          explain: (key: string, field: string, outsider: string) => `The chords of ${key} major are ${field}. ${outsider} is an outsider.`,
        },
        types: {
          ask: 'Put the chord types of a major key in order',
          major: 'major', minor: 'minor', diminished: 'diminished',
          explain: 'I, IV and V are major. ii, iii and vi are minor. The vii is diminished.',
        },
      },
    },
    't-seventh': {
      title: 'Seventh chords', summary: 'The fourth note of the stack',
      cards: {
        first: {
          title: 'One more third on top',
          text: [
            'A triad has three notes, a third apart. Put one more third on top and you get a seventh chord, with four notes.',
            'There are three recipes, in half steps. 4 3 4: major and smooth. 3 4 3: minor and relaxed. 4 3 3: major and restless, itching to leave.',
          ],
          options: [{ name: 'maj7: 4 3 4', line: 'Major and smooth.' }, { name: 'm7: 3 4 3', line: 'Minor and relaxed.' }, { name: '7: 4 3 3', line: 'Major and restless: it wants to leave.' }],
        },
        second: {
          title: 'C7 is not Cmaj7',
          text: [
            'In a chord name, a 7 on its own is the minor seventh, 10 half steps above the root. The maj7 is the major seventh, 11 above, and some charts write it as M7.',
            'In a key, each degree gets its own: Imaj7, ii7, iii7, IVmaj7, V7, vi7 and vii7♭5. Only the V comes out major with a minor seventh. That is why it has its own name: dominant.',
          ],
          listen: ['Cmaj7 rests', 'C7 pushes', 'All seven in C'],
        },
      },
      questions: {
        build: {
          ask: (chord: string) => `Build the chord ${chord}`,
          explain: (chord: string, notes: string, stack: string) => `${chord} is ${notes}. The stack of half steps is ${stack}.`,
        },
        stack: {
          ask: (chord: string) => `Stack the half steps of ${chord}, from the bottom up`,
          explain: {
            '7': (stack: string) => `Major triad, 4 and 3, plus one more minor third: ${stack}.`,
            m7: (stack: string) => `Minor triad, 3 and 4, plus one more minor third: ${stack}.`,
            'm7♭5': (stack: string) => `Two minor thirds make the diminished triad, and a major third goes on top: ${stack}.`,
          },
        },
        semitones: {
          ask: (chord: string) => `How many half steps are there from the root to the seventh of ${chord}?`,
          explain: {
            '7': (n: number, root: string, seventh: string) => `A 7 on its own is the minor seventh: ${n} half steps, from ${root} to ${seventh}.`,
            maj7: (n: number, root: string, seventh: string) => `The maj tells you the seventh is major: ${n} half steps, from ${root} to ${seventh}.`,
          },
        },
        field: {
          ask: (key: string, degree: string) => `In ${key} major, which seventh chord is built on degree ${degree}?`,
          explain: (key: string, notes: string, chord: string) => `Using only notes from ${key} major: ${notes}. That is ${chord}.`,
        },
        listen: {
          ask: 'Which seventh chord is this?',
          options: { maj7: 'Major seventh (maj7)', '7': 'Dominant (7)', m7: 'Minor seventh (m7)' },
          explain: {
            maj7: 'Open and smooth, almost dreaming.', '7': 'Major but restless: it asks for the next chord.',
            m7: 'The third is minor, and the seventh makes it lighter than a plain minor chord.',
          },
        },
      },
    },
    't-inversions': {
      title: 'Inversions and slash chords', summary: 'What C/E means',
      cards: {
        first: {
          title: 'Same notes, different order',
          text: [
            'C major is C E G. Put the E at the bottom and it is still C major, with a different face: E G C. That is an inversion.',
            'Root at the bottom is root position. Third at the bottom is the 1st inversion. Fifth at the bottom is the 2nd. On the clock, the triangle does not even move.',
          ],
        },
        second: {
          title: 'The slash in a chord name',
          text: [
            'You read C/E as C over E. The chord comes before the slash, the lowest note comes after it.',
            'It lets the bass move one step at a time. In C, G/B, Am it goes down C, B, A, like walking down stairs instead of jumping.',
          ],
          listen: ['C G Am: the bass jumps', 'C G/B Am: the bass walks down'],
        },
      },
      questions: {
        role: {
          ask: (chord: string) => `In ${chord}, which part of the chord does the bass play?`,
          root: 'The root', third: 'The third', fifth: 'The fifth', outside: 'A note from outside',
          explain: (key: string, notes: string, bass: string, inversion: 1 | 2) =>
            `${key} major is ${notes}: root, third and fifth. ${bass} is the ${['', 'third', 'fifth'][inversion]}, so this is the ${['', '1st', '2nd'][inversion]} inversion.`,
        },
        symbol: {
          ask: (key: string, inversion: 1 | 2) => `How do you write ${key} major in ${['', '1st', '2nd'][inversion]} inversion?`,
          explain: (inversion: 1 | 2, chord: string) =>
            `In ${['', '1st', '2nd'][inversion]} inversion the ${['', 'third', 'fifth'][inversion]} goes to the bass. The chord stays before the slash: ${chord}.`,
        },
        play: {
          ask: (chord: string) => `Play ${chord} from low to high, without skipping any note of the chord`,
          explain: (cycle: string, notes: string) => `Start on the bass note and follow the cycle ${cycle}: ${notes}.`,
        },
        'bass-line': {
          ask: (chords: string) => `What line does the bass play in ${chords}?`,
          explain: (line: string) => `With no slash, the bass is the root. With a slash, it is the note after it: ${line}, a staircase going down.`,
        },
        listen: {
          ask: 'The chord is the same both times. Did the bass change?', moved: 'It changed', same: 'It stayed the same',
          explainMoved: 'The second time, the third went to the bass: that is the 1st inversion.', explainSame: 'The root stayed at the bottom both times.',
        },
      },
    },
  },
}

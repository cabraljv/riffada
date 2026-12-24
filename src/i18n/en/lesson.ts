import { music } from './music'

/** The lesson page and the steps that are always the same. */
export const lesson = {
  missing: 'This lesson does not exist',
  backToTour: 'Back to the tour',
  previousStep: 'Previous step',
  leave: 'Leave the lesson',
  progress: (step: number, total: number) => `Step ${step} of ${total}`,
  skip: 'Skip',
  /** The guided visit to the guitar. */
  parts: {
    whole: { name: 'Guitar', text: 'This one is yours. Drag to turn it and run your finger over the strings to hear them. Tap each part below.' },
    head: { name: 'Headstock and tuners', text: 'Each tuner peg tightens or loosens one string. This is where you tune.' },
    neck: { name: 'Neck and frets', text: 'The thin metal bars are the frets, and each one names the space behind it. To play fret 3, press just behind the third bar. The closer to the body, the higher the note.' },
    pickups: { name: 'Pickups', text: 'Magnets that turn the vibration of the strings into an electric signal. Near the neck it sounds full, near the bridge it cuts through.' },
    bridge: { name: 'Bridge', text: 'Holds the strings to the body. Resting your palm here makes the muted sound of metal.' },
    knobs: { name: 'Knobs', text: 'Volume and tone. Start with both all the way up. The switch next to them chooses the pickup.' },
  },
  nextPart: 'Next part',
  quiz: { right: 'That\'s it.', wrong: 'Not that one.' },
  /** Finding places on the fretboard. Strings go from 6 (low E) to 1. */
  find: {
    label: 'Tap the fretboard to answer',
    title: (string: number, fret: number) => `Play the ${music.string(string)}, fret ${fret}`,
    over: 'You can read the map now',
    noMistakes: 'All of them on the first try.',
    mistakes: (n: number) => `With ${n} ${n === 1 ? 'mistake' : 'mistakes'} along the way.`,
    onGuitar: 'Play it on your guitar or tap the 3D one.',
    onScreen: 'Tap the 3D guitar.',
    found: 'Found it.',
    lookFor: (string: number, fret: number) => `Look for the ${music.string(string)}, fret ${fret}.`,
    /** The right note in the wrong place. `open` is the open string that gives it, if there is one. */
    otherString: (note: string, open: number | null) => `That is ${note}, but on another string${open === null ? '' : `: the open ${music.ordinal(open)}`}.`,
    heardOpen: (note: string, string: number) => `I heard ${note}, the note of the open ${music.string(string)}.`,
    heardFret: (note: string, string: number, fret: number) => `I heard ${note}. On the ${music.string(string)}, that is ${fret ? `fret ${fret}` : 'the open string'}.`,
    tapped: (string: number, fret: number) => `You played the ${music.string(string)}, ${fret === 0 ? 'open' : `fret ${fret}`}. Remember: the 6th is the one at the bottom, the thickest.`,
  },
  hand: {
    title: 'Every finger has a number and a color',
    text: [
      'Index is 1, middle is 2, ring is 3 and pinky is 4. The thumb stays behind the neck and gets no number.',
      'The colors are the same all over the app: on the 3D guitar, in the diagrams and in the tab.',
    ],
    label: 'Index is 1, middle is 2, ring is 3, pinky is 4',
  },
  finish: {
    show: 'The crowd wants an encore',
    lesson: 'Patch sewn on',
    fans: (n: number, chords: string[]) => `+${n} fans${chords.length ? `, and ${chords.join(', ')} ${chords.length > 1 ? 'join' : 'joins'} your chords` : ''}.`,
    tour: 'See the tour',
    next: (title: string) => `Next: ${title}`,
  },
  /** Building a chord finger by finger and checking it string by string. */
  chord: {
    label: (chord: string) => `${chord} on the guitar neck`,
    firstFinger: 'Place the first finger',
    nextFinger: 'Next finger',
    stringByString: 'String by string',
    check: 'Check by playing',
    howWasIt: 'Play it a few times on your guitar. How did it come out?',
    muffled: 'Still muffled',
    almost: 'Almost',
    clean: 'Clean',
    heardElsewhere: (note: string) => `I heard ${note}, but from another string.`,
    heardInstead: (note: string, wanted: string) => `I heard ${note}, and this one is ${wanted}.`,
    playOnly: (string: number) => `Play only the ${music.string(string)}. If it is not recognized, the sound is muffled: adjust your finger.`,
    strumAll: (chord: string) => `Every string rang. Now strum the whole ${chord}.`,
    rateMyself: 'Rate it myself',
  },
  /** One minute changing between two chords. */
  change: {
    title: (a: string, b: string) => `${a} and ${b}`,
    label: (a: string, b: string, now: string) => `Change between ${a} and ${b}. Now: ${now}`,
    how: (goal: number) => `Strum one chord, change, strum the other. After each clean change, tap the button or press the space bar. Goal: ${goal} changes.`,
    bestSoFar: (n: number) => `Your record: ${n}.`,
    listen: 'Count by listening to my guitar',
    start: 'Start the minute',
    opening: 'Opening the input',
    seconds: (n: number) => `${n} s`,
    play: (chord: string) => `Play ${chord}. The app counts by itself when it recognizes the chord.`,
    changed: (chord: string) => `Changed to ${chord}`,
    leftScreen: 'The minute stopped because you left the screen.',
    result: (n: number, seconds: number) => `${n} ${n === 1 ? 'change' : 'changes'} in ${seconds} seconds`,
    newRecord: 'A new record for you.',
    record: (n: number) => `Your record is ${n}.`,
    goalReached: 'Goal reached.',
    goalWaits: (goal: number) => `The goal is ${goal}, and it can wait.`,
    fans: (n: number) => `You won ${n} ${n === 1 ? 'fan' : 'fans'}.`,
    again: 'Again',
  },
  /** Shown over the guitar after several right in a row. */
  inARow: (n: number) => `${n} in a row`,
  /** Which finger goes where, next to the guitar. */
  fingerList: {
    names: ['', 'Index', 'Middle', 'Ring', 'Pinky'],
    across: (fret: number, from: number, to: number) => `Flat across fret ${fret}, from the ${music.ordinal(from)} to the ${music.string(to)}`,
    on: (strings: number[], fret: number) => `${music.strings(strings)}, fret ${fret}`,
    open: (_strings: number) => 'Open',
    /** `alone` is when no finger presses anything. */
    openStrings: (strings: number[], alone: boolean) => `${music.strings(strings)}${alone ? ', nothing to press' : ''}`,
  },
}

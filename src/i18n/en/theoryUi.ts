/** Modes are named after places and peoples, so English keeps the capital in the middle of a sentence. */
const PROPER = /^(Dorian|Phrygian|Lydian|Mixolydian|Locrian)$/
const MODES = ['Ionian', 'Dorian', 'Phrygian', 'Lydian', 'Mixolydian', 'Aeolian', 'Locrian']
const ordinal = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`
const halfSteps = (n: number) => `${n} half ${n === 1 ? 'step' : 'steps'}`

/** The theory pages: demos, exercises and the scale lab. */
export const theoryUi = {
  /** "Listen to Am", for buttons that only show the name. */
  hear: (what: string) => `Listen to ${what}`,
  /** "C major" */
  major: (root: string) => `${root} major`,
  minor: (root: string) => `${root} minor`,
  /** `scale` is a name from `music.scales`. */
  scaleOf: (root: string, scale: string) => `${root} ${PROPER.test(scale) ? scale : scale.toLowerCase()}`,
  /** A mode by the degree of the major scale it starts on, from 0 to 6. */
  modeOf: (root: string, degree: number) => `${root} ${MODES[degree]}`,
  tone: { label: 'Tone', piano: 'Piano', clean: 'Guitar', crunch: 'Distortion' },

  page: {
    title: 'Theory',
    intro: 'Notes, scales and keys, with the math behind them. Good for any instrument.',
    done: (n: number, total: number) => `${n} of ${total} lessons done.`,
    start: 'Start',
    mixed: 'Mixed practice',
    mixedHint: 'Eight questions from what you have already seen',
    lab: 'Scale lab',
    labHint: 'Turn, listen to and compare any scale',
  },
  lesson: {
    missing: 'This lesson does not exist',
    backToTheory: 'Back to theory',
    previous: 'Previous step',
    step: (n: number, total: number) => `Step ${n} of ${total}`,
    leave: 'Leave the lesson',
    toExercises: 'Go to the exercises',
    /** The line around the two keys: [space] plays, [right arrow] continues. */
    shortcuts: { space: 'space', plays: 'plays,', continues: 'continues' },
    inARow: (n: number) => `${n} right in a row`,
    flawless: 'Not a single mistake',
    score: (n: number, total: number) => `${n} of ${total} right`,
    another: (n: number) => `Another ${n} questions`,
    next: (title: string) => `Next: ${title}`,
    seeTheory: 'See all the theory',
  },
  lab: {
    root: 'Root',
    scale: 'Scale',
    onClock: 'Scale on the clock',
    onKeyboard: 'Scale on the keyboard',
    turnBack: 'Turn −1',
    turnForward: 'Turn +1',
    turning: 'Turning is transposing: the shape stays the same, only its position changes.',
    keyChords: 'Chords in this key',
  },

  exercise: {
    listening: 'Listen up',
    listenAgain: 'Listen again',
    keyboard: 'Answer keyboard',
    clock: 'Clock with twelve notes',
    notes: (n: number, total: number) => `${n} of ${total} notes`,
    answer: 'Answer',
    check: 'Check',
    itWas: (n: string) => `It was ${n}`,
    sequence: 'Your sequence',
    remove: (piece: string) => `Remove ${piece}`,
    beats: (n: number, total: number) => `${n} of ${total} beats`,
    removeLast: 'Remove the last one',
    hearBar: 'Listen to the bar',
    played: 'Drawing of what was played',
    wrong: 'Not this time.',
    right: 'That is it.',
    streak: (n: number) => `${n} in a row.`,
    result: 'See the result',
    next: 'Next',
  },

  clock: {
    /** Read aloud on each note of the clock, which also shows a number from 0 to 11. */
    note: (note: string, n: number) => `${note}, number ${n}`,
    marked: 'Highlighted notes on the clock',
    scale: 'The scale on the clock',
    turnBack: 'Turn back a half step',
    turnForward: 'Turn forward a half step',
    steps: (list: number[]) => `Steps ${list.join(' ')}`,
    ruler: (notes: string[], steps: number[]) => `${notes.join(', ')}. Steps ${steps.join(', ')}`,
  },
  keyboard: { marked: 'Highlighted notes on the keyboard' },
  melody: (name: string) => `Drawing of ${name}`,
  sum: {
    pick: 'Choose the starting note',
    /** While the hand is still walking. `hour` is the same number inside the clock of 12. */
    walking: (from: number, n: number, hour: number) => `${from} + ${n} = ${from + n}${from + n > 11 ? `, which is ${hour}` : ''}`,
    total: (from: number, n: number, hour: number) => (from + n > 11 ? `${from} + ${n} = ${from + n}, and ${from + n} − 12 = ${hour}` : `${from} + ${n} = ${from + n}`),
    fromTo: (from: string, to: string, interval: string) => `From ${from} to ${to}: ${interval}.`,
    walk: (n: number) => `Walk ${halfSteps(n)}`,
    go: 'Walk around the clock',
  },
  intervals: {
    list: 'Intervals',
    fromE: 'Interval starting on E',
    /** What each distance feels like, from 0 to 12 half steps. */
    character: [
      '', 'Tight. A little scary.', 'One step of a scale, no surprises.', 'Sad.', 'Happy.', 'It calls, it opens the way.', 'It bothers you. The sound of danger.', 'Solid. This is the power chord.', 'Dramatic.',
      'Sweet, made for songs.', 'It wants to move. Smells like the blues.', 'It burns: one more half step and it is home.', 'The same note, only higher.',
    ],
  },
  home: {
    label: 'Home',
    on: (note: string) => `Home on ${note}`,
    clock: (key: string, home: string) => `Notes of ${key} major with home on ${home}`,
    hear: 'Listen from this home',
    move: 'Move home',
    turn: 'Turn',
  },
  fifths: {
    clock: 'Circle of fifths. Choose a key',
    /** `n` above zero counts sharps, below zero counts flats. */
    signature: (key: string, n: number) => `${key} major: ${n === 0 ? 'no sharps or flats' : `${Math.abs(n)} ${n > 0 ? 'sharp' : 'flat'}${Math.abs(n) === 1 ? '' : 's'}`}`,
    left: 'A fifth to the left',
    right: 'A fifth to the right',
  },
  transpose: {
    clock: 'Three chords on the clock',
    down: 'Down a half step',
    up: 'Up a half step',
    play: 'Play the riff',
    original: 'This is the original key.',
    capo: (fret: number, chords: string) => `With a capo on fret ${fret} and the C F G shapes, you hear ${chords}.`,
  },
  stack: {
    chord: 'Chord',
    label: (notes: string[]) => `Stack: ${notes.join(', ')}`,
    hearIn: (root: string) => `Listen in ${root}`,
  },
  inversion: {
    label: 'Inversion',
    forms: [
      { name: 'Root position', line: 'Root at the bottom: firm, feet on the ground.' },
      { name: '1st inversion', line: 'Third at the bottom: lighter, asking to move on.' },
      { name: '2nd inversion', line: 'Fifth at the bottom: hanging in the air, waiting to land.' },
    ],
    clock: 'C major on the clock',
    upwards: (notes: string[]) => `From bottom to top: ${notes.join(', ')}`,
    bass: 'bass',
    lift: 'Move the bottom note to the top',
    restart: 'Back to the start',
  },

  chords: {
    /** Notes that every chord of a row has. */
    inCommon: (notes: string[]) => `in common: ${notes.join(' and ')}`,
    whatToPlay: 'What to play',
    bassOnly: 'Bass only',
    chords: 'Chords',
    band: 'Band',
    voices: (chords: string[]) => `Chords ${chords.join(', ')}, with their notes connected`,
    previousKey: 'Previous key',
    nextKey: 'Next key',
    clock: (key: string) => `${key} major scale with the current chord`,
    keyChords: (key: string) => `Chords in the key of ${key}`,
    wheel: 'Your chord loop',
    withBand: 'Play with the band',
    choose: 'Choose a chord',
    climb: 'Climb all seven',
  },
  improv: {
    wave: 'Sound of the band and your solo',
    notes: 'Notes to improvise with',
    keyboard: 'The pentatonic notes on the keyboard',
    stop: 'Stop the band',
    start: 'Bring in the band',
    hint: (n: number) => `Play without fear, in any order. On your computer keyboard, use keys 1 to ${n}.`,
  },

  values: {
    /** "2 beats", "½ beat". `text` is the number already written. */
    beats: (text: string, n: number) => `${text} ${n > 1 ? 'beats' : 'beat'}`,
    hear: (name: string, beats: string) => `Listen to the ${name}, ${beats}`,
  },
  dotted: {
    label: 'Note value',
    names: ['Half note', 'Quarter note', 'Eighth note'],
    remove: 'Remove the dot',
    add: 'Add the dot',
    /** `half` is what the dot adds, or null without one. */
    ruler: (value: string, half: string | null) => `${value}${half ? ` plus ${half}` : ''} of 4 beats`,
    worth: (sum: string, n: number) => `${sum} ${n > 1 ? 'beats' : n === 1 ? 'beat' : 'of a beat'}`,
    hear: 'Listen in the bar',
  },
  tempo: {
    /** The milliseconds in a minute, written with the separator of the language. */
    minute: '60,000',
    bpm: (n: number) => `${n} beats per minute`,
    lengths: ['Beat', 'Eighth note', 'Sixteenth note'],
    metronome: 'Metronome',
    echoes: ['Echo in time', 'Echo out of time'],
    delay: (ms: number) => `The echo in time repeats every ¾ of a beat: ${ms} ms. Just turn the delay knob to that number.`,
  },
  claps: {
    /** How the eighth notes of the bar are counted. */
    count: ['1', '&', '2', '&', '3', '&', '4', '&'],
    hihat: 'Hi-hat',
    snare: 'Snare',
    kick: 'Kick',
    claps: 'Claps',
    you: 'You',
    crowd: 'Claps from the crowd',
    options: ['Claps on 1 and 3', 'Claps on 2 and 4', 'Just me'],
    grid: (claps: string | null) => `Kick on 1 and 3, snare on 2 and 4${claps ? `, ${claps.toLowerCase()}` : ''}`,
    /** Where the clap landed: `eighth` goes from 0 to 7. */
    landed: (eighth: number, off: boolean) =>
      `Your clap landed on ${eighth % 2 ? `the "and" of ${(eighth + 1) / 2}` : eighth / 2 + 1}${off ? ', a little out of time' : ''}. ${eighth === 2 || eighth === 6 ? 'Right on the spot.' : 'Go for the snare: 2 and 4.'}`,
    clap: 'Clap',
    now: 'Now clap along with the snare.',
    begin: 'Bring in the drums and clap along.',
    hear: 'Listen to the beat',
  },
  signature: {
    label: 'Time signatures',
    /** `values` and `value` come from `music.noteValues`. */
    circle: (n: number, values: string) => `${n} ${values} around the circle`,
    howMany: (n: number) => `How many: ${n}. Change`,
    which: (value: string) => `Note value: ${value}. Change`,
    hint: 'Click the numbers to change them.',
    hear: 'Listen to the bar',
  },
  pulses: (groups: number[]) => `Groups of ${groups.join(', ')}`,

  wave: {
    label: (hz: number) => `A ${hz} hertz wave over the 440 one`,
    aboveA: (n: number) => `Half steps above A 440: ${n}`,
    shortcuts: 'Shortcuts',
    marks: ['Half: 220', 'A 440', 'Double: 880'],
  },
  semitones: {
    label: 'Twelve steps from A 220 to A 440',
    double: 'double',
    note: (note: string, hz: string) => `${note}, ${hz} hertz`,
    end: 'Twelve steps later, exactly double.',
    start: 'The starting point.',
    times: (x: string) => `Times ${x} since the start.`,
    climb: 'Climb all twelve',
  },
  waveFit: {
    label: 'Pair of notes',
    /** From the pair that lines up most to the one that never does. */
    pairs: [
      { name: 'Octave', ratio: '2 to 1', line: 'They line up on every cycle: it sounds like a single note.' },
      { name: 'Fifth', ratio: 'almost 3 to 2', line: 'They line up every two cycles of the low note. Firm.' },
      { name: 'Major third', ratio: 'almost 5 to 4', line: 'They line up every four cycles. Sweet, less firm.' },
      { name: 'Tritone', ratio: 'square root of 2 to 1', line: 'The peaks never meet. That is what bothers you.' },
      { name: 'Minor second', ratio: '1.06 to 1', line: 'Almost equal: they trip over each other and the sound shakes.' },
    ],
    low: 'Low',
    high: 'High',
    both: 'Both added up',
    together: 'They start over together',
    hear: 'Listen to both together',
  },
  distortion: {
    notes: 'Notes',
    sound: 'Sound',
    pairs: [
      { name: 'Fifth', line: 'A new sound is born at 110 Hz: the same A, one octave down.' },
      { name: 'Major third', line: 'A new sound is born near 57 Hz. It does not fit the chord and turns to mud.' },
    ],
    clean: 'Clean',
    dirty: 'Distortion',
    /** `extra` is the frequency the distortion creates, or null when it is off. */
    label: (a: number, b: number, extra: number | null) => `Frequencies of ${a} and ${b} hertz${extra === null ? '' : `, plus ${extra} created by the distortion`}`,
    cleanLine: 'Clean, you only see the two notes and their harmonics. Now turn on the distortion.',
  },
  string: {
    label: (pieces: number) => `String vibrating in ${pieces} ${pieces === 1 ? 'piece' : 'pieces'}`,
    harmonics: 'Harmonics',
    ordinal,
    harmonic: (n: number) => `${ordinal(n)} harmonic`,
    hint: 'At the red dots the string does not move. On your guitar, lightly touch the first one and that harmonic rings out on its own.',
    climb: 'Climb from the 1st to the 6th',
  },
  frets: {
    /** `string` comes from `music.openStrings`. */
    neck: (string: string) => `The ${string} string, from open to fret 12`,
    note: (fret: number, note: string) => `${fret ? `Fret ${fret}` : 'Open string'}, ${note}`,
    lowE: 'Low E string',
    open: 'Open.',
    aboveOpen: (fret: number) => `Fret ${fret}: a ${fret === 1 ? 'half' : 'whole'} step above the open string.`,
    distance: (n: number) => (n === 0 ? 'The same fret' : `${n} ${n === 1 ? 'fret' : 'frets'} = ${halfSteps(n)}`),
    /** `interval` comes from `music.intervals`. */
    fromTo: (from: string, to: string, n: number, interval: string) => `From ${from} to ${to}${n === 2 ? ': a whole step.' : n === 1 ? ': the smallest distance.' : n ? `: ${interval}.` : '.'}`,
    hint: 'Click two frets, or drag your finger along the string.',
  },
}

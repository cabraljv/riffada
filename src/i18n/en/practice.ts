import type { Goal } from '../../types/goal'

/** Formats a mark in the unit of the exercise: "85 bpm", "90%", "18 per minute". */
type Mark = (v: number) => string
const pct = (g: Goal) => (g.unit === 'pct' ? '%' : '')

/** The Practice page: setlist of the day, exercises and their history. */
export const practice = {
  perMinute: (v: number) => `${v} per minute`,
  /** What to go after next in an exercise. `mark` writes a number in its unit. */
  goals: {
    first: (g: Goal, mark: Mark) => (g.unit === 'bpm' ? `First time: start at ${g.v} bpm.` : `First time. A good start is ${mark(g.v)}.`),
    nothingClean: (g: Goal, mark: Mark) => (g.unit === 'bpm' ? `No clean lap yet. Try ${g.v} bpm, nice and slow.` : `Go for ${mark(g.v)}.`),
    recover: (g: Extract<Goal, { t: 'recover' }>, mark: Mark) =>
      `${g.unit === 'bpm' ? `Clean at ${g.best} bpm` : `Your best is ${mark(g.best)}`}, and the last one ${g.last ? `was ${g.last}` : 'had no clean lap'}. Get back to ${g.best}${pct(g)}.`,
    allRight: () => 'You already get everything right. Raise the speed.',
    next: (g: Extract<Goal, { t: 'next' }>, mark: Mark) =>
      `${g.unit === 'bpm' ? `Clean at ${g.best} bpm` : `Your best is ${mark(g.best)}`}${g.reached ? ', goal reached' : ''}. Try ${g.v}${pct(g)}.`,
  },
  /** Who said it was right. */
  judges: { mic: 'heard on your guitar', tap: 'tapped in time', screen: 'pointed on screen', free: 'marked by you' },
  setlist: {
    tune: { title: 'Tune up', text: 'Before any note' },
    change: (a: string, b: string) => `Change ${a} and ${b}`,
    rustyPair: 'They are getting rusty, time to polish',
    record: 'One minute, going for a record',
    rustyDeck: 'The rusty ones go into the deck',
    everything: 'One minute with everything you know',
    theory: 'Theory of the day, no guitar needed',
    song: (artist: string) => `Close the night with ${artist}`,
  },
  groups: { chords: 'Chords', picking: 'Picking hand', neck: 'Fingers and fretboard', riffs: 'Riffs' },
  exercises: {
    cards: { name: 'Chord cards', summary: 'Play the chord on the card and it flips', tip: 'Build the shape in the air before touching the strings. Slow chords come back more often.' },
    changes: { name: 'Chord changes', summary: 'Two chords, one minute', tip: 'Release the pressure, move your fingers together and land. Clean first, fast later.' },
    'chords-in-time': { name: 'Chords in time', summary: 'One chord per bar, without stopping', tip: 'The strumming hand never waits for the other one. If you fall behind, let go of the strings and keep going.' },
    'classic-strum': { name: 'Classic strum', summary: 'Down, down, up, up, down, up', tip: 'Your arm swings the whole time, even when the pick passes without touching.' },
    alternate: { name: 'Alternate picking', summary: 'Four notes per beat, down and up', tip: 'Small movement, from the wrist. If your forearm tightens, drop 10 bpm.' },
    gallop: { name: 'Gallop', summary: 'Dum, da-dum, the gallop of heavy metal', tip: 'Mute with the side of your hand near the bridge. The first note of each group is the strongest.' },
    punk: { name: 'Marching power chords', summary: 'Eight downstrokes, moving along the frets', tip: 'Ease the pressure to slide, but keep your fingers on the strings.' },
    accents: { name: 'Palm-muted accents', summary: 'Three, three, two: open one, mute the rest', tip: 'Your palm never leaves the bridge. On the accent it just eases off, and comes back on the next note.' },
    fingerpicking: { name: 'Arpeggios', summary: 'Am, C, G and Em, string by string', tip: 'Build the whole chord before the first note and let everything ring together.' },
    spider: { name: 'Spider', summary: 'One finger per fret, one note per click', tip: 'Each finger stays on the string until the next one lands. Slowly, and with no dead notes.' },
    pentatonic: { name: 'Pentatonic', summary: 'The five shapes of the rock solo', tip: 'Down and up with the pick, always. Master one shape before moving to its neighbor.' },
    legato: { name: 'Legato', summary: 'Hammer going up, pull going down', tip: 'Only the first note on each string gets the pick. Both have to come out at the same volume.' },
    notes: { name: 'Note hunt', summary: 'Find the note on the fretboard', tip: 'Use the inlays as landmarks: frets 3, 5, 7 and 9. At 12 everything starts over.' },
    'open-gate': { name: 'Open Gate', summary: 'The riff from the garage show', tip: 'The open strings push, the long notes weigh. Let the last E ring.' },
    'mountain-king': { name: 'Mountain King', summary: 'Grieg\'s phrase, metal version', tip: 'Learn the phrase by singing it. The hand chases what the head already hears.' },
    'blues-shuffle': { name: 'Blues shuffle', summary: 'Two strings, fret 2 and fret 4', tip: 'Your index finger never leaves fret 2. Only the ring finger works, and it lands lightly.' },
    strum: { name: 'Strum with the band', summary: 'Your chords, drums and rhythm', tip: 'The point here is reaching the end without stopping. Made a mistake? Go on to the next bar.' },
  },
  /** Names of the versions of an exercise. The ones made of chords are called by them. */
  variants: {
    cards: { shape: 'With the shape', memory: 'From memory' } as Record<string, string>,
    notes: { low: 'Strings 6 and 5', all: 'All six strings', sharps: 'With sharps' } as Record<string, string>,
    pentatonic: (n: string) => `Shape ${n}`,
  },
  /** What the menu of versions is choosing. */
  variantLabel: { 'chords-in-time': 'Progression', pentatonic: 'Shape' } as Record<string, string>,
  /** Who judges, as a choice to make before starting. */
  judgeNames: { mic: 'Listen to my guitar', tap: 'Tap the beat', free: 'I keep score', screen: 'Point on screen' },
  chooseJudge: 'How to judge',
  judgedBy: (judge: string) => `How: ${judge}.`,
  /** The page with the setlist of the day. */
  overview: {
    title: 'Today\'s setlist',
    progress: (minutes: number, goal: number) =>
      minutes === 0 ? `Your goal is ${goal} minutes. Start with the first one on the list.`
      : minutes >= goal ? `${minutes} minutes played. Daily goal reached.`
      : `${minutes} of ${goal} minutes played.`,
    minutes: (n: number) => `${n} min`,
    itemDone: 'done',
    rusty: {
      title: 'Getting rusty',
      text: (n: number) => `It has been a while since you played ${n > 1 ? 'these chords' : 'this chord'}. One quick pass fixes it.`,
      polish: 'Polish with the cards',
    },
    exercises: { title: 'Exercises', text: 'Repeat the same ones and watch your mark climb. Each one keeps its own history.' },
    /** An exercise whose lesson the person has not done yet. */
    taughtBy: (summary: string, lesson: string) => `${summary}. The lesson "${lesson}" teaches it.`,
    /** The version last practiced, before the sentence with the next goal. */
    withVariant: (name: string, goal: string) => `${name}: ${goal[0].toLowerCase()}${goal.slice(1)}`,
    tools: 'Tools',
  },
  tools: { tuner: 'Tuner', metronome: 'Metronome', amplifier: 'Amp' } as Record<string, string>,
  /** The screen of one tool or exercise. */
  tool: {
    title: 'Practice',
    back: 'Back to practice',
    toPractice: 'Back to practice',
    alreadyTuned: 'Already in tune',
    amp: 'Plug your guitar into the computer and play away.',
    notFound: 'Could not find this exercise.',
    version: 'Exercise version',
  },
  metronome: {
    unit: 'beats per minute',
    speed: 'Beats per minute',
    slower: '5 slower',
    faster: '5 faster',
    meter: 'Beats per bar',
    beats: (n: number) => `${n} beats`,
    tap: 'Tap the tempo',
  },
  stepper: { less: (label: string) => `${label}: less`, more: (label: string) => `${label}: more` },
  changes: { from: 'From', to: 'To', progress: (a: string, b: string) => `Your progress with ${a} and ${b}` },
  band: { progress: 'Your progress', about: 'Only the times the app judged you show up here: tapping the beat or listening to your guitar.' },
  /** What every timed round shares. */
  round: {
    opening: 'Opening the input',
    leftScreen: 'The round stopped because you left the screen.',
    first: 'First mark saved.',
    record: 'A new personal best.',
    fans: (n: number) => `You won ${n} ${n === 1 ? 'fan' : 'fans'}.`,
    again: 'Again',
    adjust: 'Adjust',
    seconds: (n: string) => `${n} s`,
  },
  cards: {
    whichShape: 'What is the shape?',
    nothingHeard: 'No card flipped. Check the input, use a clean sound and strum every string of the chord.',
    nothingMarked: 'No card flipped, so this round did not count.',
    inDeck: (n: number) => `${n} ${n === 1 ? 'chord' : 'chords'} in the deck`,
    more: 'Chords you have not marked yet',
    length: 'Length',
    minutes: (n: number) => `${n} ${n === 1 ? 'minute' : 'minutes'}`,
    start: 'Start',
    needTwo: 'Choose at least two chords.',
    howHeard: 'The card flips when the app recognizes the chord. It checks the overall sound, not string by string.',
    howMarked: 'Play the chord on your guitar, then press the button or the space bar. Your word counts.',
    shapeAfter: (seconds: number) => `The shape shows up by itself after ${seconds} seconds.`,
    result: (n: number, seconds: number) => `${n} ${n === 1 ? 'chord' : 'chords'} in ${seconds} seconds`,
    peeks: (n: number) => (n ? `You looked at the shape on ${n}.` : 'All without looking at the shape.'),
    slowest: 'The slowest ones',
    onlySlowest: 'Only the slow ones',
    /** Comes after the count, which is written big. */
    unit: (n: number): string => (n === 1 ? 'chord' : 'chords'),
    /** Comes before the name of the next chord. */
    next: 'Next up:',
    heard: (heard: string, wanted: string) => `That was ${heard}. The card asks for ${wanted}.`,
    play: (chord: string) => `Play ${chord}`,
    played: (chord: string) => `I played ${chord}`,
    orSpace: ', or the space bar',
    showShape: 'Show the shape',
    skip: 'Skip',
  },
  ladder: {
    firstSpeed: 'Speed of the first lap',
    slower: 'Start slower',
    faster: 'Start faster',
    start: 'Climb the ladder',
    rules: (step: number) => `Each clean lap goes up ${step} bpm, each lap with mistakes goes down ${step}. The third miss ends it.`,
    /** One more sentence on how this judge works. */
    judge: {
      mic: 'The app lets a slip or two per lap go by. Use a clean sound on your multi-effects: with distortion it loses fast notes.',
      tap: 'Only the rhythm is judged here, not the notes.',
      free: 'After each lap, you say if it came out clean.',
    },
    result: (bpm: number) => (bpm ? `Clean at ${bpm} bpm` : 'No clean lap this time'),
    hits: (right: number, total: number, tapping: boolean) => `${right} of ${total} ${tapping ? 'beats in time' : 'notes right'} on your fastest lap.`,
    noneClean: 'That is fine. Start slower and climb little by little.',
    top: (bpm: number) => `Above this the notes are too close together for the app to tell apart. To go past ${bpm}, use "I keep score".`,
    next: (bpm: number) => `Next time, go for ${bpm}.`,
    again: 'Climb again',
    silentMic: 'I did not hear a single note, so this lap did not count. Check the input and the volume.',
    silentTap: 'No taps came in, so this lap did not count.',
    starting: (bpm: number, step: number) => `Starting at ${bpm} bpm. A clean lap goes up ${step}.`,
    lap: (clean: boolean, hits: [number, number] | undefined, bpm: number) => `${clean ? 'Clean' : 'With mistakes'}${hits ? `, ${hits[0]} of ${hits[1]}` : ''}. Now ${bpm} bpm.`,
    laps: 'Laps',
    /** Read aloud after the speed of a lap. */
    lapClean: 'clean',
    lapMissed: 'with mistakes',
    lives: 'Misses you have left',
    tap: 'Tap the beat here',
    orSpace: ', or use the space bar',
    ask: (bpm: number) => `Was the lap at ${bpm} clean?`,
    askSpoken: (bpm: number) => `Was the lap at ${bpm} bpm clean?`,
    yes: 'It was clean',
    no: 'I slipped',
    resume: (bpm: number) => `Continue at ${bpm} bpm`,
    finish: 'Finish and save',
  },
  notes: {
    start: 'Start the minute',
    howHeard: 'Play the note on your guitar. The app recognizes the note, but it cannot tell which string you played: that part is up to you.',
    howScreen: 'Point at the right fret on the neck on screen. You can practice away from the guitar. Only notes found on the first try count.',
    nothingHeard: 'No note recognized. Check the input and play one string at a time, with a clean sound.',
    nothingFound: 'No note on the first try, so this round did not count.',
    heard: (heard: string, wanted: string, string: string) => `I heard ${heard}. Look for ${wanted} on the ${string}.`,
    answer: (note: string, fret: number, string: string) => `${note} is at fret ${fret} of the ${string}.`,
    otherString: (string: string, got: string) => `It should be on the ${string}. That is ${got}.`,
    otherNote: (got: string, wanted: string) => `That is ${got}. Look for ${wanted}.`,
    result: (n: number) => `${n} ${n === 1 ? 'note' : 'notes'} in one minute`,
    firstTry: (n: number, total: number) => `${n} of ${total} found on the first try.`,
    review: 'Worth another look',
    unit: (n: number): string => (n === 1 ? 'note' : 'notes'),
    /** `open` is what that string plays with no finger on it: "low E". */
    where: (note: string, string: string, open: string) => `${note}, on the ${string} (${open})`,
    skip: 'Skip and show',
    neck: 'Guitar neck, frets 0 to 12',
  },
  /** The chart with the history of an exercise. */
  evolution: {
    title: 'Your progress',
    best: 'Best',
    last: 'Latest',
    next: 'Next target',
    perMinute: 'per minute',
    empty: 'Each try becomes a dot here. Come back another day and watch the line climb.',
    chart: (n: number, goal: string) => `${n} ${n === 1 ? 'try' : 'tries'}. ${goal} Use the arrow keys to see each one.`,
    target: (v: number) => `target ${v}`,
    today: 'today',
    /** `month` goes from 0 to 11. */
    date: (day: number, month: number) => `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][month]} ${day}`,
    nothingClean: 'no clean lap',
    hits: (right: number, total: number, tapping: boolean) => `${right} of ${total} ${tapping ? 'beats' : 'right'}`,
    chords: (n: number) => `${n} chords`,
    all: (n: number) => `See all ${n} tries`,
    day: 'Day',
    result: 'Result',
    how: 'How',
  },
  /** Where the person slips the most. */
  weak: {
    title: 'Where you slip the most',
    about: 'Only what the app heard or checked counts. The number is how often you got it right lately.',
    chord: (name: string, spoken: string) => `${name}, ${spoken}`,
    change: (a: string, b: string) => `Change from ${a} to ${b}`,
    note: (note: string, string: string) => `${note} on the ${string}`,
    soundsLike: (name: string) => `Often sounds like ${name}`,
    tries: (n: number) => `${n} tries`,
    partial: 'One string often fails',
    silence: 'Often does not ring',
    late: 'You tend to be late',
    early: 'You tend to be early',
    practice: (why: string) => `${why}. Practice now`,
  },
  /** What the app keeps about the practice, on the Vest page. */
  data: {
    title: 'Practice data',
    about: 'The app writes down every right or wrong note, the timing, the chord and the session to show you where to improve.',
    withAccount: 'It goes to your account on the server and stays here too.',
    noAccount: 'Without an account, everything stays in this browser.',
    /** `shown` is `n` written for people. */
    records: (n: number, shown: string) => `${shown} ${n === 1 ? 'record' : 'records'} saved.`,
    download: 'Download records',
  },
}

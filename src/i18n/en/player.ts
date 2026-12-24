const nth = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`

/** The screen for playing: highway, controls, score and result. */
export const player = {
  /** What happened to a note. */
  outcome: {
    perfect: 'Dead on',
    almost: 'Almost',
    early: 'Early',
    late: 'Late',
    missed: 'Missed',
    notHeard: 'Not heard',
    muffled: 'Muffled',
    itWas: (target: string) => `It was ${target}`,
    heard: (note: string) => `Heard ${note}`,
    /** Which string failed in a strum that was right as a whole. */
    slips: {
      muted: (string: number) => `The ${nth(string)} string did not ring`,
      extra: (string: number) => `The ${nth(string)} string does not belong`,
      fret: (string: number) => `Check the fret on the ${nth(string)} string`,
    },
    /** `played` and `wanted` are frets; 0 is the open string. */
    wrongFret: (played: number, wanted: number) => (played === 0 ? `It rang open, and it was fret ${wanted}` : `That was fret ${played}, it was ${wanted ? `fret ${wanted}` : 'the open string'}`),
  },
  modes: { label: 'How to score it', free: 'Just play', tap: 'Tap the rhythm', mic: 'Listen to my guitar' },
  /** The big button for tapping along. `mouse` only appears where there is a keyboard. */
  tapPad: { text: 'Tap here to the rhythm', mouse: ', or use the space bar' },
  /** Practicing only a piece of the song. Bars are counted from 1. */
  piece: {
    only: (from: number, to: number) => `Practicing only bars ${from} and ${to}.`,
    practice: (from: number, to: number) => `Practice bars ${from} and ${to}, slowly`,
    whole: 'Back to the whole song',
    why: (misses: number) => `That is where you missed the most: ${misses} ${misses === 1 ? 'note' : 'notes'}.`,
  },
  result: {
    silent: {
      title: 'I heard nothing',
      mic: 'No sound came from the guitar, so this one does not count. Check the cable, the volume and the chosen input.',
      tap: 'No taps came in, so this one does not count.',
    },
    /** Nobody was judging: the person says how it went. */
    how: { title: 'How did it go?', text: 'Be honest. Your answer decides what comes back for review.', stuck: 'Got stuck a lot', close: 'Almost there', clean: 'Came out clean' },
    great: 'You killed it',
    good: 'It is coming together',
    slowDown: 'Slow it down and try again',
    /** `partial` are the strums in time where one string failed. */
    summary: (r: { pct: number; perfect: number; almost: number; partial: number; miss: number; best: number; skipped: number }) =>
      `${r.pct}% on target: ${r.perfect} dead on, ${r.almost} almost in time, ${r.partial > 0 ? `${r.partial} with a string that failed, ` : ''}${r.miss} missed. Longest streak: ${r.best}.${r.skipped ? ` You skipped ${r.skipped} ${r.skipped === 1 ? 'note, which was' : 'notes, which were'} left out of the count.` : ''}`,
    again: 'Play it again',
  },
  /** The song did not start, or stopped, because something it needs is missing. */
  stopped: { input: 'I am not hearing the guitar', recording: 'The recording did not open', useBand: 'Play with the app\'s band' },
  finished: 'I am done',
  /** The switches and the volume of each sound. */
  sounds: { recording: 'Recording', click: 'Metronome', drums: 'Drums', guide: 'Guide guitar', mine: 'My guitar' },
  volumes: { title: 'Volumes', label: 'Volume of each sound', off: 'not playing', reset: 'Back to normal' },
  stage: {
    guitar: 'Guitar showing where to press',
    highway: 'Highway with the next notes',
    preparing: 'Getting the recording ready...',
    crowd: 'Crowd',
    onFire: 'On fire!',
    combo: (n: number) => `${n} in a row`,
    repeat: 'Repeat',
    speed: 'Speed',
    slower: 'Slower',
    faster: 'Faster',
    settings: 'Settings',
  },
  timeline: {
    label: 'Song timeline',
    bar: (n: number, chords: string) => `Bar ${n}${chords ? `, ${chords}` : ''}`,
    barOf: (n: number, chords: string, total: number) => `Bar ${n} of ${total}${chords ? `, ${chords}` : ''}`,
  },
  highway: {
    title: 'Highway',
    settings: 'Highway settings',
    direction: { title: 'Highway direction', horizontal: 'Horizontal', vertical: 'Vertical' },
    directionAbout: {
      horizontal: 'Notes come from the right, like in a tab: the thinnest string is on top.',
      vertical: 'Notes come from above, toward you.',
    },
    chords: { title: 'Chords on the highway', name: 'Chord name', frets: 'Fret numbers' },
    chordsAbout: {
      name: 'A block with the name covers the strings of the chord, and the arrow shows which way to strum. Riffs and solos still use numbers.',
      frets: 'Each string shows the fret you press.',
    },
    effects: (streak: number) => `Effects: sparks on every hit and fire after ${streak} dead on in a row`,
  },
  /** The 3D guitar. */
  guitar: {
    broken: 'This browser could not open the 3D view. Turn on hardware acceleration in its settings and reload the page.',
    camera: 'Camera',
    views: { hand: 'Frets', eyes: 'My eyes', whole: 'Whole guitar' },
    hint: 'Drag to turn it, touch the strings to hear them',
  },
  fullscreen: { enter: 'Full screen', exit: 'Leave full screen', hint: 'Full screen (F)' },
}

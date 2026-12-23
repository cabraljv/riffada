/** Chord library, diagrams and the panel that hears a chord. */
export const chords = {
  title: 'Chords',
  search: 'Find a chord',
  show: 'Show',
  /** What the 3D guitar is showing, for a screen reader. */
  onNeck: (spoken: string) => `${spoken} on the fretboard`,
  unknown: (name: string) => `I do not know the chord ${name}. Write it like on a chord sheet: Am, F#m7, Cadd9, D/F#.`,
  shapes: 'Position',
  easiest: 'Easiest',
  atFret: (n: number) => `Fret ${n}`,
  autoNext: (next: string) => `Move on when I get it right. Next: ${next}`,
  polished: 'Played it, scrape off the rust',
  playedNow: 'I just played it',
  state: { new: 'Still to learn', rusty: 'Getting rusty', known: 'You know it' },
  /** The fret where a diagram starts, written beside it. There is room for 3 characters. */
  position: (fret: number) => String(fret),
  /** The app hears the chord on screen and says how each strum came out. */
  listener: {
    start: 'Listen to my guitar',
    stop: 'Stop listening',
    deaf: 'I cannot hear you',
    play: (chord: string) => `Play ${chord}`,
    strumAll: 'Strum every string of the chord on your guitar.',
    soundsLike: (heard: string) => `Sounds like ${heard}`,
    checkFingers: (chord: string) => `Check your fingers on ${chord}.`,
    clean: (chord: string) => `Clean ${chord}`,
    allRang: 'Every string rang.',
  },
  /** The panel that opens over a chord sheet. */
  peek: {
    label: (chord: string) => `Chord ${chord}`,
    on3d: 'See it on the 3D guitar',
    noShape: 'I do not have the shape of this chord yet.',
  },
}

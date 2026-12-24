import { expect, it } from 'vitest'
import { LIBRARY } from '../src/music/chords'
import { appSpelling } from '../src/music/spelling'
import { chordLabel } from '../src/music/theory'

it('reads the Brazilian spelling as the chord the app knows', () => {
  expect(['F7M', 'D4', 'C9', 'B°', 'Am7M', 'F#7M', 'D/F#', 'F7M/A'].map(appSpelling)).toEqual(['Fmaj7', 'Dsus4', 'Cadd9', 'Bdim7', 'Am(maj7)', 'F#maj7', 'D/F#', 'Fmaj7/A'])
  for (const c of LIBRARY.flatMap((g) => g.chords)) expect([appSpelling(c), appSpelling(chordLabel(c, 'brazilian'))]).toEqual([c, c])
})
it('keeps a name that says more than the app does, and what is not a chord', () => {
  expect(['Bb7(9)', 'A#', 'Fmaj7', 'N.C.', ''].map(appSpelling)).toEqual(['Bb7(9)', 'A#', 'Fmaj7', 'N.C.', ''])
})

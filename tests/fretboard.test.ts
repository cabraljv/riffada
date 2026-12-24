import { expect, it } from 'vitest'
import { likelyPosition } from '../src/music/fretboard'

it('finds the most likely slip: next string, neighboring fret or open string', () => {
  // Asked for the 5th string, fret 2, and F# sounded: the 6th string on the same fret, as in a real recording.
  expect(likelyPosition(42, { string: 1, fret: 2 }, true)).toEqual({ string: 0, fret: 2 })
  expect(likelyPosition(50, { string: 1, fret: 2 }, true)).toEqual({ string: 2, fret: 0 })
  // Only the name of the note: C# instead of the D on the 2nd string, fret 3.
  expect(likelyPosition(61, { string: 4, fret: 3 })).toEqual({ string: 4, fret: 2 })
  expect(likelyPosition(49, { string: 4, fret: 3 })).toEqual({ string: 4, fret: 2 })
})
it('the same note in another octave points to the string that sounded', () => {
  expect(likelyPosition(55, { string: 0, fret: 3 }, true)).toEqual({ string: 3, fret: 0 })
  expect(likelyPosition(59, { string: 1, fret: 2 }, true)).toEqual({ string: 4, fret: 0 })
})
it('never points to the very note that was asked for', () => {
  expect(likelyPosition(47, { string: 1, fret: 2 })).not.toEqual({ string: 1, fret: 2 })
})

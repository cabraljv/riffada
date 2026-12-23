import { expect, it } from 'vitest'
import { StringEar, type HeardNote } from '../src/audio/string-ear'
import type { Position } from '../src/music/fretboard'
import { listenTo, recordTape } from './guitarist'

/** Asks for one place on the neck, plays another and returns what the app thought. */
function askFor(wanted: Position, played: Position): HeardNote | undefined {
  const ear = new StringEar()
  const said: HeardNote[] = []
  listenTo(recordTape([{ at: 0.4, notes: [played] }], 1.6), (f) => {
    const r = ear.hear(f, wanted)
    if (r) said.push(r)
  })
  expect(said.length).toBeLessThanOrEqual(1)
  return said[0]
}

it('the string and fret that were asked for count', () => {
  for (const p of [{ string: 0, fret: 3 }, { string: 1, fret: 2 }, { string: 3, fret: 0 }, { string: 5, fret: 0 }]) expect(askFor(p, p)).toMatchObject({ ok: true, where: null })
})
it('the same note in another octave is another string: it does not count, and it points at the one that sounded', () => {
  expect(askFor({ string: 0, fret: 3 }, { string: 3, fret: 0 })).toEqual({ ok: false, midi: 55, where: { string: 3, fret: 0 } })
  expect(askFor({ string: 0, fret: 0 }, { string: 5, fret: 0 })).toMatchObject({ ok: false, midi: 64 })
})
it('the fret next to it points at the fret that was played', () => {
  expect(askFor({ string: 1, fret: 2 }, { string: 1, fret: 3 })).toEqual({ ok: false, midi: 48, where: { string: 1, fret: 3 } })
})

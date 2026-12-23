import { expect, it } from 'vitest'
import { StringEar, type HeardNote } from '../src/audio/string-ear'
import type { Position } from '../src/music/fretboard'
import { listenTo, recordTape } from './guitarist'

/** Pede uma corda, toca outra coisa e devolve o que o app achou. */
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

it('a corda e a casa pedidas valem', () => {
  for (const p of [{ string: 0, fret: 3 }, { string: 1, fret: 2 }, { string: 3, fret: 0 }, { string: 5, fret: 0 }]) expect(askFor(p, p)).toMatchObject({ ok: true, where: null })
})
it('a mesma nota em outra oitava é outra corda: não vale, e aponta qual soou', () => {
  expect(askFor({ string: 0, fret: 3 }, { string: 3, fret: 0 })).toEqual({ ok: false, midi: 55, where: { string: 3, fret: 0 } })
  expect(askFor({ string: 0, fret: 0 }, { string: 5, fret: 0 })).toMatchObject({ ok: false, midi: 64 })
})
it('casa vizinha aponta a casa tocada', () => {
  expect(askFor({ string: 1, fret: 2 }, { string: 1, fret: 3 })).toEqual({ ok: false, midi: 48, where: { string: 1, fret: 3 } })
})

import { expect, it } from 'vitest'
import { OuvidoDeCorda, type Ouvida } from '../src/audio/corda'
import type { Posicao } from '../src/music/braco'
import { escuta, grava } from './guitarrista'

/** Pede uma corda, toca outra coisa e devolve o que o app achou. */
function pede(pedida: Posicao, tocada: Posicao): Ouvida | undefined {
  const ouvido = new OuvidoDeCorda()
  const ditas: Ouvida[] = []
  escuta(grava([{ at: 0.4, notes: [tocada] }], 1.6), (f) => {
    const r = ouvido.ouve(f, pedida)
    if (r) ditas.push(r)
  })
  expect(ditas.length).toBeLessThanOrEqual(1)
  return ditas[0]
}

it('a corda e a casa pedidas valem', () => {
  for (const p of [{ string: 0, fret: 3 }, { string: 1, fret: 2 }, { string: 3, fret: 0 }, { string: 5, fret: 0 }]) expect(pede(p, p)).toMatchObject({ ok: true, onde: null })
})
it('a mesma nota em outra oitava é outra corda: não vale, e aponta qual soou', () => {
  expect(pede({ string: 0, fret: 3 }, { string: 3, fret: 0 })).toEqual({ ok: false, midi: 55, onde: { string: 3, fret: 0 } })
  expect(pede({ string: 0, fret: 0 }, { string: 5, fret: 0 })).toMatchObject({ ok: false, midi: 64 })
})
it('casa vizinha aponta a casa tocada', () => {
  expect(pede({ string: 1, fret: 2 }, { string: 1, fret: 3 })).toEqual({ ok: false, midi: 48, onde: { string: 1, fret: 3 } })
})

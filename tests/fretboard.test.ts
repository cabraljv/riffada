import { expect, it } from 'vitest'
import { likelyPosition } from '../src/music/fretboard'

it('acha o engano mais provável: corda do lado, casa vizinha ou corda solta', () => {
  // Pedia a 5ª corda, casa 2, e soou F#: a 6ª corda na mesma casa, como numa gravação de verdade.
  expect(likelyPosition(42, { string: 1, fret: 2 }, true)).toEqual({ string: 0, fret: 2 })
  expect(likelyPosition(50, { string: 1, fret: 2 }, true)).toEqual({ string: 2, fret: 0 })
  // Só o nome da nota: C# no lugar do D da 2ª corda, casa 3.
  expect(likelyPosition(61, { string: 4, fret: 3 })).toEqual({ string: 4, fret: 2 })
  expect(likelyPosition(49, { string: 4, fret: 3 })).toEqual({ string: 4, fret: 2 })
})
it('mesma nota em outra oitava aponta a corda que soou', () => {
  expect(likelyPosition(55, { string: 0, fret: 3 }, true)).toEqual({ string: 3, fret: 0 })
  expect(likelyPosition(59, { string: 1, fret: 2 }, true)).toEqual({ string: 4, fret: 0 })
})
it('nunca aponta a própria nota pedida', () => {
  expect(likelyPosition(47, { string: 1, fret: 2 })).not.toEqual({ string: 1, fret: 2 })
})

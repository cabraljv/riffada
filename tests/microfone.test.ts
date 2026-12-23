// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest'
import { aparelho } from './aparelho'

vi.mock('../src/audio/engine', async () => {
  const { contexto } = await import('./aparelho')
  return { engine: { start: () => contexto, now: 0 } }
})
import { mic } from '../src/audio/mic'

it('todo mundo que está ouvindo recebe o som e o aviso de que o cabo saiu', async () => {
  aparelho.liga()
  const [a, b, avisoA, avisoB, saiu] = Array.from({ length: 5 }, () => vi.fn())
  await mic.listen(a, avisoA)
  await mic.listen(b, avisoB)
  await mic.listen(() => {})
  const fecha = await mic.listen(() => {}, saiu)
  fecha()
  aparelho.toca(new Float32Array(1024), 1)
  expect([a, b].map((f) => f.mock.calls.length)).toEqual([1, 1])
  aparelho.solta()
  expect([avisoA, avisoB].map((f) => f.mock.calls.length)).toEqual([1, 1])
  // Quem já tinha parado de ouvir não tem o que fazer com o aviso.
  expect(saiu).not.toHaveBeenCalled()
  expect(mic.aberto).toBe(false)
})

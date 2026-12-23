// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest'

it('só conta o tempo com o app na frente', async () => {
  let agora = 1000
  let oculto = false
  vi.spyOn(performance, 'now').mockImplementation(() => agora)
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => oculto })
  const troca = (v: boolean) => {
    oculto = v
    document.dispatchEvent(new Event('visibilitychange'))
  }
  const { tempoVisivel } = await import('../src/log/tempo')
  const t0 = tempoVisivel()
  agora += 5000
  troca(true)
  agora += 3_600_000
  expect(tempoVisivel() - t0).toBe(5000)
  troca(false)
  agora += 2000
  expect(tempoVisivel() - t0).toBe(7000)
})

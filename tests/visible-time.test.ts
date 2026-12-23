// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest'

it('only counts the time with the app in front', async () => {
  let now = 1000
  let hiddenTab = false
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => hiddenTab })
  const change = (v: boolean) => {
    hiddenTab = v
    document.dispatchEvent(new Event('visibilitychange'))
  }
  const { visibleTime } = await import('../src/log/visible-time')
  const t0 = visibleTime()
  now += 5000
  change(true)
  now += 3_600_000
  expect(visibleTime() - t0).toBe(5000)
  change(false)
  now += 2000
  expect(visibleTime() - t0).toBe(7000)
})

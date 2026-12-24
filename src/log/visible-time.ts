let total = 0
let since: number | null = document.hidden ? null : performance.now()

/** Milliseconds with the app in front of the person. A dark screen or another tab does not count as practice. */
export const visibleTime = () => Math.round(total + (since === null ? 0 : performance.now() - since))

document.addEventListener('visibilitychange', () => {
  total = visibleTime()
  since = document.hidden ? null : performance.now()
})

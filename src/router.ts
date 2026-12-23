import { useSyncExternalStore } from 'react'

const read = () => location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent)
let current = read()
const subs = new Set<() => void>()
addEventListener('hashchange', () => {
  current = read()
  window.scrollTo(0, 0)
  subs.forEach((f) => f())
})

export const useRoute = () =>
  useSyncExternalStore((f) => {
    subs.add(f)
    return () => subs.delete(f)
  }, () => current)

export const href = (...parts: string[]) => `#/${parts.map(encodeURIComponent).join('/')}`
export const go = (...parts: string[]) => {
  location.hash = href(...parts)
}

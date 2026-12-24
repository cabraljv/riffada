import { useSyncExternalStore } from 'react'
import { newRoute } from './legacy/words'

export const href = (...parts: string[]) => `#/${parts.map(encodeURIComponent).join('/')}`

/** An address typed halfway ("#/100%") must not break the app. */
const decode = (s: string) => {
  try {
    return decodeURIComponent(s)
  } catch {
    return s
  }
}
const read = () => {
  const typed = location.hash.replace(/^#\/?/, '').split('/').map(decode)
  const route = newRoute(typed)
  // A link saved when the addresses were in Portuguese, like the Cifra Club bookmark.
  if (route !== typed) history.replaceState(null, '', href(...route))
  return route
}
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

export const go = (...parts: string[]) => {
  location.hash = href(...parts)
}
/** Goes without leaving a trace in the back button, for when the app changes screens by itself. */
export const replace = (...parts: string[]) => location.replace(href(...parts))

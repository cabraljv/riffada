import { useSyncExternalStore } from 'react'

/** Endereço digitado pela metade ("#/100%") não pode derrubar o app. */
const decode = (s: string) => {
  try {
    return decodeURIComponent(s)
  } catch {
    return s
  }
}
const read = () => location.hash.replace(/^#\/?/, '').split('/').map(decode)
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
/** Vai sem deixar rastro no botão de voltar, para quando o app muda de tela sozinho. */
export const troca = (...parts: string[]) => location.replace(href(...parts))

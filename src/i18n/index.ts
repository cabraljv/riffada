import { useSyncExternalStore } from 'react'
import { LANGUAGE_KEY, LANGUAGES, type Language } from './languages'
import type en from './en'

/** Every text of the app, in the shape of the English one. A language that misses a key does not pass the typecheck. */
export type Texts = typeof en

/**
 * The texts of the current language. It is a live binding: `t.common.back` always reads the language in use.
 * Read it while drawing, never in a constant at the top of a file, which would keep the language the app opened with.
 */
export let t: Texts
export let language: Language
/** For dates and numbers: "pt-BR", "en". */
export let locale: string

const listeners = new Set<() => void>()

/** Loads a language and puts it in use. `remember` is for when the person chose it. */
export async function setLanguage(code: Language, remember = true) {
  const loaded = (await LANGUAGES[code].load()).default
  t = loaded
  language = code
  locale = LANGUAGES[code].locale
  if (typeof document !== 'undefined') document.documentElement.lang = locale
  if (remember) {
    try {
      localStorage.setItem(LANGUAGE_KEY, code)
    } catch {
      // Without room to remember, it holds until the page closes.
    }
  }
  listeners.forEach((f) => f())
}

const known = (code: string | null | undefined): Language | undefined => {
  const base = code?.toLowerCase().split('-')[0]
  return base && base in LANGUAGES ? (base as Language) : undefined
}
/** What the person chose here, or the first language of the browser the app speaks. */
export function preferredLanguage(): Language {
  try {
    const chosen = known(localStorage.getItem(LANGUAGE_KEY))
    if (chosen) return chosen
  } catch {
    // Storage blocked: go by the browser.
  }
  return navigator.languages.map(known).find((l) => l !== undefined) ?? 'en'
}

/** The language in use. Whoever calls it draws again when it changes; the app is drawn from scratch by the root. */
export const useLanguage = () =>
  useSyncExternalStore((f) => {
    listeners.add(f)
    return () => listeners.delete(f)
  }, () => language)

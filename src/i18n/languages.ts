import type { Texts } from '.'

/** The choice is kept per browser, out of the account: a shared computer and a phone can speak different languages. */
export const LANGUAGE_KEY = 'riffada-language'

/**
 * To add a language: copy the folder `en`, translate it and add a line here. The typecheck points at what is missing.
 * Each language is downloaded only by who uses it. See docs/i18n.md.
 */
export const LANGUAGES = {
  en: { name: 'English', locale: 'en', load: () => import('./en') as Promise<{ default: Texts }> },
  pt: { name: 'Português', locale: 'pt-BR', load: () => import('./pt') as Promise<{ default: Texts }> },
}
export type Language = keyof typeof LANGUAGES

import { setLanguage, t, useLanguage } from '../i18n'
import { LANGUAGES, type Language } from '../i18n/languages'

/** Each language goes by its own name, so whoever does not read the current one still finds theirs. */
export function LanguagePicker() {
  const language = useLanguage()
  // The texts are downloaded when chosen. Without a connection the current language stays.
  const choose = (code: Language) => void setLanguage(code).catch(() => {})
  return (
    <select aria-label={t.home.language} value={language} onChange={(e) => choose(e.target.value as Language)}>
      {Object.entries(LANGUAGES).map(([code, l]) => <option key={code} value={code} lang={l.locale}>{l.name}</option>)}
    </select>
  )
}

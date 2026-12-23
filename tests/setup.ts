import { setLanguage } from '../src/i18n'

// The tests read the screen in English. tests/languages.test.ts covers the other languages.
await setLanguage('en', false)

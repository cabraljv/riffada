// @vitest-environment happy-dom
import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { LESSONS, STAGES } from '../src/data/curriculum'
import type { Lesson, Step } from '../src/data/types'
import { EXERCISES, GROUPS } from '../src/data/exercises'
import { PEDALBOARDS, PEDALS } from '../src/data/pedalboards'
import { GUITARS, RANKS, TROPHIES } from '../src/data/rewards'
import { SONGS } from '../src/data/songs'
import { cardsOf, rng, THEMES, THEORY, type Question } from '../src/data/theory'
import { language, locale, preferredLanguage, setLanguage, t } from '../src/i18n'
import en from '../src/i18n/en'
import { LANGUAGE_KEY, LANGUAGES, type Language } from '../src/i18n/languages'
import type { QuizText, SongText, StepText } from '../src/i18n/shape'
import { STRUMS } from '../src/music/chart'
import { LIBRARY } from '../src/music/chords'
import { SCALES } from '../src/music/scales'
import { lesson, song, step, theoryLesson } from '../src/ui/content'

const CODES = Object.keys(LANGUAGES) as Language[]
afterAll(() => setLanguage('en', false))

/** A text somebody can read: not empty, and with no value that got lost on the way. */
function readable(x: unknown, where: string) {
  expect(typeof x, where).toBe('string')
  expect((x as string).trim(), where).not.toBe('')
  expect(x, where).not.toMatch(/undefined|NaN|\[object|=>/)
}
const allReadable = (xs: unknown, where: string) => {
  expect(Array.isArray(xs) && xs.length, where).toBeGreaterThan(0)
  for (const x of xs as unknown[]) readable(x, where)
}

/** The steps that have words of their own. The others, like the parts of the guitar, are the same in every lesson. */
const hasText = (s: Step) => 'key' in s || s.t === 'chord' || s.t === 'change'
const textKey = (s: Step) => ('key' in s ? s.key : s.t === 'chord' ? s.chord : s.t === 'change' ? s.chords.join('>') : '')
const wordsOf = (l: Lesson, s: Step) => step(l.id, s as Extract<Step, { t: 'read' }>) as StepText
const sorted = (x: Iterable<string>) => [...new Set(x)].sort()

const SEEDS = 25
/** What a question asks for, without the words: it has to be the same in every language. */
function skeleton(q: Question) {
  if (q.t === 'choice') return { t: q.t, options: q.options.length, answer: q.answer, listen: q.listen, step: q.step }
  if (q.t === 'build') return { t: q.t, pieces: q.pieces.length, answer: q.answer.map((x) => q.pieces.indexOf(x)) }
  if (q.t === 'bar') return { t: q.t, target: q.target, filled: q.filled }
  if (q.t === 'number') return { t: q.t, answer: q.answer, suffix: !!q.suffix }
  if (q.t === 'keyboard') return { t: q.t, target: q.target, order: q.order, given: q.given, listen: q.listen }
  return { t: q.t, target: q.target, given: q.given }
}
const everyQuestion = () => THEORY.flatMap((l) => Object.entries(l.questions).flatMap(([k, make]) => Array.from({ length: SEEDS }, (_, seed) => ({ where: `${l.id}#${k} seed ${seed}`, q: make(rng(seed)) }))))

/**
 * The shape of a language file, one line per leaf: "music.fret()1" is a function with one parameter. A song only has `title`
 * and `artist` where the language has its own name for it, so those two may differ.
 */
function shape(x: unknown, path = ''): string[] {
  if (typeof x === 'function') return [`${path}()${x.length}`]
  if (x === null || typeof x !== 'object') return [`${path}:${typeof x}`]
  return Object.entries(x).filter(([k]) => !(/^\.catalog\.[^.]+$/.test(path) && (k === 'title' || k === 'artist'))).flatMap(([k, v]) => shape(v, `${path}.${k}`))
}

for (const code of CODES) describe(`${LANGUAGES[code].name} is complete`, () => {
  let inEnglish: ReturnType<typeof everyQuestion>
  beforeAll(async () => {
    await setLanguage('en', false)
    inEnglish = everyQuestion()
    await setLanguage(code, false)
  })

  it('has the same keys as English, and functions with the same parameters', () => {
    expect(shape(t).sort()).toEqual(shape(en).sort())
  })

  it('every stage and lesson of the tour has its text', () => {
    for (const s of STAGES) {
      const x = t.lessons[s.id]
      for (const [k, v] of Object.entries({ name: x.name, crowd: x.crowd, objective: x.objective })) readable(v, `${s.id} ${k}`)
      expect(sorted(Object.keys(x.lessons)), s.id).toEqual(sorted(s.lessons.map((l) => l.id)))
    }
    for (const l of LESSONS) {
      readable(lesson(l.id).title, l.id)
      readable(lesson(l.id).summary, l.id)
    }
  })
  it('every step of a lesson has its text', () => {
    for (const l of LESSONS) for (const s of l.steps) if (hasText(s)) {
      const where = `${l.id} ${textKey(s)}`
      const x = wordsOf(l, s)
      expect(x, where).toBeDefined()
      if (s.t === 'read') {
        const r = step(l.id, s)
        readable(r.title, where)
        allReadable(r.text, where)
        if (r.tip !== undefined) readable(r.tip, where)
      } else if (s.t === 'play') {
        readable(step(l.id, s).title, where)
        readable(step(l.id, s).text, where)
      } else if (s.t === 'quiz') {
        readable(step(l.id, s).question, where)
        readable(step(l.id, s).explain, where)
      } else if (s.t === 'chord') allReadable(step(l.id, s).tips, where)
      else if (s.t === 'change') readable(step(l.id, s).tip, where)
    }
  })
  it('a quiz has the options of the English one, and the right answer is one of them', () => {
    const english = Object.assign({}, ...Object.values(en.lessons).map((s) => s.lessons)) as Record<string, { steps: Record<string, StepText> }>
    let quizzes = 0
    for (const l of LESSONS) for (const s of l.steps) if (s.t === 'quiz') {
      const { options } = step(l.id, s)
      const where = `${l.id} ${s.key}`
      allReadable(options, where)
      expect(options.length, where).toBe((english[l.id].steps[s.key] as QuizText).options.length)
      expect(new Set(options).size, where).toBe(options.length)
      expect(options[s.answer], where).toBeDefined()
      quizzes++
    }
    expect(quizzes).toBeGreaterThan(0)
  })
  it('no text belongs to a step that does not exist', () => {
    for (const l of LESSONS) expect(sorted(Object.keys(lesson(l.id).steps)), l.id).toEqual(sorted(l.steps.filter(hasText).map(textKey)))
  })

  it('every theory theme and lesson has its text, and no text is left over', () => {
    expect(sorted(Object.keys(t.theory))).toEqual(sorted(THEMES.map((x) => x.id)))
    for (const theme of THEMES) {
      const x = t.theory[theme.id]
      readable(x.name, theme.id)
      readable(x.objective, theme.id)
      expect(sorted(Object.keys(x.lessons)), theme.id).toEqual(sorted(theme.lessons.map((l) => l.id)))
      for (const l of theme.lessons) {
        readable(theoryLesson(l.id).title, l.id)
        readable(theoryLesson(l.id).summary, l.id)
        const words = (x.lessons as Record<string, { cards: object; questions: object }>)[l.id]
        expect(sorted(Object.keys(words.questions)), l.id).toEqual(sorted(Object.keys(l.questions)))
        expect(Object.keys(words.cards).length, l.id).toBe(l.cards().length)
      }
    }
  })
  it('every theory card has a title, paragraphs and names for its sounds', () => {
    for (const l of THEORY) {
      const cards = cardsOf(l)
      expect(cards.length, l.id).toBeGreaterThan(0)
      for (const [i, c] of cards.entries()) {
        const where = `${l.id} card ${i + 1}`
        readable(c.title, where)
        allReadable(c.text, where)
        for (const s of c.listen ?? []) readable(s.name, where)
      }
    }
  })
  it('every question can be read, and no option repeats', () => {
    for (const { where, q } of everyQuestion()) {
      readable(q.question, where)
      readable(q.explain, where)
      if (q.t === 'choice') {
        allReadable(q.options, where)
        expect(new Set(q.options).size, `${where}: ${q.options}`).toBe(q.options.length)
        expect(q.options[q.answer], where).toBeDefined()
      }
      if (q.t === 'build') {
        allReadable(q.pieces, where)
        for (const x of q.answer) expect(q.pieces, where).toContain(x)
      }
    }
  })
  it('the right answer of every question is the same as in English', () => {
    const here = everyQuestion()
    expect(here.length).toBe(inEnglish.length)
    here.forEach(({ where, q }, i) => expect(skeleton(q), where).toEqual(skeleton(inEnglish[i].q)))
  })

  it('every song has a title, an artist and what to know about it', () => {
    for (const s of SONGS) for (const [k, v] of Object.entries(song(s))) readable(v, `${s.id} ${k}`)
    for (const s of SONGS) readable(song(s).about, s.id)
    expect(sorted(Object.keys(t.catalog))).toEqual(sorted(SONGS.map((s) => s.id)))
    for (const [id, x] of Object.entries(t.catalog as Record<string, SongText>)) expect(['about', 'title', 'artist'], id).toEqual(expect.arrayContaining(Object.keys(x)))
    for (const n of [1, 2, 3] as const) readable(t.songs.list.levels[n].title, `level ${n}`)
  })
  it('every exercise has a name, a summary, a tip and names for its versions', () => {
    for (const g of GROUPS) readable(t.practice.groups[g], g)
    expect(sorted(Object.keys(t.practice.exercises))).toEqual(sorted(EXERCISES.map((e) => e.id)))
    for (const e of EXERCISES) {
      const x = t.practice.exercises[e.id]
      for (const [k, v] of Object.entries({ name: x.name, summary: x.summary, tip: x.tip })) readable(v, `${e.id} ${k}`)
      // The versions made of chords are called by them. The others need a name.
      for (const v of e.variants ?? []) if (!v.chords) {
        const names = t.practice.variants
        readable(e.id === 'pentatonic' ? names.pentatonic(v.id) : names[e.id as 'cards' | 'notes'][v.id], `${e.id} ${v.id}`)
      }
    }
  })
  it('every trophy, level and guitar has a name', () => {
    expect(sorted(Object.keys(t.rewards.trophies))).toEqual(sorted(TROPHIES.map((x) => x.id)))
    for (const x of TROPHIES) {
      readable(t.rewards.trophies[x.id].name, x.id)
      readable(t.rewards.trophies[x.id].how, x.id)
    }
    expect(t.rewards.ranks.length).toBe(RANKS.length)
    allReadable(t.rewards.ranks, 'ranks')
    expect(sorted(Object.keys(t.rewards.guitars))).toEqual(sorted(GUITARS.map((x) => x.id)))
    for (const g of GUITARS) readable(t.rewards.guitars[g.id], g.id)
  })
  it('every pedal, pedalboard and amp has a name', () => {
    expect(sorted(Object.keys(t.sound.pedals))).toEqual(sorted(PEDALS))
    for (const id of PEDALS) for (const v of [t.sound.pedals[id].name, t.sound.pedals[id].about]) readable(v, id)
    expect(sorted(Object.keys(t.sound.pedalboards))).toEqual(sorted(PEDALBOARDS.map((p) => p.id)))
    for (const { id, tone } of PEDALBOARDS) {
      for (const v of [t.sound.pedalboards[id].name, t.sound.pedalboards[id].about]) readable(v, id)
      readable(t.sound.tones[tone], tone)
    }
  })
  it('every patch on the vest has a name of its own', () => {
    // A patch is called by its lesson: two with the same name could not be told apart.
    const names = [...LESSONS.map((l) => lesson(l.id).title), ...THEORY.map((l) => theoryLesson(l.id).title)]
    for (const x of names) readable(x, 'patch')
    const repeated = (xs: string[]) => xs.filter((x, i) => xs.indexOf(x) !== i)
    expect(repeated(LESSONS.map((l) => lesson(l.id).title))).toEqual([])
    expect(repeated(THEORY.map((l) => theoryLesson(l.id).title))).toEqual([])
  })
  it('strums, scales and the groups of the chord library have names', () => {
    for (const id of Object.keys(STRUMS)) readable(t.music.strums[id as keyof typeof STRUMS], id)
    for (const id of Object.keys(SCALES)) for (const v of Object.values(t.music.scales[id as keyof typeof SCALES])) readable(v, id)
    for (const g of LIBRARY) readable(t.music.library[g.id], g.id)
  })
})

describe('English has no Portuguese left', () => {
  const ACCENT = /[ãõçáéíóúâêôà]/i
  /** Names that are written like this in English too. */
  const NAMES = [
    'De Música Ligera', 'Dvořák', 'Bourrée in E minor',
    'Que País É Este', 'Legião Urbana', 'Será', 'Só os Loucos Sabem', 'Envelheço na Cidade', 'Epitáfio', 'Titãs', 'À Sua Maneira', 'Até Quando Esperar',
  ]
  const without = (s: string) => NAMES.reduce((x, name) => x.replaceAll(name, ''), s)
  const dir = resolve(import.meta.dirname, '../src/i18n/en')
  const sources = readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts')).map((f) => ({ f, source: readFileSync(join(dir, f), 'utf8') }))
  const onScreen = () => SONGS.flatMap((s) => Object.values(song(s)))
  beforeAll(() => setLanguage('en', false))

  it('in the language files', () => {
    expect(sources.length).toBeGreaterThan(20)
    // By line of the source: that also covers what is inside the functions.
    for (const { f, source } of sources) expect(source.split('\n').filter((l) => ACCENT.test(without(l))), f).toEqual([])
  })
  it('in the titles and artists of the songs', () => {
    expect(onScreen().filter((x) => ACCENT.test(without(x)))).toEqual([])
  })
  it('and every name on the allow list is still in use', () => {
    const all = [...sources.map((x) => x.source), ...onScreen()].join('\n')
    expect(NAMES.filter((x) => !all.includes(x))).toEqual([])
  })
})

describe('choosing the language', () => {
  const browser = (...languages: string[]) => vi.spyOn(navigator, 'languages', 'get').mockReturnValue(languages)
  beforeEach(() => localStorage.clear())
  afterEach(async () => {
    vi.restoreAllMocks()
    localStorage.clear()
    await setLanguage('en', false)
  })

  it('goes by the first language of the browser that the app speaks, whatever the region', () => {
    for (const code of CODES) {
      browser(LANGUAGES[code].locale)
      expect(preferredLanguage()).toBe(code)
      browser('xx-XX', code.toUpperCase(), 'en')
      expect(preferredLanguage()).toBe(code)
    }
    browser('pt-PT', 'en-US')
    expect(preferredLanguage()).toBe('pt')
    browser('en-GB', 'pt-BR')
    expect(preferredLanguage()).toBe('en')
  })
  it('falls back to English', () => {
    browser('ja-JP', 'xx')
    expect(preferredLanguage()).toBe('en')
    browser()
    expect(preferredLanguage()).toBe('en')
  })
  it('what the person chose wins over the browser', () => {
    browser('en-US')
    localStorage.setItem(LANGUAGE_KEY, 'pt')
    expect(preferredLanguage()).toBe('pt')
    browser('pt-BR')
    localStorage.setItem(LANGUAGE_KEY, 'en')
    expect(preferredLanguage()).toBe('en')
  })
  it('a stored language the app does not speak, or blocked storage, goes by the browser', () => {
    browser('pt-BR')
    localStorage.setItem(LANGUAGE_KEY, 'xx')
    expect(preferredLanguage()).toBe('pt')
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('blocked') } })
    try {
      expect(preferredLanguage()).toBe('pt')
    } finally {
      vi.unstubAllGlobals()
    }
  })
  it('puts the language in use, on the page and in the texts', async () => {
    for (const code of CODES) {
      await setLanguage(code, false)
      expect(document.documentElement.lang).toBe(LANGUAGES[code].locale)
      expect(language).toBe(code)
      expect(locale).toBe(LANGUAGES[code].locale)
      expect(t).toBe((await LANGUAGES[code].load()).default)
    }
  })
  it('only remembers it when the person chose it', async () => {
    await setLanguage('pt', false)
    expect(localStorage.getItem(LANGUAGE_KEY)).toBeNull()
    await setLanguage('pt')
    expect(localStorage.getItem(LANGUAGE_KEY)).toBe('pt')
    browser('en-US')
    expect(preferredLanguage()).toBe('pt')
  })
})

import { EXERCISES, LESSONS, now, PAGES, QUESTIONS, SKILLS, SONGS, THEORY, TOOLS, VARIANTS } from './names'

const SUFFIXES: Record<string, string> = { '7M': 'maj7', '4': 'sus4', '2': 'sus2', '9': 'add9', m7M: 'm(maj7)', '°': 'dim7', 'm7(b5)': 'm7b5', '+': 'aug' }
/** Chord names were spelled the Brazilian way: F7M is Fmaj7. */
export function newChord(name: string): string {
  const m = /^([A-G][#b]?)([^/]*)(\/[A-G][#b]?)?$/.exec(name)
  return m ? m[1] + (SUFFIXES[m[2]] ?? m[2]) + (m[3] ?? '') : name
}

const split = (text: string, at: string): [string, string] => {
  const i = text.indexOf(at)
  return i < 0 ? [text, ''] : [text.slice(0, i), text.slice(i + 1)]
}

/** "Em / F7M": the two chords of a change, in alphabetical order. */
export const newPair = (key: string) => key.split(' / ').map(newChord).sort().join(' / ')

/** "acorde:F7M", "troca:C>F7M", "teoria:t-maior#receita". */
export function newSkill(k: string): string {
  const [type, rest] = split(k, ':')
  const to = `${now(SKILLS, type)}:`
  if (type === 'acorde') return to + newChord(rest)
  if (type === 'troca') return to + rest.split('>').map(newChord).join('>')
  if (type === 'teoria') return to + now(QUESTIONS, rest)
  if (type === 'ritmo') return to + (rest === 'toque' ? 'tap' : 'guitar')
  return to + rest
}

/** Where the history of an exercise is kept: "trocas:Em / G", "notas:graves", "aranha". */
export function newDrillKey(key: string): string {
  const [id, variant] = split(key, ':')
  const to = now(EXERCISES, id)
  if (!variant) return to
  return `${to}:${id === 'trocas' ? newPair(variant) : now(VARIANTS, variant)}`
}

const SONG_PAGES: Record<string, string> = { nova: 'new', editar: 'edit', minha: 'mine' }
/** An address the app used to have, in the current words. Current addresses pass through untouched. */
export function newRoute(route: string[]): string[] {
  const [page, a, ...rest] = route
  if (!PAGES.has(page)) return route
  const to = PAGES.get(page)!
  if (a === undefined) return [to]
  if (page === 'treino') {
    if (rest[0] === 'foco') return [to, now(EXERCISES, a), 'focus', ...rest.slice(1).map(newChord)]
    if (rest[0] === 'ferrugem') return [to, now(EXERCISES, a), 'rust']
    return [to, TOOLS.get(a) ?? now(EXERCISES, a), ...rest.map((x) => (a === 'trocas' ? newChord(x) : now(VARIANTS, x)))]
  }
  if (page === 'musicas') return [to, SONG_PAGES[a] ?? now(SONGS, a), ...rest]
  if (page === 'teoria') return [to, a === 'laboratorio' ? 'lab' : a === 'misto' ? 'mixed' : now(THEORY, a), ...rest]
  if (page === 'licao') return [to, now(LESSONS, a), ...rest]
  if (page === 'acordes') return [to, newChord(a), ...rest]
  return [to, a, ...rest]
}

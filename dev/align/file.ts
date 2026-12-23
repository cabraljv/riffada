import { SONGS, type Song } from '../../src/data/songs'

/** What a recording is usually called when it is not by the title here: names in other languages, Portuguese included. */
const ALIASES: Record<string, string[]> = {
  ode: ['ode à alegria'],
  'funeral-march': ['marche funebre', 'marcha fúnebre'],
  'fifth-symphony': ['beethoven 5th symphony', '5ª sinfonia'],
  'new-world': ['from the new world', 'sinfonia do novo mundo'],
  'mountain-king': ['no salão do rei da montanha'],
  toccata: ['toccata and fugue', 'toccata e fuga', 'toccata em ré menor'],
  'fur-elise': ['pour elise'],
  'swan-lake': ['o lago dos cisnes'],
  'carol-of-the-bells': ['shchedryk'],
  bourree: ['bourree bach', 'bourrée em mi menor'],
  'hungarian-dance': ['dança húngara nº 5'],
  'turkish-march': ['rondo alla turca', 'marcha turca'],
  'happy-birthday': ['parabéns pra você'],
  'silent-night': ['noite feliz'],
  'in-the-pines': ['where did you sleep last night'],
}
/** Only letters and numbers, with no accents: "À Sua Maneira" becomes "a sua maneira". */
export const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’`´]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
/** Small words that titles and file names do not agree on, in Portuguese and in English. */
const JOINERS = new Set(['a', 'o', 'e', 'de', 'do', 'da', 'dos', 'pra', 'para', 'the', 'of', 'in', 'on', 'and', 'em', 'no', 'na', 'minha', 'your'])
const wordsOf = (s: string) => plain(s).split(' ').filter((p) => p && !JOINERS.has(p))

/** Finds out which built-in song a file is, by its name. It needs the whole title; a tie goes to the most specific one. */
export function songOfFile<T extends Pick<Song, 'id' | 'title' | 'artist'>>(file: string, songs: T[] = SONGS as unknown as T[]): T | null {
  const has = new Set(wordsOf(file.replace(/\.\w{2,4}$/, '')))
  let best: T | null = null
  let score = 0
  for (const m of songs) {
    const artist = wordsOf(m.artist).filter((p) => has.has(p)).length
    for (const name of [m.title, ...(ALIASES[m.id] ?? [])]) {
      const ps = wordsOf(name)
      if (!ps.length || !ps.every((p) => has.has(p))) continue
      const n = ps.length + artist * 0.5
      if (n > score) { score = n; best = m }
    }
  }
  return best
}

import { SONGS, type Song } from '../../src/data/songs'

/** Como a gravação costuma se chamar quando não é pelo título daqui. */
const ALIASES: Record<string, string[]> = {
  ode: ['ode to joy'],
  march: ['marche funebre', 'funeral march'],
  fifth: ['symphony no 5 beethoven', 'beethoven 5th symphony'],
  'new-world': ['from the new world', 'new world symphony'],
  mountain: ['hall of the mountain king'],
  toccata: ['toccata and fugue', 'toccata e fuga'],
  'fur-elise': ['pour elise'],
  'swan-lake': ['swan lake'],
  'carol-of-the-bells': ['shchedryk'],
  bourree: ['bourree bach'],
  'hungarian-dance': ['hungarian dance no 5'],
  'turkish-march': ['turkish march', 'rondo alla turca'],
  birthday: ['happy birthday'],
  'silent-night': ['silent night'],
  'in-the-pines': ['where did you sleep last night'],
}
/** Só letras e números, sem acento: "À Sua Maneira" vira "a sua maneira". */
export const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’`´]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
const JOINERS = new Set(['a', 'o', 'e', 'from', 'c', 'da', 'dos', 'pra', 'to', 'the', 'of', 'in', 'on', 'and', 'at', 'node', 'na', 'mine', 'your'])
const wordsOf = (s: string) => plain(s).split(' ').filter((p) => p && !JOINERS.has(p))

/** Descobre de qual música pronta é um arquivo, pelo nome dele. Precisa ter o título inteiro; empate fica com o mais específico. */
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

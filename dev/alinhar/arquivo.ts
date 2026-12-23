import { SONGS, type Song } from '../../src/data/songs'

/** Como a gravação costuma se chamar quando não é pelo título daqui. */
const OUTROS: Record<string, string[]> = {
  ode: ['ode to joy'],
  marcha: ['marche funebre', 'funeral march'],
  quinta: ['symphony no 5 beethoven', 'beethoven 5th symphony'],
  'novo-mundo': ['from the new world', 'new world symphony'],
  montanha: ['hall of the mountain king'],
  toccata: ['toccata and fugue', 'toccata e fuga'],
  'fur-elise': ['pour elise'],
  'lago-dos-cisnes': ['swan lake'],
  'carol-of-the-bells': ['shchedryk'],
  bourree: ['bourree bach'],
  'danca-hungara': ['hungarian dance no 5'],
  'marcha-turca': ['turkish march', 'rondo alla turca'],
  parabens: ['happy birthday'],
  'noite-feliz': ['silent night'],
  'in-the-pines': ['where did you sleep last night'],
}
/** Só letras e números, sem acento: "À Sua Maneira" vira "a sua maneira". */
export const simples = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’`´]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
const LIGA = new Set(['a', 'o', 'e', 'de', 'do', 'da', 'dos', 'pra', 'para', 'the', 'of', 'in', 'on', 'and', 'em', 'no', 'na', 'minha', 'your'])
const palavras = (s: string) => simples(s).split(' ').filter((p) => p && !LIGA.has(p))

/** Descobre de qual música pronta é um arquivo, pelo nome dele. Precisa ter o título inteiro; empate fica com o mais específico. */
export function musicaDoArquivo<T extends Pick<Song, 'id' | 'titulo' | 'artista'>>(arquivo: string, musicas: T[] = SONGS as unknown as T[]): T | null {
  const tem = new Set(palavras(arquivo.replace(/\.\w{2,4}$/, '')))
  let melhor: T | null = null
  let nota = 0
  for (const m of musicas) {
    const artista = palavras(m.artista).filter((p) => tem.has(p)).length
    for (const nome of [m.titulo, ...(OUTROS[m.id] ?? [])]) {
      const ps = palavras(nome)
      if (!ps.length || !ps.every((p) => tem.has(p))) continue
      const n = ps.length + artista * 0.5
      if (n > nota) { nota = n; melhor = m }
    }
  }
  return melhor
}

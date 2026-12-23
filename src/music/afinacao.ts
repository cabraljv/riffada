import { NOTES, noteName, parseChordName, TUNING } from './theory'

/** Altura das seis cordas soltas, da 6ª à 1ª. */
export type Afinacao = number[]
export const PADRAO: Afinacao = TUNING

/** Quanto tempo uma conferência vale. Depois disso a corda já pode ter cedido. */
export const VALE = 30 * 60_000
export type Conferida = { em: number; cordas: Afinacao }

export const mesma = (a: Afinacao, b: Afinacao) => a.length === b.length && a.every((m, i) => m === b[i])
/** Ainda dá para confiar: conferida há menos de 30 minutos e na afinação que a música pede. */
export const emDia = (c: Conferida | null, cordas: Afinacao, agora = Date.now()) =>
  !!c && agora - c.em >= 0 && agora - c.em < VALE && mesma(c.cordas, cordas)

const desvios = (a: Afinacao) => a.map((m, i) => m - TUNING[i])
/** Quanto a guitarra inteira subiu ou desceu: o desvio que a maioria das cordas tem. */
export function semitons(a: Afinacao): number {
  const d = desvios(a)
  return d.reduce((best, x) => (d.filter((y) => y === x).length > d.filter((y) => y === best).length ? x : best), d[d.length - 1])
}
/** O que cada corda tem além disso. Só zeros quer dizer que os desenhos de acorde continuam valendo. */
export const sobra = (a: Afinacao) => desvios(a).map((d) => d - semitons(a))

const TONS: Record<number, string> = { [-1]: 'Meio tom abaixo', [-2]: 'Um tom abaixo', [-3]: 'Um tom e meio abaixo', [-4]: 'Dois tons abaixo', 1: 'Meio tom acima', 2: 'Um tom acima' }
export function nomeAfinacao(a: Afinacao): string {
  const s = semitons(a)
  const resto = sobra(a)
  if (resto.every((x) => !x)) return s ? (TONS[s] ?? a.map(noteName).join(' ')) : 'Afinação padrão em Mi'
  if (resto[0] === -2 && resto.slice(1).every((x) => !x)) return `Drop ${noteName(a[0])}`
  return a.map(noteName).join(' ')
}

const altura = (nome: string) => parseChordName(nome[0].toUpperCase() + nome.slice(1))?.root ?? NOTES.indexOf(nome.toUpperCase())
/** A corda vai para a nota pedida mais perto: no máximo cinco semitons abaixo ou três acima, senão arrebenta. */
const perto = (pc: number, corda: number) => {
  const d = (((pc - TUNING[corda] + 5) % 12) + 12) % 12 - 5
  return d <= 3 ? TUNING[corda] + d : null
}

/** Lê o que vem depois de "Afinação:": seis notas, "Drop D" ou "meio tom abaixo". null quando não dá para entender. */
export function lerAfinacao(texto: string): Afinacao | null {
  const drop = /\bdrop\s*-?\s*([A-G][#b♯♭]?)/i.exec(texto)
  if (drop) {
    const sexta = perto(altura(drop[1]), 0)
    return sexta === null ? null : TUNING.map((m, i) => (i ? m + sexta + 2 - TUNING[0] : sexta))
  }
  const tom = /(meio|1\/2|½|um|1|dois|2)\s*tom?(?:ns)?(\s*e\s*meio)?\s*(?:\S+\s+){0,2}?(abaixo|acima)/i.exec(texto)
  if (tom) {
    const n = (/meio|1\/2|½/i.test(tom[1]) ? 1 : /dois|2/i.test(tom[1]) ? 4 : 2) + (tom[2] ? 1 : 0)
    return TUNING.map((m) => m + (/abaixo/i.test(tom[3]) ? -n : n))
  }
  if (/padr[ãa]o|standard/i.test(texto)) return [...TUNING]
  const notas = texto.match(/[A-G][#b♯♭]?|e(?![a-zà-ú])/g) ?? []
  // Sobrando letra, era uma frase e não uma lista de notas.
  if (notas.length !== 6 || /[a-zà-ú]/i.test(texto.replace(/[A-G][#b♯♭]?|e(?![a-zà-ú])/g, ''))) return null
  const cordas = notas.map((n, i) => perto(altura(n), i))
  return cordas.every((m): m is number => m !== null) ? cordas : null
}

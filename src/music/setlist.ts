import { SONGS, type Song } from '../data/songs'
import { THEORY } from '../data/teoria'
import { rustyChords, type Save } from '../state/progress'
import { chordChart, uniqueChords, type Chart } from './chart'

export type SetItem = { id: string; titulo: string; texto: string; minutos: number; rota: string[]; icon: 'afinador' | 'aranha' | 'ferrugem' | 'bateria' | 'vinil' | 'piano' }

/** Pares que valem treinar, com os acordes que a pessoa já conhece. */
const PAIRS: [string, string][] = [['Em', 'E'], ['E', 'Am'], ['E', 'A'], ['A', 'D'], ['Em', 'G'], ['G', 'D'], ['C', 'Am'], ['G', 'C'], ['Am', 'Dm'], ['D', 'Em'], ['E5', 'A5'], ['G5', 'C5'], ['C', 'F'], ['Bm', 'G']]

export function pairForToday(s: Pick<Save, 'chords' | 'trocas'>): [string, string] {
  const known = (c: string) => !!s.chords[c]
  const options = PAIRS.filter(([a, b]) => known(a) && known(b))
  if (!options.length) return ['Em', 'Am']
  const rusty = rustyChords(s.chords)
  const score = ([a, b]: [string, string]) =>
    (s.trocas[[a, b].sort().join(' / ')] ?? 0) - 25 * (Number(rusty.includes(a)) + Number(rusty.includes(b)))
  return options.reduce((best, p) => (score(p) < score(best) ? p : best))
}

export const songReady = (song: Song, known: string[]) => {
  if (song.tipo === 'riff') return song.nivel === 1 ? 0.8 : song.nivel === 2 ? 0.5 : 0.2
  const all = uniqueChords(song.chart)
  return all.filter((c) => known.includes(c)).length / all.length
}
export const songForToday = (known: string[], day: number) => {
  const sorted = [...SONGS].sort((a, b) => songReady(b, known) - songReady(a, known))
  return sorted[day % 3]
}

export function grooveChart(known: string[]): Chart {
  const pool = ['Em', 'G', 'D', 'C', 'A', 'Am', 'E'].filter((c) => known.includes(c)).slice(0, 4)
  const bars = pool.length >= 2 ? pool : ['Em', 'Em', 'E', 'E']
  return chordChart(bars.join('|'), known.length >= 6 ? 'classica' : 'baixo4', { bpm: 84, repeat: Math.ceil(16 / bars.length) })
}

export function setlist(s: Save, day = Math.floor(Date.now() / 864e5)): SetItem[] {
  const [a, b] = pairForToday(s)
  const rusty = rustyChords(s.chords)
  const theory = THEORY.find((l) => !s.teoria[l.id])
  const song = songForToday(Object.keys(s.chords), day)
  return [
    { id: 'afinar', titulo: 'Afinar', texto: 'Antes de qualquer nota', minutos: 1, rota: ['treino', 'afinador'], icon: 'afinador' },
    { id: 'aranha', titulo: 'Aranha', texto: 'Aquecimento, um dedo por casa', minutos: 2, rota: ['treino', 'aranha'], icon: 'aranha' },
    { id: 'troca', titulo: `Trocar ${a} e ${b}`, texto: rusty.includes(a) || rusty.includes(b) ? 'Estão enferrujando, hora de polir' : 'Um minuto valendo recorde', minutos: 2, rota: ['treino', 'trocas', a, b], icon: 'ferrugem' },
    { id: 'batida', titulo: 'Batida com a banda', texto: 'Seus acordes, bateria e ritmo', minutos: 4, rota: ['treino', 'batida'], icon: 'bateria' },
    ...(theory ? [{ id: 'teoria', titulo: theory.titulo, texto: 'Teoria do dia, sem a guitarra', minutos: 3, rota: ['teoria', theory.id], icon: 'piano' as const }] : []),
    { id: 'musica', titulo: song.titulo, texto: `Feche a noite com ${song.artista}`, minutos: 5, rota: ['musicas', song.id], icon: 'vinil' },
  ]
}

import { chaveDe, EXERCICIOS, type Exercicio } from '../data/exercicios'
import { SONGS, type Song } from '../data/songs'
import { THEORY } from '../data/teoria'
import type { IconName } from '../data/types'
import { rustyChords, type Save } from '../state/progress'
import { chordChart, uniqueChords, type Chart } from './chart'
import { alvo, urgencia } from './evolucao'

export type SetItem = { id: string; titulo: string; texto: string; minutos: number; rota: string[]; icon: IconName }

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
  const sorted = SONGS.map((song) => ({ song, ready: songReady(song, known) })).sort((a, b) => b.ready - a.ready)
  // Roda por todas as que já dão para tocar, não só pelas primeiras da lista.
  const pool = sorted.filter((x, i) => i < 3 || x.ready >= sorted[0].ready - 0.21)
  return pool[day % pool.length].song
}

export function grooveChart(known: string[]): Chart {
  const pool = ['Em', 'G', 'D', 'C', 'A', 'Am', 'E'].filter((c) => known.includes(c)).slice(0, 4)
  const bars = pool.length >= 2 ? pool : ['Em', 'Em', 'E', 'E']
  return chordChart(bars.join('|'), known.length >= 6 ? 'classica' : 'baixo4', { bpm: 84, repeat: Math.ceil(16 / bars.length) })
}

/** Dia pelo relógio da pessoa. Em UTC, a música do dia trocava às nove da noite. */
const localDay = (now: number) => Math.floor((now - new Date(now).getTimezoneOffset() * 60_000) / 864e5)

type Opcao = { e: Exercicio; variante?: string; urgencia: number }
/** Cada exercício liberado, na variante que mais precisa de treino. */
function opcoes(s: Save, now: number): Opcao[] {
  return EXERCICIOS.flatMap((e): Opcao[] => {
    if (e.depois && !s.lessons[e.depois]) return []
    if (e.tipo === 'cartas' || e.tipo === 'trocas') return []
    const vs = (e.variantes ?? [undefined]).filter((v) => !v?.acordes || v.acordes.every((c) => s.chords[c]))
    const list = vs.map((v) => ({ e, variante: v?.id, urgencia: urgencia(e.medida, s.treinos[chaveDe(e.id, v?.id)] ?? [], now) }))
    // Variante nova só entra depois que a anterior já foi treinada: uma novidade por vez.
    const first = list.findIndex((o) => !s.treinos[chaveDe(e.id, o.variante)])
    const open = first < 0 ? list : list.slice(0, first + 1)
    return open.length ? [open.reduce((a, b) => (b.urgencia > a.urgencia ? b : a))] : []
  }).sort((a, b) => b.urgencia - a.urgencia)
}

export function setlist(s: Save, day?: number, now = Date.now()): SetItem[] {
  const [a, b] = pairForToday(s)
  const known = Object.keys(s.chords)
  const rusty = rustyChords(s.chords, now)
  const theory = THEORY.find((l) => !s.teoria[l.id])
  const song = songForToday(known, day ?? localDay(now))
  const all = opcoes(s, now)
  const item = (o: Opcao): SetItem => ({
    id: o.e.id, titulo: o.e.nome, minutos: o.e.minutos, icon: o.e.icon, rota: ['treino', o.e.id, ...(o.variante ? [o.variante] : [])],
    texto: s.treinos[chaveDe(o.e.id, o.variante)] ? alvo(o.e.medida, s.treinos[chaveDe(o.e.id, o.variante)]).texto : o.e.resumo,
  })
  const tecnica = all.find((o) => o.e.tipo === 'escada' && (o.e.grupo === 'braco' || o.e.grupo === 'direita'))
  const resto = all.find((o) => o !== tecnica)
  const deck = known.length >= 3
  return [
    { id: 'afinar', titulo: 'Afinar', texto: 'Antes de qualquer nota', minutos: 1, rota: ['treino', 'afinador'], icon: 'afinador' },
    ...(tecnica ? [item(tecnica)] : []),
    { id: 'troca', titulo: `Trocar ${a} e ${b}`, texto: rusty.includes(a) || rusty.includes(b) ? 'Estão enferrujando, hora de polir' : 'Um minuto valendo recorde', minutos: 2, rota: ['treino', 'trocas', a, b], icon: 'ferrugem' },
    ...(deck ? [{ id: 'cartas', titulo: 'Cartas de acorde', texto: rusty.length ? 'Os enferrujados entram no baralho' : 'Um minuto com tudo o que você sabe', minutos: 2, rota: ['treino', 'cartas'], icon: 'fita' as const }] : []),
    ...(resto ? [item(resto)] : []),
    ...(theory ? [{ id: 'teoria', titulo: theory.titulo, texto: 'Teoria do dia, sem a guitarra', minutos: 3, rota: ['teoria', theory.id], icon: 'piano' as const }] : []),
    { id: 'musica', titulo: song.titulo, texto: `Feche a noite com ${song.artista}`, minutos: 5, rota: ['musicas', song.id], icon: 'vinil' },
  ]
}

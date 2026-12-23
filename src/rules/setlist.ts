import { drillKey, EXERCISES, type Exercise } from '../data/exercises'
import { SONGS, type Song } from '../data/songs'
import { THEORY } from '../data/theory'
import { chordChart, uniqueChords, type Chart } from '../music/chart'
import { nextGoal, urgency } from '../music/history'
import type { Save, SetItem } from '../types/save'
import { rustyChords } from './memory'

/** Pares que valem treinar, com os acordes que a pessoa já conhece. */
const PAIRS: [string, string][] = [['Em', 'E'], ['E', 'Am'], ['E', 'A'], ['A', 'D'], ['Em', 'G'], ['G', 'D'], ['C', 'Am'], ['G', 'C'], ['Am', 'Dm'], ['D', 'Em'], ['E5', 'A5'], ['G5', 'C5'], ['C', 'F'], ['Bm', 'G']]

export function pairForToday(s: Pick<Save, 'chords' | 'changes'>, now: number): [string, string] {
  const known = (c: string) => !!s.chords[c]
  const options = PAIRS.filter(([a, b]) => known(a) && known(b))
  if (!options.length) return ['Em', 'Am']
  const rusty = rustyChords(s.chords, now)
  const score = ([a, b]: [string, string]) =>
    (s.changes[[a, b].sort().join(' / ')] ?? 0) - 25 * (Number(rusty.includes(a)) + Number(rusty.includes(b)))
  return options.reduce((best, p) => (score(p) < score(best) ? p : best))
}

export const songReady = (song: Song, known: string[]) => {
  if (song.type === 'riff') return song.level === 1 ? 0.8 : song.level === 2 ? 0.5 : 0.2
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
  return chordChart(bars.join('|'), known.length >= 6 ? 'classic' : 'down4', { bpm: 84, repeat: Math.ceil(16 / bars.length) })
}

/** Dia pelo relógio da pessoa. Em UTC, a música do dia trocava às nove da noite. */
const localDay = (now: number) => Math.floor((now - new Date(now).getTimezoneOffset() * 60_000) / 864e5)

type Option = { e: Exercise; variant?: string; urgency: number }
/** Cada exercício liberado, na variante que mais precisa de treino. */
function options(s: Save, now: number): Option[] {
  return EXERCISES.flatMap((e): Option[] => {
    if (e.after && !s.lessons[e.after]) return []
    if (e.type === 'cards' || e.type === 'changes') return []
    const vs = (e.variants ?? [undefined]).filter((v) => !v?.chords || v.chords.every((c) => s.chords[c]))
    const list = vs.map((v) => ({ e, variant: v?.id, urgency: urgency(e.measure, s.drills[drillKey(e.id, v?.id)] ?? [], now) }))
    // Variante nova só entra depois que a anterior já foi treinada: uma novidade por vez.
    const first = list.findIndex((o) => !s.drills[drillKey(e.id, o.variant)])
    const open = first < 0 ? list : list.slice(0, first + 1)
    return open.length ? [open.reduce((a, b) => (b.urgency > a.urgency ? b : a))] : []
  }).sort((a, b) => b.urgency - a.urgency)
}

export function setlist(s: Save, day: number | undefined, now: number): SetItem[] {
  const [a, b] = pairForToday(s, now)
  const known = Object.keys(s.chords)
  const rusty = rustyChords(s.chords, now)
  const theory = THEORY.find((l) => !s.theory[l.id])
  const song = songForToday(known, day ?? localDay(now))
  const all = options(s, now)
  const item = (o: Option): SetItem => ({
    id: o.e.id, title: o.e.name, minutes: o.e.minutes, icon: o.e.icon, route: ['practice', o.e.id, ...(o.variant ? [o.variant] : [])],
    text: s.drills[drillKey(o.e.id, o.variant)] ? nextGoal(o.e.measure, s.drills[drillKey(o.e.id, o.variant)]).text : o.e.summary,
  })
  const technique = all.find((o) => o.e.type === 'ladder' && (o.e.group === 'neck' || o.e.group === 'picking'))
  const other = all.find((o) => o !== technique)
  const deck = known.length >= 3
  return [
    { id: 'tune', title: 'Afinar', text: 'Antes de qualquer nota', minutes: 1, route: ['practice', 'tuner'], icon: 'tuner' },
    ...(technique ? [item(technique)] : []),
    { id: 'change', title: `Trocar ${a} e ${b}`, text: rusty.includes(a) || rusty.includes(b) ? 'Estão enferrujando, hora de polir' : 'Um minuto valendo recorde', minutes: 2, route: ['practice', 'changes', a, b], icon: 'rust' },
    ...(deck ? [{ id: 'cards', title: 'Cartas de acorde', text: rusty.length ? 'Os enferrujados entram no baralho' : 'Um minuto com tudo o que você sabe', minutes: 2, route: ['practice', 'cards'], icon: 'tape' as const }] : []),
    ...(other ? [item(other)] : []),
    ...(theory ? [{ id: 'theory', title: theory.title, text: 'Teoria do dia, sem a guitarra', minutes: 3, route: ['theory', theory.id], icon: 'piano' as const }] : []),
    { id: 'song', title: song.title, text: `Feche a noite com ${song.artist}`, minutes: 5, route: ['songs', song.id], icon: 'vinyl' },
  ]
}

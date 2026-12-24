import { drillKey, EXERCISES, type Exercise } from '../data/exercises'
import { SONGS, type Song } from '../data/songs'
import { THEORY } from '../data/theory'
import { chordChart, uniqueChords, type Chart } from '../music/chart'
import { nextGoal, urgency } from '../music/history'
import type { Save, SetItem } from '../types/save'
import { rustyChords } from './memory'

/** Pairs worth practicing, with the chords the person already knows. */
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
  // Goes around all the ones that can already be played, not just the first of the list.
  const pool = sorted.filter((x, i) => i < 3 || x.ready >= sorted[0].ready - 0.21)
  return pool[day % pool.length].song
}

export function grooveChart(known: string[]): Chart {
  const pool = ['Em', 'G', 'D', 'C', 'A', 'Am', 'E'].filter((c) => known.includes(c)).slice(0, 4)
  const bars = pool.length >= 2 ? pool : ['Em', 'Em', 'E', 'E']
  return chordChart(bars.join('|'), known.length >= 6 ? 'classic' : 'down4', { bpm: 84, repeat: Math.ceil(16 / bars.length) })
}

/** The day by the person's own clock. In UTC, the song of the day changed at nine in the evening in Brazil. */
const localDay = (now: number) => Math.floor((now - new Date(now).getTimezoneOffset() * 60_000) / 864e5)

type Option = { e: Exercise; variant?: string; urgency: number }
/** Each unlocked exercise, in the variant that needs practice the most. */
function options(s: Save, now: number): Option[] {
  return EXERCISES.flatMap((e): Option[] => {
    if (e.after && !s.lessons[e.after]) return []
    if (e.type === 'cards' || e.type === 'changes') return []
    const vs = (e.variants ?? [undefined]).filter((v) => !v?.chords || v.chords.every((c) => s.chords[c]))
    const list = vs.map((v) => ({ e, variant: v?.id, urgency: urgency(e.measure, s.drills[drillKey(e.id, v?.id)] ?? [], now) }))
    // A new variant only comes in after the previous one has been practiced: one new thing at a time.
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
    id: o.e.id, minutes: o.e.minutes, icon: o.e.icon, route: ['practice', o.e.id, ...(o.variant ? [o.variant] : [])],
    why: s.drills[drillKey(o.e.id, o.variant)] ? { t: 'goal', goal: nextGoal(o.e.measure, s.drills[drillKey(o.e.id, o.variant)]) } : { t: 'summary' },
  })
  const technique = all.find((o) => o.e.type === 'ladder' && (o.e.group === 'neck' || o.e.group === 'picking'))
  const other = all.find((o) => o !== technique)
  const deck = known.length >= 3
  return [
    { id: 'tune', why: { t: 'tune' }, minutes: 1, route: ['practice', 'tuner'], icon: 'tuner' },
    ...(technique ? [item(technique)] : []),
    { id: 'change', why: { t: rusty.includes(a) || rusty.includes(b) ? 'rusty' : 'record' }, minutes: 2, route: ['practice', 'changes', a, b], icon: 'rust' },
    ...(deck ? [{ id: 'cards', why: { t: rusty.length ? 'rusty' as const : 'everything' as const }, minutes: 2, route: ['practice', 'cards'], icon: 'tape' as const }] : []),
    ...(other ? [item(other)] : []),
    ...(theory ? [{ id: 'theory', why: { t: 'theory' as const }, minutes: 3, route: ['theory', theory.id], icon: 'piano' as const }] : []),
    { id: 'song', why: { t: 'song' }, minutes: 5, route: ['songs', song.id], icon: 'vinyl' },
  ]
}

import { cleanPaces } from '../music/cards'
import { cleanDrills } from '../music/history'
import { isOldSave, newSave } from '../legacy/save'
import type { Save } from '../types/save'

export const EMPTY: Save = {
  v: 2, started: false, lessons: {}, chords: {}, changes: {}, fans: 0, days: {}, goalsMet: {}, trophies: {},
  songs: [], theory: {}, setlist: { day: '', done: [] }, drills: {}, paces: {}, guitar: 'sangria', leftHanded: false, capo: false, goal: 15, input: { id: '', name: '' }, cable: false, monitor: { on: false, tone: 'auto', volume: 0.8, pedals: {} }, judging: 'mic', judgingPractice: 'auto',
  highway: { direction: 'horizontal', chord: 'name', effects: true },
  volumes: { recording: 1, guide: 1, drums: 1, click: 1 },
}

/** Checks the basics of a backup before accepting it. */
export function readBackup(text: string): Save {
  const raw: unknown = JSON.parse(text)
  if (!raw || typeof raw !== 'object') throw new Error('format')
  const r = (isOldSave(raw) ? newSave(raw) : raw) as Record<string, unknown>
  if (r.v !== 2) throw new Error('format')
  for (const k of Object.keys(EMPTY) as (keyof Save)[]) {
    if (r[k] === undefined) continue
    const want = EMPTY[k]
    if (typeof r[k] !== typeof want || r[k] === null || Array.isArray(r[k]) !== Array.isArray(want)) throw new Error('format')
  }
  const s = Object.fromEntries(Object.keys(EMPTY).map((k) => [k, r[k] ?? EMPTY[k as keyof Save]])) as unknown as Save
  const { day, done } = s.setlist
  // The backup may come from another computer: the sound in the headphones comes back turned off.
  return { ...s, drills: cleanDrills(s.drills), paces: cleanPaces(s.paces), setlist: { day, done }, monitor: EMPTY.monitor }
}

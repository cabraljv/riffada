import { mergeSaves } from './account/merge'
import { isOldEvent, newEvent, newSkillCount } from './legacy/events'
import { newLink } from './legacy/link'
import { newSave } from './legacy/save'
import type { LogRecord, Skill } from './log/events'
import { ACCOUNT_KEY, GUEST_KEY, MOVED_KEY, OLD_LOG_KEY, SAVE_KEY, TUNING_KEY } from './state/keys'
import { EMPTY } from './state/progress'
import type { Save } from './types/save'

/*
 * The app used to store everything with Portuguese names, under other keys. This runs before the app loads and moves
 * what it finds to the current ones. A tab opened before the update may still be writing with the old names, so it looks
 * every time the app opens, and it only removes an old copy after the new one is stored. See docs/adr/0013.
 */

export const OLD_SAVE = 'guitar-pratice-tracker'
export const OLD_ACCOUNT = 'guitar-pratice-tracker-conta'
export const OLD_LOG = 'guitar-pratice-tracker-dados'
const OLD_MOVED = 'riffada-mudanca'
const OLD_GUEST = 'riffada-convidado'
const OLD_TUNING = 'riffada-afinacao'

type Obj = Record<string, unknown>
type Stored = { state: Partial<Save>; version: number }
const parse = (text: string | null) => (text ? (JSON.parse(text) as Obj) : null)

/** What the old version kept in localStorage, in the current words. */
export function upgradeStored(text: string): Partial<Save> {
  const { state, version } = JSON.parse(text) as { state: Obj; version: number }
  let old = state
  // Up to version 1 listening to the guitar came turned off, and almost nobody had chosen that.
  if (version < 2) old = { ...old, avaliar: 'mic' }
  // Up to version 2 the highway came upright with fret numbers, and that was stored even when nobody chose it.
  if (version < 3) old = Object.fromEntries(Object.entries(old).filter(([k]) => k !== 'pista'))
  return { ...EMPTY, ...newSave(old) }
}

/** Joins a save from somewhere else with the one already here. */
export function keepSave(old: Partial<Save>) {
  const here = parse(localStorage.getItem(SAVE_KEY)) as Stored | null
  const state = here ? mergeSaves(null, { ...EMPTY, ...here.state }, { ...EMPTY, ...old }) : old
  localStorage.setItem(SAVE_KEY, JSON.stringify({ ...(here ?? { version: 1 }), state } satisfies Stored))
}

/** Stores the new copy and only then drops the old one. When both do not fit, the old one makes room and comes back if it still fails. */
function move(from: string, store: (text: string) => void) {
  const text = localStorage.getItem(from)
  if (text === null) return
  try {
    store(text)
  } catch {
    localStorage.removeItem(from)
    try {
      store(text)
    } catch (e) {
      localStorage.setItem(from, text)
      throw e
    }
  }
  localStorage.removeItem(from)
}
const keep = (key: string, text: string) => localStorage.getItem(key) ?? localStorage.setItem(key, text)

type OldLog = { keys: number[]; events: Obj[]; skills: Obj[]; empty: () => Promise<void> }
/** The old database, or null when this browser never had one. Opening it must not create it. */
const openOldLog = () =>
  new Promise<OldLog | null>((done) => {
    const r = indexedDB.open(OLD_LOG)
    r.onupgradeneeded = () => r.transaction!.abort()
    r.onerror = r.onblocked = () => done(null)
    r.onsuccess = () => {
      const db = r.result
      db.onversionchange = () => db.close()
      const tx = db.transaction(['eventos', 'habilidades'])
      const [e, h] = [tx.objectStore('eventos'), tx.objectStore('habilidades')]
      const [keys, events, skills] = [e.getAllKeys(), e.getAll(), h.getAll()]
      tx.onerror = tx.onabort = () => done(null)
      tx.oncomplete = () => done({
        keys: keys.result as number[], events: events.result as Obj[], skills: skills.result as Obj[],
        // Emptied, not deleted: a tab that is still open keeps recording into it, and the next visit collects that too.
        empty: () => new Promise((ok) => {
          const w = db.transaction(['eventos', 'habilidades'], 'readwrite')
          w.oncomplete = w.onerror = w.onabort = () => { db.close(); ok() }
          w.objectStore('eventos').clear()
          w.objectStore('habilidades').clear()
        }),
      })
    }
  })

export const upgradeRecords = (events: [number, Obj][]) => events.map(([k, e]): [number, LogRecord] => [k, (isOldEvent(e) ? newEvent(e) : e) as LogRecord])
export const upgradeSkills = (skills: Obj[]) => skills.map((h) => newSkillCount(h) as unknown as Skill)

async function takeLog() {
  const old = await openOldLog()
  if (!old?.keys.length) return
  const { log } = await import('./log/log')
  const taken = Number(localStorage.getItem(OLD_LOG_KEY) ?? 0)
  const events = upgradeRecords(old.keys.flatMap((k, i): [number, Obj][] => (k > taken ? [[k, old.events[i]]] : [])))
  // First time: same positions, because the account knows by them what was already sent. Later, only what an old tab left.
  const ok = taken || (await log.total()) ? await log.append(events.map(([, e]) => e)) : await log.receive(events, upgradeSkills(old.skills), true)
  if (!ok) return
  localStorage.setItem(OLD_LOG_KEY, String(old.keys[old.keys.length - 1]))
  await old.empty()
}

export async function takeOldData() {
  move(OLD_MOVED, (t) => keep(MOVED_KEY, t))
  move(OLD_GUEST, (t) => keep(GUEST_KEY, t))
  move(OLD_TUNING, (t) => {
    const { em, cordas } = parse(t) ?? {}
    keep(TUNING_KEY, JSON.stringify({ at: em, strings: cordas }))
  })
  move(OLD_SAVE, (t) => keepSave(upgradeStored(t)))
  move(OLD_ACCOUNT, (t) => keep(ACCOUNT_KEY, JSON.stringify(newLink(parse(t)!))))
  await takeLog()
}

// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'
import { fillDefaults, toAccountDoc } from '../src/account/merge'
import { LESSONS } from '../src/data/curriculum'
import { EXERCISES } from '../src/data/exercises'
import { GUITARS, TROPHIES } from '../src/data/rewards'
import { SONGS } from '../src/data/songs'
import { THEORY } from '../src/data/theory'
import { newRoute, newSkill } from '../src/legacy/words'
import { addStrike, strikes, type Skill } from '../src/log/events'
import { log } from '../src/log/log'
import { STRUMS } from '../src/music/chart'
import { cleanDrills } from '../src/music/history'
import { parseChordName, chordName } from '../src/music/theory'
import { ACCOUNT_KEY, GUEST_KEY, SAVE_KEY, TUNING_KEY } from '../src/state/keys'
import { EMPTY, readBackup } from '../src/state/progress'
import { OLD_ACCOUNT, OLD_LOG, OLD_SAVE, takeOldData, upgradeRecords, upgradeSkills, upgradeStored } from '../src/take-old-data'
import type { Save } from '../src/types/save'

/*
 * The files in fixtures were written by the last version with Portuguese names, running for real: every lesson, theory
 * lesson and exercise done, every kind of event recorded. They stand for what is stored in people's browsers.
 */
const file = (name: string) => readFileSync(`tests/fixtures/${name}.json`, 'utf8')
type Old = Record<string, never>
const oldSave = JSON.parse(file('old-save')) as { state: Old; version: number }
const oldLog = JSON.parse(file('old-log')) as { eventos: Old[]; habilidades: Old[] }
const oldAccount = JSON.parse(file('old-account')) as Old
const save = upgradeStored(file('old-save')) as Save
const events = upgradeRecords(oldLog.eventos.map((e, i) => [i + 1, e])).map(([, e]) => e)
const size = (x: unknown) => Object.keys(x as object).length

describe('a save from the Portuguese version', () => {
  it('keeps every lesson, theory lesson, trophy and guitar, under ids that exist', () => {
    expect(size(save.lessons)).toBe(size(oldSave.state.lessons))
    expect(LESSONS.every((l) => save.lessons[l.id])).toBe(true)
    expect(THEORY.every((l) => save.theory[l.id])).toBe(true)
    expect(size(save.theory)).toBe(size(oldSave.state.teoria))
    expect(size(save.trophies)).toBe(size(oldSave.state.trofeus))
    expect(Object.keys(save.trophies).filter((t) => !TROPHIES.some((x) => x.id === t))).toEqual([])
    expect(GUITARS.map((g) => g.id)).toContain(save.guitar)
    expect(save.lessons['meet-guitar']).toEqual({ status: 'known', picks: 0, at: 1796918400000 })
    expect(save.lessons.tune).toEqual({ status: 'done', picks: 2, at: 1796925600000 })
  })
  it('keeps every attempt of every exercise and variant', () => {
    const keys = EXERCISES.flatMap((e) => (e.variants ? e.variants.map((v) => `${e.id}:${v.id}`) : [e.id]))
    expect(keys.filter((k) => !save.drills[k])).toEqual([])
    expect(size(save.drills)).toBe(size(oldSave.state.treinos))
    expect(cleanDrills(save.drills)).toEqual(save.drills)
    expect(save.drills['notes:low'].at(-1)).toMatchObject({ v: 12, judgedBy: 'screen', hits: [12, 14] })
    expect(save.drills.strum.at(-1)).toMatchObject({ judgedBy: 'tap', detail: { bpm: 84 } })
    expect(save.drills['cards:memory'].at(-1)).toMatchObject({ judgedBy: 'free', detail: { chords: 6 } })
  })
  it('has the same fields as a new save, with the same kinds of value', () => {
    expect(Object.keys(save).sort()).toEqual(Object.keys(EMPTY).sort())
    for (const k of Object.keys(EMPTY) as (keyof Save)[]) expect(typeof save[k], k).toBe(typeof EMPTY[k])
    expect(readBackup(JSON.stringify(save)).lessons).toEqual(save.lessons)
  })
  it('writes chord names the way the app reads them now', () => {
    expect(size(save.chords)).toBe(size(oldSave.state.chords))
    expect(Object.keys(save.chords).filter((c) => chordName(parseChordName(c)!) !== c)).toEqual([])
    expect(save.changes).toEqual({ 'Em / G': 32, 'C / Fmaj7': 18 })
    expect(save.paces).toEqual({ Fmaj7: { s: 3.2, n: 1 }, Em: { s: 1.1, n: 1 }, 'note:0:G': { s: 2, n: 1 }, 'note:5:F#': { s: 4, n: 1 } })
  })
  it('keeps settings and songs', () => {
    expect(save).toMatchObject({
      v: 2, started: true, guitar: 'thunder', leftHanded: true, capo: true, goal: 20, cable: true, judging: 'tap', input: { id: 'cube', name: 'Linha (USB-Audio)' },
      monitor: { on: true, tone: 'clean', volume: 0.6, pedals: { octave: 0.5, echo: 0.3, reverb: 0.2 } }, highway: { direction: 'vertical', chord: 'frets', effects: false },
      volumes: { recording: 0.5, guide: 0.6, drums: 0.7, click: 0.8 }, fans: oldSave.state.fas, days: oldSave.state.dias,
    })
    expect(save.songs).toMatchObject([
      { id: 'def', title: 'Outra', artist: '', text: 'C', bpm: 90, strum: 'down4', beats: 8 },
      { id: 'abc', title: 'Minha música', artist: 'Eu', strum: 'classic', beats: 4, version: 'easy', shift: -2, textScale: 1.1 },
    ])
    expect(save.songs.every((s) => s.strum in STRUMS)).toBe(true)
    expect(save.setlist.done).toEqual(['tune', 'change', 'cards', 'theory', 'song', 'spider'])
  })
  it('comes in from an old backup file, and from the account document the server still has', () => {
    expect(readBackup(JSON.stringify(oldSave.state))).toMatchObject({ fans: save.fans, lessons: save.lessons, drills: save.drills, songs: save.songs })
    expect(fillDefaults(oldAccount.base)).toEqual(toAccountDoc(save))
  })
  it('carries who judges in practice, and saves from before it follow the songs', () => {
    const chosen = { ...oldSave, state: { ...oldSave.state, avaliarTreino: 'livre' } }
    expect(upgradeStored(JSON.stringify(chosen))).toMatchObject({ judging: 'tap', judgingPractice: 'free' })
    expect(upgradeStored(JSON.stringify({ ...chosen, state: { ...chosen.state, avaliarTreino: 'auto' } })).judgingPractice).toBe('auto')
    expect(save.judgingPractice).toBe('auto')
    expect(fillDefaults(oldAccount.base)).not.toHaveProperty('judgingPractice')
  })
  it('from before the highway had settings, gets the current ones', () => {
    const v2 = JSON.stringify({ ...oldSave, version: 2 })
    expect(upgradeStored(v2).highway).toEqual(EMPTY.highway)
    expect(upgradeStored(JSON.stringify({ state: { v: 1, comecou: true, fas: 5, avaliar: 'livre' }, version: 1 }))).toMatchObject({ started: true, fans: 5, judging: 'mic', songs: [] })
  })
})

describe('the practice log from the Portuguese version', () => {
  it('adds up to the same skills when counted again', () => {
    const counted = new Map<string, Skill>()
    for (const e of events) for (const g of strikes(e)) counted.set(g.k, addStrike(counted.get(g.k), g, e.t))
    const sorted = (l: Skill[]) => [...l].sort((a, b) => (a.k < b.k ? -1 : 1))
    expect(sorted(upgradeSkills(oldLog.habilidades))).toEqual(sorted([...counted.values()]))
    expect(counted.size).toBeGreaterThanOrEqual(8)
  })
  it('keeps identity, time and session of each event', () => {
    expect(events.map((e) => [e.eid, e.t, e.sid])).toEqual(oldLog.eventos.map((e) => [e.eid, e.t, e.sid]))
    expect(new Set(events.map((e) => e.version))).toEqual(new Set([2]))
  })
  it('matches the reference the server migration is checked against', async () => {
    await expect(`${JSON.stringify(events, null, 1)}\n`).toMatchFileSnapshot('../api/testdata/events-upgraded.json')
  })
})

describe('addresses from the Portuguese version', () => {
  it.each([
    ['treino/cartas/foco/F7M', 'practice/cards/focus/Fmaj7'], ['treino/cartas/ferrugem', 'practice/cards/rust'], ['treino/trocas/C/F7M', 'practice/changes/C/Fmaj7'],
    ['treino/notas/graves', 'practice/notes/low'], ['treino/afinador', 'practice/tuner'], ['treino/pentatonica/2', 'practice/pentatonic/2'], ['treino', 'practice'],
    ['musicas/nova/{"t":"x"}', 'songs/new/{"t":"x"}'], ['musicas/minha/abc', 'songs/mine/abc'], ['musicas/noite-feliz', 'songs/silent-night'], ['musicas/zombie', 'songs/zombie'],
    ['teoria/laboratorio', 'theory/lab'], ['teoria/t-maior', 'theory/t-major'], ['licao/conheca', 'lesson/meet-guitar'], ['acordes/D4', 'chords/Dsus4'], ['colete', 'vest'], ['', ''],
  ])('%s', (from, to) => expect(newRoute(from.split('/')).join('/')).toBe(to))
  it('current ones pass through', () => {
    for (const r of ['practice/cards/focus/C', 'songs/new', 'theory/t-major', 'lesson/c', 'chords/Em', 'vest', '']) expect(newRoute(r.split('/')).join('/')).toBe(r)
  })
  it('song ids lead to songs that exist', () => {
    for (const id of ['marcha', 'quinta', 'montanha', 'parabens', 'sol-nascente']) expect(SONGS.map((s) => s.id)).toContain(newRoute(['musicas', id])[1])
  })
  it('skills', () => expect(['acorde:F7M', 'troca:C>F7M', 'casa:5/2', 'nota:6/G', 'teoria:t-maior#receita', 'ritmo:toque', 'ritmo:guitarra', 'tecnica:pm'].map(newSkill))
    .toEqual(['chord:Fmaj7', 'change:C>Fmaj7', 'fret:5/2', 'note:6/G', 'theory:t-major#recipe', 'rhythm:tap', 'rhythm:guitar', 'technique:pm']))
})

describe('opening the app after the update', () => {
  const store = (list: Old[]) => new Promise<void>((done) => {
    const r = indexedDB.open(OLD_LOG, 1)
    r.onupgradeneeded = () => {
      const e = r.result.createObjectStore('eventos', { autoIncrement: true })
      e.createIndex('t', 't')
      e.createIndex('tipo', ['tipo', 't'])
      r.result.createObjectStore('habilidades', { keyPath: 'k' })
    }
    r.onsuccess = () => {
      const tx = r.result.transaction(['eventos', 'habilidades'], 'readwrite')
      for (const e of list) tx.objectStore('eventos').add(e)
      if (list.length > 1) for (const h of oldLog.habilidades) tx.objectStore('habilidades').put(h)
      tx.oncomplete = () => { r.result.close(); done() }
    }
  })
  const read = (k: string) => JSON.parse(localStorage.getItem(k) ?? 'null') as never
  beforeEach(async () => {
    localStorage.clear()
    await log.clear()
  })

  it('moves everything once, keeping the positions the account counts by', async () => {
    localStorage.setItem(OLD_SAVE, file('old-save'))
    localStorage.setItem(OLD_ACCOUNT, file('old-account'))
    localStorage.setItem('riffada-convidado', '2026-12-20')
    localStorage.setItem('riffada-afinacao', '{"em":5,"cordas":[40,45,50,55,59,64]}')
    await store(oldLog.eventos)
    await takeOldData()
    expect(read(SAVE_KEY)).toEqual({ state: save, version: 1 })
    expect(read(ACCOUNT_KEY)).toEqual({ id: 'conta-1', name: 'joao', signedIn: true, sent: 12, version: 7, base: toAccountDoc(save), pending: null })
    expect(localStorage.getItem(GUEST_KEY)).toBe('2026-12-20')
    expect(read(TUNING_KEY)).toEqual({ at: 5, strings: [40, 45, 50, 55, 59, 64] })
    expect([OLD_SAVE, OLD_ACCOUNT, 'riffada-convidado', 'riffada-afinacao'].map((k) => localStorage.getItem(k))).toEqual([null, null, null, null])
    expect(await log.everything()).toEqual(events)
    expect((await log.nextBatch(12, 500)).list).toEqual(events.slice(12))
    expect((await log.skills()).length).toBe(oldLog.habilidades.length)

    // Nothing left to do the next time.
    await takeOldData()
    expect(await log.total()).toBe(events.length)

    // A tab that was open since before the update went on recording with the old names.
    localStorage.setItem(OLD_SAVE, JSON.stringify({ ...oldSave, state: { ...oldSave.state, fas: 99_999 } }))
    const more = { ...oldLog.eventos.find((e) => e.tipo === 'acorde')!, eid: 'evento-9999' } as unknown as Old
    await store([more])
    const before = (await log.skills()).find((h) => h.k === 'chord:Fmaj7')!.n
    await takeOldData()
    expect((read(SAVE_KEY) as { state: Save }).state).toMatchObject({ fans: 99_999, lessons: save.lessons })
    expect(await log.total()).toBe(events.length + 1)
    expect((await log.skills()).find((h) => h.k === 'chord:Fmaj7')!.n).toBe(before + 1)
  })
  it('a browser that never had the app is left alone', async () => {
    await new Promise((done) => (indexedDB.deleteDatabase(OLD_LOG).onsuccess = done))
    await takeOldData()
    expect(localStorage.length).toBe(0)
    expect((await indexedDB.databases()).map((d) => d.name)).not.toContain(OLD_LOG)
  })
  it('a save that cannot be read stays where it was', async () => {
    localStorage.setItem(OLD_SAVE, '{broken')
    await expect(takeOldData()).rejects.toThrow()
    expect(localStorage.getItem(OLD_SAVE)).toBe('{broken')
    expect(localStorage.getItem(SAVE_KEY)).toBeNull()
  })
})

// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createAccount, signIn, clearHere, sync, useAccount } from '../src/account/account'
import { useStorageStatus } from '../src/state/storage'
import { EMPTY } from '../src/state/progress'
import { ACCOUNT_KEY, SAVE_KEY } from '../src/state/keys'
import { getSave, useStore } from '../src/state/store'
import type { ImportedSong, Save } from '../src/types/save'

/** The jsonb of Postgres returns the keys by length and then in alphabetical order. */
const jsonb = (v: unknown): unknown =>
  Array.isArray(v) ? v.map(jsonb) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.length - b.length || (a < b ? -1 : 1)).map(([k, x]) => [k, jsonb(x)])) : v

type Doc = Partial<Save>
let account: { id: string; version: number; data: Doc | null }
let puts = 0
let losesAnswer = false
let offline = false
const json = (status: number, b: unknown) => new Response(JSON.stringify(b), { status, headers: { 'content-type': 'application/json' } })
vi.stubGlobal('fetch', async (url: string, o: { method: string; body?: string }) => {
  if (offline) throw new Error('network')
  if (url.endsWith('/progress')) {
    if (o.method === 'GET') return json(200, account)
    const p = JSON.parse(o.body!) as { version: number; data: Doc }
    if (p.version !== account.version) return json(409, account)
    puts++
    account = { ...account, version: account.version + 1, data: jsonb(p.data) as Doc }
    if (losesAnswer) {
      losesAnswer = false
      throw new Error('network')
    }
    return json(200, { version: account.version })
  }
  if (url.endsWith('/events')) return json(200, { rejected: [] })
  if (url.endsWith('/sign-out')) return new Response(null, { status: 204 })
  return json(200, { id: account.id, name: 'x' })
})

const song = (id: string): ImportedSong => ({ id, title: id, artist: '', text: '', bpm: 90, strum: 'down4', beats: 4, at: 1 })
const lesson = { status: 'done' as const, picks: 2, at: 5 }
const put = (s: Partial<Save>) => useStore.setState(s)
const otherDevice = (d: Doc) => (account = { ...account, version: account.version + 1, data: jsonb({ ...account.data, ...d }) as Doc })

describe('sync with the account', () => {
  beforeEach(async () => {
    offline = losesAnswer = false
    localStorage.clear()
    useStore.getState().restore({ ...EMPTY, started: true })
    account = { id: 'c1', version: 0, data: null }
    await createAccount({ name: 'x', password: 'x' })
    puts = 0
  })

  it('an idle app writes nothing', async () => {
    put({ lessons: { a: lesson }, songs: [song('m1')], drills: { spider: [{ at: 1, v: 60, judgedBy: 'mic', hits: [9, 10] }] } })
    for (let i = 0; i < 4; i++) await sync()
    expect(puts).toBe(1)
  })
  it('audio input, highway settings, volumes and the plan of the day stay on the device', async () => {
    put({ cable: true, judging: 'mic', judgingPractice: 'free', input: { id: 'c', name: 'Cube Baby' }, highway: { direction: 'horizontal', chord: 'name', effects: false }, volumes: { recording: 1.5, guide: 0.2, drums: 1, click: 1 }, setlist: { ...getSave().setlist, plan: [] } })
    await sync()
    expect(puts).toBe(0)
    expect(JSON.stringify(account.data)).not.toMatch(/Cube Baby|plan|highway|volumes|judging/)
    otherDevice({ fans: 10 })
    await sync()
    expect(getSave()).toMatchObject({ fans: 10, cable: true, judging: 'mic', judgingPractice: 'free', input: { name: 'Cube Baby' }, highway: { direction: 'horizontal', chord: 'name' }, volumes: { recording: 1.5, guide: 0.2 } })
  })
  it('what was deleted does not come back when another device synced in between', async () => {
    put({ songs: [song('m1'), song('m2')], lessons: { a: { ...lesson, status: 'known' } } })
    await sync()
    otherDevice({ fans: 10 })
    useStore.getState().removeSong('m1')
    put({ lessons: {} })
    await sync()
    expect(getSave().songs.map((m) => m.id)).toEqual(['m2'])
    expect(account.data).toMatchObject({ fans: 10, lessons: {} })
  })
  it('a tab with stale memory does not erase what the other one did', async () => {
    const stale = getSave()
    useStore.getState().finishLesson('meet-guitar', 1)
    await sync()
    const logged = localStorage.getItem(SAVE_KEY)!
    // The other tab: memory from before, but the same browser.
    put(stale)
    localStorage.setItem(SAVE_KEY, logged)
    await sync()
    expect(Object.keys(account.data!.lessons!)).toEqual(['meet-guitar'])
    expect(getSave().fans).toBeGreaterThan(0)
  })
  it('saved on the server but the answer got lost: nothing counts twice', async () => {
    put({ fans: 100, days: { d: 600 } })
    await sync()
    put({ fans: 200, days: { d: 1200 } })
    losesAnswer = true
    await sync()
    expect(useAccount.getState().state).toBe('waiting')
    put({ days: { d: 1205 } })
    await sync()
    expect(getSave()).toMatchObject({ fans: 200, days: { d: 1205 } })
    expect(account.data).toMatchObject({ fans: 200, days: { d: 1205 } })
  })
  describe('no room left in the browser', () => {
    let rejections = 0
    /** The real localStorage underneath, refusing whatever `isFull` says. */
    const tight = (isFull: (k: string, v: string) => boolean) => {
      const real = localStorage
      rejections = 0
      vi.stubGlobal('localStorage', {
        getItem: (k: string) => real.getItem(k),
        removeItem: (k: string) => real.removeItem(k),
        setItem: (k: string, v: string) => {
          if (isFull(k, v)) {
            rejections++
            throw new DOMException('full', 'QuotaExceededError')
          }
          real.setItem(k, v)
        },
      })
      return () => vi.stubGlobal('localStorage', real)
    }

    it('the link does not fit: the fans do not grow by themselves', async () => {
      const restoreStorage = tight((k, v) => k !== SAVE_KEY && v.includes('"fans"'))
      for (let i = 1; i <= 5; i++) {
        put({ fans: 100 * i })
        await sync()
      }
      restoreStorage()
      expect(rejections).toBeGreaterThan(5)
      expect(getSave().fans).toBe(500)
      expect(account.data!.fans).toBe(500)
    })
    it('the progress does not fit: the new practice stays in memory and goes up to the account', async () => {
      const restoreStorage = tight((k) => k === SAVE_KEY)
      useStore.getState().finishLesson('meet-guitar', 1)
      expect(useStorageStatus.getState().failed).toBe(true)
      await sync()
      expect(Object.keys(getSave().lessons)).toEqual(['meet-guitar'])
      expect(Object.keys(account.data!.lessons!)).toEqual(['meet-guitar'])
      restoreStorage()
      expect(rejections).toBeGreaterThan(1)
      put({ goal: 20 })
      expect(useStorageStatus.getState().failed).toBe(false)
      expect(localStorage.getItem(SAVE_KEY)).toContain('meet-guitar')
    })
    it('drops the sync copies so the progress fits', async () => {
      put({ fans: 50 })
      await sync()
      const restoreStorage = tight((k) => k === SAVE_KEY && !!localStorage.getItem(ACCOUNT_KEY)?.includes('"fans"'))
      put({ fans: 90 })
      restoreStorage()
      expect(rejections).toBe(1)
      expect(useStorageStatus.getState().failed).toBe(false)
      expect(localStorage.getItem(SAVE_KEY)).toContain('"fans":90')
      await sync()
      expect([getSave().fans, account.data!.fans]).toEqual([90, 90])
    })
  })
  it('clearing this browser does not touch the account', async () => {
    put({ fans: 500, lessons: { a: lesson } })
    await sync()
    await clearHere()
    await sync()
    expect(getSave()).toEqual(EMPTY)
    expect(account.data).toMatchObject({ fans: 500, lessons: { a: { status: 'done' } } })
    await signIn({ name: 'x', password: 'x' })
    expect(getSave().fans).toBe(500)
  })
  it('neither does clearing it offline', async () => {
    put({ fans: 500 })
    await sync()
    offline = true
    await clearHere()
    offline = false
    await sync()
    expect(account.data).toMatchObject({ fans: 500 })
    expect(useAccount.getState().name).toBeNull()
  })
  it('account deleted and created again with the same name: all the practice here goes up', async () => {
    put({ fans: 300, songs: [song('m1')] })
    await sync()
    account = { id: 'c2', version: 0, data: null }
    await signIn({ name: 'x', password: 'x' })
    expect(account.data).toMatchObject({ fans: 300, songs: [{ id: 'm1' }] })
  })
})

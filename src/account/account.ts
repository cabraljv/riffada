import { create } from 'zustand'
import type { Skill } from '../log/events'
import { log } from '../log/log'
import { onOutOfSpace } from '../state/storage'
import { equal } from '../state/equal'
import { ACCOUNT_KEY, GUEST_KEY, SAVE_KEY } from '../state/keys'
import { adoptSave, getSave, rereadSave, useStore } from '../state/store'
import { fillDefaults, toAccountDoc, mergeSaves, type AccountDoc } from './merge'

type SyncState = 'out' | 'syncing' | 'ok' | 'waiting' | 'full'
export const useAccount = create<{ name: string | null; state: SyncState; remaining: number }>(() => ({ name: null, state: 'out', remaining: 0 }))
const SIGNED_OUT = { name: null, state: 'out', remaining: 0 } as const

/** Kept per browser: whose practice this is, how far it has been sent and the last merge. */
type Link = {
  id: string
  name: string
  signedIn: boolean
  sent: number
  version: number
  base: AccountDoc | null
  /** Sent, but with no answer. If the server has exactly this, the write worked. */
  pending: AccountDoc | null
}
const readLink = (): Link | null => {
  try {
    return JSON.parse(localStorage.getItem(ACCOUNT_KEY) ?? 'null') as Link | null
  } catch {
    return null
  }
}
/** Without the base, the next merge takes the larger of each side instead of adding again. */
const withoutBase = (v: Link): Link => ({ ...v, version: 0, base: null, pending: null })
const save = (v: Link) => {
  try {
    localStorage.setItem(ACCOUNT_KEY, JSON.stringify(v))
  } catch {
    localStorage.removeItem(ACCOUNT_KEY)
    localStorage.setItem(ACCOUNT_KEY, JSON.stringify(withoutBase(v)))
  }
}
// The link holds up to two copies of the progress. If there is no room for the progress itself, they go first.
onOutOfSpace(() => {
  const v = readLink()
  if (v?.base || v?.pending) save(withoutBase(v))
})

const isGuest = () => {
  try {
    return localStorage.getItem(GUEST_KEY) !== null
  } catch {
    return false
  }
}
/**
 * Whether the person has passed the entry screen, with an account or as a guest. It is separate from `name` because the
 * session can expire in the middle of a song: that must not throw anyone out, and the entry only comes back the next time the app opens.
 */
export const useDoor = create<{ passed: boolean }>(() => ({ passed: !!readLink()?.signedIn || isGuest() }))
const openDoor = (how: 'account' | 'guest') => {
  try {
    if (how === 'account') localStorage.removeItem(GUEST_KEY)
    else localStorage.setItem(GUEST_KEY, new Date().toISOString())
  } catch {
    // Without room to remember the choice, it holds until the app closes.
  }
  useDoor.setState({ passed: true })
}
const closeDoor = () => {
  localStorage.removeItem(GUEST_KEY)
  useDoor.setState({ passed: false })
}
/** Practice without an account: everything stays in this browser only. */
export const continueAsGuest = () => openDoor('guest')

/** One tab at a time touches the link. Outside https the browser has no lock, so there it only holds within this tab. */
const exclusively = <T,>(f: () => Promise<T>): Promise<T> => (navigator.locks ? (navigator.locks.request(ACCOUNT_KEY, f) as Promise<T>) : f())

/** `code` is stable and is what the screens translate. `offline` means there was no answer from the API. */
export class ApiError extends Error {
  constructor(public status: number, public code: string, public body: unknown) {
    super(code)
  }
}

async function api<T>(method: string, route: string, body?: unknown): Promise<T> {
  let r: Response
  try {
    r = await fetch(`./api/${route}`, { method, credentials: 'same-origin', headers: body === undefined ? {} : { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) })
  } catch {
    throw new ApiError(0, 'offline', null)
  }
  const json = r.headers.get('content-type')?.includes('json') ? ((await r.json().catch(() => null)) as unknown) : null
  if (r.ok) return json as T
  throw new ApiError(r.status, (json as { error?: string } | null)?.error ?? 'offline', json)
}

/** Is there a server at this address? The app also runs as a plain site, without the API. */
export const hasServer = () => api<{ name: string | null } | null>('GET', 'me').then((r) => r !== null && 'name' in r, () => false)

const BATCH = 400
let running: Promise<void> | null = null
let again = false
let timer = 0

/** One sync at a time; requests in the middle become one more round at the end. */
export function sync(): Promise<void> {
  if (running) {
    again = true
    return running
  }
  running = exclusively(syncRound).finally(() => {
    running = null
    if (again) {
      again = false
      schedule(1000)
    }
  })
  return running
}
const schedule = (ms: number) => {
  clearTimeout(timer)
  timer = window.setTimeout(() => void sync(), ms)
}

async function syncRound() {
  // If this tab was asleep, the notice that another one practiced may not have arrived.
  rereadSave()
  const v = readLink()
  if (!v?.signedIn) return useAccount.setState(SIGNED_OUT)
  useAccount.setState({ name: v.name, state: 'syncing' })
  try {
    await syncProgress(v)
    await syncEvents(v)
    useAccount.setState({ state: 'ok', remaining: 0 })
  } catch (e) {
    const status = e instanceof ApiError ? e.status : 0
    if (status === 401) {
      save({ ...v, signedIn: false })
      return useAccount.setState(SIGNED_OUT)
    }
    const full = status === 413 || status === 507
    useAccount.setState({ state: full ? 'full' : 'waiting' })
    schedule(full ? 30 * 60_000 : status === 429 ? 120_000 : 30_000)
  }
}

type Stored = { version: number; data: Record<string, unknown> | null }
async function syncProgress(v: Link) {
  const settleOn = (version: number, base: AccountDoc) => save(Object.assign(v, { version, base, pending: null }))
  let remote = await api<Stored>('GET', 'progress')
  for (let i = 0; i < 4; i++) {
    const theirs = remote.data && fillDefaults(remote.data)
    // The last write got there and only the answer was lost: it is the base, otherwise the practice would count twice.
    if (theirs && v.pending && equal(theirs, v.pending)) settleOn(remote.version, v.pending)
    const local = getSave()
    const shared = theirs && remote.version !== v.version ? mergeSaves(v.base, local, theirs) : local
    // What the person did while the network was answering must not be overwritten: apply it now, all at once.
    adoptSave(shared)
    const here = toAccountDoc(shared)
    if (theirs && equal(here, theirs)) return settleOn(remote.version, here)
    save(Object.assign(v, { pending: here }))
    try {
      const r = await api<{ version: number }>('PUT', 'progress', { version: remote.version, data: here })
      return settleOn(r.version, here)
    } catch (e) {
      if (!(e instanceof ApiError) || e.status !== 409) throw e
      v.pending = null
      remote = e.body as Stored
    }
  }
}

async function syncEvents(v: Link) {
  for (;;) {
    const { to, list } = await log.nextBatch(v.sent, BATCH)
    if (!list.length) return
    const { rejected } = await api<{ rejected: string[] }>('POST', 'events', { now: Date.now(), events: list })
    if (rejected.length) console.warn('The server rejected practice records:', rejected)
    v.sent = to
    save(v)
    useAccount.setState({ remaining: Math.max(0, (await log.total()) - to) })
  }
}

/** Hits per skill, adding up all devices. null without an account or a network. */
export const accountSkills = (): Promise<Skill[] | null> =>
  useAccount.getState().name ? api<Skill[]>('GET', 'skills').catch(() => null) : Promise.resolve(null)

const device = () => navigator.userAgent.slice(0, 120)
export type Entry = { name: string; password: string }
type Owner = { id: string; name: string }

/** Whose practice is already in this browser, if it belongs to another account. */
export function otherOwner(name: string): string | null {
  const v = readLink()
  return v && v.name !== name.trim().toLowerCase() ? v.name : null
}

/** An account that was in this browser and is now logged out. */
export const previousAccount = () => readLink()?.name ?? null

async function linkAccount({ id, name }: Owner, emptySkill: boolean) {
  await exclusively(async () => {
    const v = readLink()
    if (v && v.name !== name && !emptySkill) {
      // Logging in to another account: the practice of the previous one is already on the server and does not mix with this one.
      // A new account is different: it starts empty, so it takes what is here instead of throwing it away.
      await log.clear()
      useStore.getState().reset()
    }
    // The same name with another id is an account deleted and made again: syncing starts from zero.
    save(v?.id === id ? { ...v, name, signedIn: true } : { id, name, signedIn: true, sent: 0, version: 0, base: null, pending: null })
  })
  useAccount.setState({ name })
  // The door only opens once the practice of the account is here: before that the app would take it for a first visit.
  await sync()
  openDoor('account')
}

export async function createAccount(c: Entry) {
  await linkAccount(await api<Owner>('POST', 'account', { ...c, device: device() }), true)
}
export async function signIn(c: Entry) {
  await linkAccount(await api<Owner>('POST', 'sign-in', { ...c, device: device() }), false)
}
/** Logs out without touching the door: the caller decides whether it closes now or after clearing the rest. */
async function endSession() {
  await sync()
  clearTimeout(timer)
  await exclusively(async () => {
    await api('POST', 'sign-out', {})
    const v = readLink()
    if (v) save({ ...v, signedIn: false })
  })
  useAccount.setState(SIGNED_OUT)
}
export async function signOut() {
  await endSession()
  closeDoor()
}
export async function deleteAccount(password: string) {
  await exclusively(async () => {
    await api('POST', 'account/delete', { password })
    localStorage.removeItem(ACCOUNT_KEY)
  })
  useAccount.setState(SIGNED_OUT)
  // The practice stays in this browser, now without an account.
  openDoor('guest')
}

/** Deletes the practice in this browser. Whoever has an account is logged out first: clearing here must not clear the server. */
export async function clearHere() {
  if (useAccount.getState().name) await endSession().catch(() => {})
  clearTimeout(timer)
  await exclusively(async () => {
    localStorage.removeItem(ACCOUNT_KEY)
    await log.clear()
    useStore.getState().reset()
  })
  useAccount.setState(SIGNED_OUT)
  closeDoor()
}

/** Turns syncing on: when opening, when something changes, when the network is back, when leaving the tab and between tabs. */
export function startSync() {
  const v = readLink()
  if (v?.signedIn) {
    useAccount.setState({ name: v.name, state: 'syncing' })
    schedule(800)
  }
  let before = toAccountDoc(getSave())
  const unsubscribe = useStore.subscribe(() => {
    if (!useAccount.getState().name) return
    const now = toAccountDoc(getSave())
    if (equal(now, before)) return
    before = now
    schedule(8000)
  })
  const soon = () => useAccount.getState().name && schedule(500)
  const onHidden = () => document.hidden && soon()
  const otherTab = (e: StorageEvent) => {
    if (e.key === SAVE_KEY) rereadSave()
    if (e.key === GUEST_KEY && e.newValue) useDoor.setState({ passed: true })
    if (e.key === ACCOUNT_KEY) {
      const w = readLink()
      if (!w?.signedIn) return useAccount.setState(SIGNED_OUT)
      if (useAccount.getState().name !== w.name) useAccount.setState({ name: w.name, state: 'ok' })
      useDoor.setState({ passed: true })
    }
  }
  addEventListener('online', soon)
  addEventListener('storage', otherTab)
  document.addEventListener('visibilitychange', onHidden)
  // Recorded notes do not touch the progress; one round per minute sends them too.
  const id = setInterval(() => useAccount.getState().state === 'ok' && void sync(), 60_000)
  return () => {
    unsubscribe()
    clearInterval(id)
    clearTimeout(timer)
    removeEventListener('online', soon)
    removeEventListener('storage', otherTab)
    document.removeEventListener('visibilitychange', onHidden)
  }
}

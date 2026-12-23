import { create } from 'zustand'
import type { Skill } from '../log/events'
import { log } from '../log/log'
import { onOutOfSpace } from '../state/storage'
import { equal } from '../state/equal'
import { ACCOUNT_KEY as CHAVE, GUEST_KEY, SAVE_KEY } from '../state/keys'
import { adoptSave, getSave, rereadSave, useStore } from '../state/store'
import { fillDefaults, toAccountDoc, mergeSaves, type AccountDoc } from './merge'

type SyncState = 'out' | 'syncing' | 'ok' | 'waiting' | 'filled'
export const useAccount = create<{ name: string | null; state: SyncState; remaining: number }>(() => ({ name: null, state: 'out', remaining: 0 }))
const SIGNED_OUT = { name: null, state: 'out', remaining: 0 } as const

/** Guardado por navegador: de quem é o treino daqui, até onde já foi enviado e a última junção. */
type Link = {
  id: string
  name: string
  signedIn: boolean
  sent: number
  version: number
  base: AccountDoc | null
  /** Mandado, mas sem resposta. Se o servidor tiver exatamente isto, a gravação deu certo. */
  pending: AccountDoc | null
}
const readLink = (): Link | null => {
  try {
    return JSON.parse(localStorage.getItem(CHAVE) ?? 'null') as Link | null
  } catch {
    return null
  }
}
/** Sem a base, a próxima junção fica com o maior de cada lado, em vez de somar de novo. */
const withoutBase = (v: Link): Link => ({ ...v, version: 0, base: null, pending: null })
const save = (v: Link) => {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(v))
  } catch {
    localStorage.removeItem(CHAVE)
    localStorage.setItem(CHAVE, JSON.stringify(withoutBase(v)))
  }
}
// O vínculo guarda até duas cópias do progresso. Se faltar lugar para o próprio progresso, elas saem primeiro.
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
 * Se a pessoa já passou pela tela de entrada, com conta ou como convidado. Fica separado de `nome` porque a sessão pode
 * vencer no meio de uma música: isso não pode tirar ninguém da tela, e a entrada só volta na próxima vez que o app abrir.
 */
export const useDoor = create<{ passed: boolean }>(() => ({ passed: !!readLink()?.signedIn || isGuest() }))
const openDoor = (how: 'account' | 'guest') => {
  try {
    if (how === 'account') localStorage.removeItem(GUEST_KEY)
    else localStorage.setItem(GUEST_KEY, new Date().toISOString())
  } catch {
    // Sem lugar para lembrar da escolha, ela vale até fechar o app.
  }
  useDoor.setState({ passed: true })
}
const closeDoor = () => {
  localStorage.removeItem(GUEST_KEY)
  useDoor.setState({ passed: false })
}
/** Treinar sem conta: tudo fica só neste navegador. */
export const continueAsGuest = () => openDoor('guest')

/** Uma aba por vez mexe no vínculo. Fora de https o navegador não tem a trava, e aí só vale para esta aba. */
const exclusively = <T,>(f: () => Promise<T>): Promise<T> => (navigator.locks ? (navigator.locks.request(CHAVE, f) as Promise<T>) : f())

export class ApiError extends Error {
  constructor(public status: number, public code: string, text: string, public body: unknown) {
    super(text)
  }
}
const OFFLINE = 'Sem conexão com o servidor. Seu treino continua guardado aqui.'

async function api<T>(method: string, route: string, body?: unknown): Promise<T> {
  let r: Response
  try {
    r = await fetch(`./api/${route}`, { method: method, credentials: 'same-origin', headers: body === undefined ? {} : { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) })
  } catch {
    throw new ApiError(0, 'network', OFFLINE, null)
  }
  const json = r.headers.get('content-type')?.includes('json') ? ((await r.json().catch(() => null)) as unknown) : null
  if (r.ok) return json as T
  const e = json as { error?: string; text?: string } | null
  throw new ApiError(r.status, e?.error ?? 'network', e?.text ?? OFFLINE, json)
}

/** Existe servidor neste endereço? O app também roda como site puro, sem API. */
export const hasServer = () => api<{ name: string | null } | null>('GET', 'me').then((r) => r !== null && 'name' in r, () => false)

const BATCH = 400
let running: Promise<void> | null = null
let again = false
let timer = 0

/** Uma sincronização por vez; pedidos no meio viram mais uma rodada no fim. */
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
  // Com a aba dormindo, o aviso de que outra treinou pode não ter chegado.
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
    const filled = status === 413 || status === 507
    useAccount.setState({ state: filled ? 'filled' : 'waiting' })
    schedule(filled ? 30 * 60_000 : status === 429 ? 120_000 : 30_000)
  }
}

type Stored = { version: number; data: Record<string, unknown> | null }
async function syncProgress(v: Link) {
  const settleOn = (version: number, base: AccountDoc) => save(Object.assign(v, { version, base, pending: null }))
  let remote = await api<Stored>('GET', 'progress')
  for (let i = 0; i < 4; i++) {
    const theirs = remote.data && fillDefaults(remote.data)
    // A última gravação chegou lá e só a resposta se perdeu: ela é a base, senão o treino contaria em dobro.
    if (theirs && v.pending && equal(theirs, v.pending)) settleOn(remote.version, v.pending)
    const local = getSave()
    const shared = theirs && remote.version !== v.version ? mergeSaves(v.base, local, theirs) : local
    // O que a pessoa fez enquanto a rede respondia não pode ser pisado: aplica já, de uma vez.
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
    if (rejected.length) console.warn('O servidor recusou registros de treino:', rejected)
    v.sent = to
    save(v)
    useAccount.setState({ remaining: Math.max(0, (await log.total()) - to) })
  }
}

/** Acertos por habilidade somando todos os aparelhos. null sem conta ou sem rede. */
export const accountSkills = (): Promise<Skill[] | null> =>
  useAccount.getState().name ? api<Skill[]>('GET', 'skills').catch(() => null) : Promise.resolve(null)

const device = () => navigator.userAgent.slice(0, 120)
export type Entry = { name: string; password: string }
type Owner = { id: string; name: string }

/** De quem é o treino que já está neste navegador, se for de outra conta. */
export function otherOwner(name: string): string | null {
  const v = readLink()
  return v && v.name !== name.trim().toLowerCase() ? v.name : null
}

/** Conta que já esteve neste navegador e agora está fora. */
export const previousAccount = () => readLink()?.name ?? null

async function linkAccount({ id, name }: Owner, emptySkill: boolean) {
  await exclusively(async () => {
    const v = readLink()
    if (v && v.name !== name && !emptySkill) {
      // Entrar em outra conta: o treino da anterior já está no servidor e não se mistura com o desta.
      // Conta nova é diferente: nasce vazia, então leva o que está aqui em vez de jogar fora.
      await log.clear()
      useStore.getState().reset()
    }
    // Mesmo nome com outro id é uma conta apagada e refeita: começa a sincronia do zero.
    save(v?.id === id ? { ...v, name, signedIn: true } : { id, name, signedIn: true, sent: 0, version: 0, base: null, pending: null })
  })
  useAccount.setState({ name })
  // A porta só abre com o treino da conta já aqui: antes disso o app acharia que é a primeira visita.
  await sync()
  openDoor('account')
}

export async function createAccount(c: Entry) {
  await linkAccount(await api<Owner>('POST', 'account', { ...c, device: device() }), true)
}
export async function signIn(c: Entry) {
  await linkAccount(await api<Owner>('POST', 'sign-in', { ...c, device: device() }), false)
}
/** Sai da conta sem mexer na porta: quem chama decide se ela fecha agora ou depois de limpar o resto. */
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
    localStorage.removeItem(CHAVE)
  })
  useAccount.setState(SIGNED_OUT)
  // O treino continua neste navegador, agora sem conta.
  openDoor('guest')
}

/** Apaga o treino deste navegador. Quem tem conta sai dela antes: zerar aqui não pode zerar o servidor. */
export async function clearHere() {
  if (useAccount.getState().name) await endSession().catch(() => {})
  clearTimeout(timer)
  await exclusively(async () => {
    localStorage.removeItem(CHAVE)
    await log.clear()
    useStore.getState().reset()
  })
  useAccount.setState(SIGNED_OUT)
  closeDoor()
}

/** Liga a sincronização: ao abrir, ao mudar algo, ao voltar a rede, ao sair da aba e entre abas. */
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
    if (e.key === CHAVE) {
      const w = readLink()
      if (!w?.signedIn) return useAccount.setState(SIGNED_OUT)
      if (useAccount.getState().name !== w.name) useAccount.setState({ name: w.name, state: 'ok' })
      useDoor.setState({ passed: true })
    }
  }
  addEventListener('online', soon)
  addEventListener('storage', otherTab)
  document.addEventListener('visibilitychange', onHidden)
  // Notas gravadas não mexem no progresso; uma volta por minuto leva elas também.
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

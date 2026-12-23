// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../src/ui/Guitar3D', async (real) => ({ ...(await real<object>()), Guitar3D: () => null }))

import { deleteAccount, createAccount, clearHere, signOut, sync, useAccount, useDoor } from '../src/account/account'
import { Entry } from '../src/pages/Entry'
import { ACCOUNT_KEY, GUEST_KEY } from '../src/state/keys'
import { EMPTY } from '../src/state/progress'
import { getSave, useStore } from '../src/state/store'

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
const json = (status: number, b: unknown) => new Response(JSON.stringify(b), { status, headers: { 'content-type': 'application/json' } })
let offline = false
let expired = false
let stored: { version: number; data: unknown }
let requests: [string, unknown][] = []
vi.stubGlobal('fetch', async (url: string, o: { method: string; body?: string }) => {
  if (offline) throw new Error('network')
  const route = url.replace('./api/', '')
  const body = o.body && (JSON.parse(o.body) as Record<string, unknown>)
  requests.push([`${o.method} ${route}`, body])
  if (route === 'me') return json(200, { name: null })
  if (route === 'sign-in' && (body as { password: string }).password !== 'right-password') return json(401, { error: 'credentials', text: 'Nome ou senha não conferem.' })
  if (route === 'sign-in' || route === 'account') return json(200, { id: 'c1', name: (body as { name: string }).name })
  if (expired) return json(401, { error: 'login', text: 'Entre de novo.' })
  if (route === 'progress' && o.method === 'GET') return json(200, stored)
  if (route === 'progress') {
    stored = { version: stored.version + 1, data: (body as { data: unknown }).data }
    return json(200, { version: stored.version })
  }
  if (route === 'events') return json(200, { rejected: [] })
  return new Response(null, { status: 204 })
})

const box = document.createElement('div')
document.body.append(box)
let rootMidi: ReturnType<typeof createRoot>
const open = async () => {
  rootMidi = createRoot(box)
  await act(async () => rootMidi.render(<Entry />))
}
const button = (text: string) => [...box.querySelectorAll('button')].find((b) => b.textContent === text)!
const click = (text: string) => act(async () => button(text).click())
const write = (name: string, v: string) => act(async () => {
  const x = box.querySelector<HTMLInputElement>(`input[name=${name}]`)!
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(x, v)
  x.dispatchEvent(new Event('input', { bubbles: true }))
})
const submitForm = async () => {
  await act(async () => void box.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })))
  // Acaba quando a porta abre ou quando aparece um erro. O act vazio deixa o React desenhar entre uma olhada e outra.
  await vi.waitFor(async () => {
    await act(async () => {})
    expect(passed() || !!box.querySelector('[role=alert]')).toBe(true)
  })
}
const passed = () => useDoor.getState().passed

beforeEach(() => {
  offline = expired = false
  requests = []
  stored = { version: 0, data: null }
  localStorage.clear()
  useStore.getState().restore(EMPTY)
  useAccount.setState({ name: null, state: 'out', remaining: 0 })
  useDoor.setState({ passed: false })
})
afterEach(async () => {
  await act(async () => rootMidi?.unmount())
})

describe('tela de entrada', () => {
  it('convidado passa sem falar com o servidor, e a escolha fica guardada', async () => {
    await open()
    requests = []
    await click('Continuar como convidado')
    expect([passed(), requests, localStorage.getItem(ACCOUNT_KEY)]).toEqual([true, [], null])
    expect(localStorage.getItem(GUEST_KEY)).toBeTruthy()
  })
  it('cria a conta só com usuário e senha, e leva o treino que já estava aqui', async () => {
    useStore.setState({ started: true, fans: 300 })
    await open()
    await write('username', 'joao')
    await write('password', 'right-password')
    await submitForm()
    expect(requests.find(([r]) => r === 'POST account')![1]).toEqual({ name: 'joao', password: 'right-password', device: expect.any(String) })
    expect(stored.data).toMatchObject({ started: true, fans: 300 })
    expect([passed(), useAccount.getState().name]).toEqual([true, 'joao'])
  })
  it('entrar traz o treino da conta antes de abrir a porta', async () => {
    stored = { version: 3, data: { started: true, fans: 700 } }
    const rightAway: boolean[] = []
    const unsubscribe = useDoor.subscribe((s) => s.passed && rightAway.push(getSave().started))
    await open()
    await click('Já tenho conta')
    await write('username', 'joao')
    await write('password', 'right-password')
    await submitForm()
    unsubscribe()
    expect([rightAway, getSave().fans]).toEqual([[true], 700])
  })
  it('senha errada avisa e não deixa passar', async () => {
    await open()
    await click('Já tenho conta')
    await write('username', 'joao')
    await write('password', 'wrong-password')
    await submitForm()
    expect(box.querySelector('[role=alert]')!.textContent).toBe('Nome ou senha não conferem.')
    expect(passed()).toBe(false)
  })
  it('sem servidor sobra o convidado', async () => {
    offline = true
    await open()
    expect(box.querySelector('form')).toBeNull()
    expect(box.textContent).toContain('Sem conexão com o servidor')
    await click('Continuar como convidado')
    expect(passed()).toBe(true)
  })
})

describe('porta depois de entrar', () => {
  beforeEach(() => createAccount({ name: 'joao', password: 'right-password' }))

  it('sair volta para a entrada, já com o usuário preenchido', async () => {
    await signOut()
    expect(passed()).toBe(false)
    await open()
    expect(box.querySelector<HTMLInputElement>('input[name=username]')!.value).toBe('joao')
    expect(button('Já tenho conta').getAttribute('aria-checked')).toBe('true')
  })
  it('sessão vencida não tira ninguém da tela', async () => {
    expired = true
    await sync()
    expect([useAccount.getState().name, passed()]).toEqual([null, true])
    // Na próxima abertura, sim.
    expect(localStorage.getItem(GUEST_KEY)).toBeNull()
    expect(JSON.parse(localStorage.getItem(ACCOUNT_KEY)!)).toMatchObject({ signedIn: false })
  })
  it('apagar a conta deixa a pessoa como convidada, com o treino', async () => {
    useStore.setState({ fans: 50 })
    await deleteAccount('right-password')
    expect([passed(), getSave().fans, localStorage.getItem(ACCOUNT_KEY)]).toEqual([true, 50, null])
    expect(localStorage.getItem(GUEST_KEY)).toBeTruthy()
  })
  it('apagar tudo deste navegador volta para a entrada sem lembrar de ninguém', async () => {
    await clearHere()
    expect([passed(), localStorage.getItem(ACCOUNT_KEY), localStorage.getItem(GUEST_KEY)]).toEqual([false, null, null])
  })
})

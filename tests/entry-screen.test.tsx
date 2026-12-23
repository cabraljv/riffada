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
  if (route === 'sign-in' && (body as { password: string }).password !== 'right-password') return json(401, { error: 'credentials' })
  if (route === 'sign-in' || route === 'account') return json(200, { id: 'c1', name: (body as { name: string }).name })
  if (expired) return json(401, { error: 'login' })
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
let root: ReturnType<typeof createRoot>
const open = async () => {
  root = createRoot(box)
  await act(async () => root.render(<Entry />))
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
  // Done when the door opens or an error shows up. The empty act lets React draw between one look and the next.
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
  await act(async () => root?.unmount())
})

describe('entry screen', () => {
  it('a guest gets in without talking to the server, and the choice is remembered', async () => {
    await open()
    requests = []
    await click('Continue as a guest')
    expect([passed(), requests, localStorage.getItem(ACCOUNT_KEY)]).toEqual([true, [], null])
    expect(localStorage.getItem(GUEST_KEY)).toBeTruthy()
  })
  it('creates the account with just a username and password, and takes along the practice already here', async () => {
    useStore.setState({ started: true, fans: 300 })
    await open()
    await write('username', 'joao')
    await write('password', 'right-password')
    await submitForm()
    expect(requests.find(([r]) => r === 'POST account')![1]).toEqual({ name: 'joao', password: 'right-password', device: expect.any(String) })
    expect(stored.data).toMatchObject({ started: true, fans: 300 })
    expect([passed(), useAccount.getState().name]).toEqual([true, 'joao'])
  })
  it('logging in brings the practice of the account before opening the door', async () => {
    stored = { version: 3, data: { started: true, fans: 700 } }
    const rightAway: boolean[] = []
    const unsubscribe = useDoor.subscribe((s) => s.passed && rightAway.push(getSave().started))
    await open()
    await click('I have an account')
    await write('username', 'joao')
    await write('password', 'right-password')
    await submitForm()
    unsubscribe()
    expect([rightAway, getSave().fans]).toEqual([[true], 700])
  })
  it('a wrong password says so and does not let you in', async () => {
    await open()
    await click('I have an account')
    await write('username', 'joao')
    await write('password', 'wrong-password')
    await submitForm()
    expect(box.querySelector('[role=alert]')!.textContent).toBe('Wrong name or password.')
    expect(passed()).toBe(false)
  })
  it('without a server there is still the guest', async () => {
    offline = true
    await open()
    expect(box.querySelector('form')).toBeNull()
    expect(box.textContent).toContain('No connection to the server')
    await click('Continue as a guest')
    expect(passed()).toBe(true)
  })
})

describe('the door after logging in', () => {
  beforeEach(() => createAccount({ name: 'joao', password: 'right-password' }))

  it('logging out goes back to the entry screen, with the username filled in', async () => {
    await signOut()
    expect(passed()).toBe(false)
    await open()
    expect(box.querySelector<HTMLInputElement>('input[name=username]')!.value).toBe('joao')
    expect(button('I have an account').getAttribute('aria-checked')).toBe('true')
  })
  it('an expired session does not throw anyone off the screen', async () => {
    expired = true
    await sync()
    expect([useAccount.getState().name, passed()]).toEqual([null, true])
    // The next time the app opens, it does.
    expect(localStorage.getItem(GUEST_KEY)).toBeNull()
    expect(JSON.parse(localStorage.getItem(ACCOUNT_KEY)!)).toMatchObject({ signedIn: false })
  })
  it('deleting the account leaves the person as a guest, with the practice', async () => {
    useStore.setState({ fans: 50 })
    await deleteAccount('right-password')
    expect([passed(), getSave().fans, localStorage.getItem(ACCOUNT_KEY)]).toEqual([true, 50, null])
    expect(localStorage.getItem(GUEST_KEY)).toBeTruthy()
  })
  it('deleting everything in this browser goes back to the entry screen, remembering no one', async () => {
    await clearHere()
    expect([passed(), localStorage.getItem(ACCOUNT_KEY), localStorage.getItem(GUEST_KEY)]).toEqual([false, null, null])
  })
})

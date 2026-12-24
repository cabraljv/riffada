// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { APP_ADDRESS, FIRST_ADDRESS, PAGE_ADDRESS } from '../src/addresses'
import { bringFromOldAddress } from '../src/old-address'
import { ACCOUNT_KEY, MOVED_KEY, SAVE_KEY } from '../src/state/keys'

const save = (fas: number) => JSON.stringify({ state: { v: 1, comecou: true, fas }, version: 3 })
const NOTHING = { type: 'luggage', complete: true, save: null, account: null, pass: null, moved: false, events: [], skills: [] }
/** What each old address answers; one that is missing never answers. */
let answers: Record<string, object>
let asked: string[]
const fans = () => (JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null') as { state: { fans: number } } | null)?.state.fans

beforeEach(() => {
  ;(window as unknown as { happyDOM: { setURL: (u: string) => void } }).happyDOM.setURL(`${APP_ADDRESS}/`)
  localStorage.clear()
  document.body.innerHTML = ''
  answers = { [PAGE_ADDRESS]: NOTHING, [FIRST_ADDRESS]: NOTHING }
  asked = []
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{}')))
  // The iframe opens a page of another address: here, only its message matters.
  vi.spyOn(document.body, 'append').mockImplementation((...nodes) => {
    const [node] = nodes as HTMLElement[]
    if (!(node instanceof HTMLIFrameElement)) return void document.body.appendChild(node)
    const { origin } = new URL(node.src)
    asked.push(origin)
    const from = {}
    Object.defineProperty(node, 'contentWindow', { value: from })
    const tell = (o: string, data: object) => window.dispatchEvent(Object.assign(new Event('message'), { origin: o, source: from, data }))
    setTimeout(() => {
      tell('https://evil-site.com', { ...NOTHING, save: save(666) })
      if (answers[origin]) tell(origin, answers[origin])
    })
  })
})

describe('moving to another address', () => {
  it('brings the practice and the login from where the app was until now', async () => {
    const account = JSON.stringify({ id: 'x', nome: 'ana', dentro: true, enviado: 0, versao: 3, base: null, pendente: null })
    answers[PAGE_ADDRESS] = { ...NOTHING, save: save(120), account, pass: 'one-time', moved: true }
    // An old copy, from before the previous move: it must not come back.
    answers[FIRST_ADDRESS] = { ...NOTHING, save: save(9999) }
    await bringFromOldAddress()
    expect([asked, fans(), !!localStorage.getItem(MOVED_KEY)]).toEqual([[PAGE_ADDRESS], 120, true])
    expect(JSON.parse(localStorage.getItem(ACCOUNT_KEY)!)).toMatchObject({ name: 'ana', signedIn: true })
    const [url, init] = vi.mocked(fetch).mock.calls[0]
    expect([url, JSON.parse(init!.body as string)]).toEqual(['./api/login-pass/use', { pass: 'one-time', device: expect.any(String) as string }])
  })
  it('who never opened the second address still has the practice from the first', async () => {
    answers[FIRST_ADDRESS] = { ...NOTHING, save: save(80) }
    await bringFromOldAddress()
    expect([asked, fans(), !!localStorage.getItem(MOVED_KEY)]).toEqual([[PAGE_ADDRESS, FIRST_ADDRESS], 80, true])
    expect(fetch).not.toHaveBeenCalled()
  })
  it('an address that does not answer: opens if the person wants, and asks again next time', async () => {
    vi.useFakeTimers()
    delete answers[PAGE_ADDRESS]
    const done = bringFromOldAddress()
    await vi.advanceTimersByTimeAsync(8001)
    expect(document.body.textContent).toContain('Your practice is still on its way')
    ;[...document.querySelectorAll('button')].find((b) => b.textContent === 'Open anyway')!.click()
    await done
    vi.useRealTimers()
    expect([asked, localStorage.getItem(MOVED_KEY)]).toEqual([[PAGE_ADDRESS], null])
    answers[PAGE_ADDRESS] = { ...NOTHING, save: save(50), moved: true }
    await bringFromOldAddress()
    expect([fans(), !!localStorage.getItem(MOVED_KEY)]).toEqual([50, true])
  })
  it('only happens once, and only at the address of the app', async () => {
    await bringFromOldAddress()
    await bringFromOldAddress()
    expect(asked).toHaveLength(2)
    localStorage.clear()
    ;(window as unknown as { happyDOM: { setURL: (u: string) => void } }).happyDOM.setURL('http://localhost:5173/')
    await bringFromOldAddress()
    expect(asked).toHaveLength(2)
  })
  it('the server and the handover page know the same addresses', () => {
    const file = (f: string) => readFileSync(join(import.meta.dirname, '..', f), 'utf8')
    const nginx = file('deploy/web/nginx.conf')
    expect(file('public/handover.js')).toContain(`const NEW_ADDRESS = '${APP_ADDRESS}'`)
    expect(nginx.match(/frame-ancestors https:[^"]+/g)).toEqual([`frame-ancestors ${APP_ADDRESS}`, `frame-ancestors ${APP_ADDRESS}`])
    expect(nginx).toContain(`frame-src ${PAGE_ADDRESS} ${FIRST_ADDRESS};`)
    expect(nginx).toContain(`return 302 ${APP_ADDRESS}$request_uri;`)
    expect(nginx).toMatch(new RegExp(`${PAGE_ADDRESS.slice(8)}\\s+/landing/index.html;`))
    expect(file('landing/index.html').match(/data-app href="[^"]+"/g)!.every((a) => a.includes(`"${APP_ADDRESS}/"`))).toBe(true)
  })
})

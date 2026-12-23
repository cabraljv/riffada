import { newLink } from './legacy/link'
import { ACCOUNT_KEY, MOVED_KEY, SAVE_KEY } from './state/keys'
import { keepSave, upgradeRecords, upgradeSkills, upgradeStored } from './take-old-data'

const OLD_ADDRESS = 'https://guitar.cabraljv.dev'
const NEW_ADDRESS = 'https://riffada.cabraljv.dev'
type Obj = Record<string, unknown>
/** What public/handover.js sends, still in the old words. `complete` is false when the log could not be read whole. */
type Luggage = { type: 'luggage'; complete: boolean; save: string | null; account: string | null; events: [number, Obj][]; skills: Obj[] }

const request = () =>
  new Promise<Luggage | null>((done) => {
    const frame = Object.assign(document.createElement('iframe'), { src: `${OLD_ADDRESS}/handover.html`, hidden: true })
    const settle = (l: Luggage | null) => {
      clearTimeout(deadline)
      removeEventListener('message', onArrival)
      frame.remove()
      done(l)
    }
    const onArrival = (e: MessageEvent<Luggage | { type: 'hello' }>) => {
      if (e.origin !== OLD_ADDRESS || e.source !== frame.contentWindow) return
      if (e.data.type === 'luggage') return settle(e.data)
      // It answered: reading a long history on a phone can take a while, so wait longer.
      clearTimeout(deadline)
      deadline = window.setTimeout(() => settle(null), 60_000)
    }
    let deadline = window.setTimeout(() => settle(null), 8000)
    addEventListener('message', onArrival)
    document.body.append(frame)
  })

/** The old address did not answer. Resolves to true to try again and false to open without it. */
const askToRetry = () =>
  new Promise<boolean>((choose) => {
    const box = Object.assign(document.createElement('main'), { className: 'bare' })
    box.innerHTML = '<div class="lesson-single" role="alert"><h1>Falta buscar seu treino</h1><p>O app mudou de endereço e o antigo não respondeu. Se você já treinava por lá, tente de novo.</p><div class="row"><button class="btn">Tentar de novo</button><button class="btn btn-line">Abrir assim mesmo</button></div></div>'
    box.querySelectorAll('button').forEach((b, i) => {
      b.onclick = () => {
        box.remove()
        choose(i === 0)
      }
    })
    document.body.append(box)
  })

async function store(l: Luggage) {
  const { log } = await import('./log/log')
  // Read only now: another tab may have started practicing while the old address was answering.
  const here = localStorage.getItem(SAVE_KEY) !== null
  const whole = (await log.receive(upgradeRecords(l.events), upgradeSkills(l.skills), !here)) && l.complete
  if (l.account && !localStorage.getItem(ACCOUNT_KEY)) {
    const link = newLink(JSON.parse(l.account) as Obj)
    // Without the same positions everything is sent again: the server ignores what it already has.
    if (!whole || here) link.sent = 0
    if (here) Object.assign(link, { version: 0, base: null, pending: null })
    localStorage.setItem(ACCOUNT_KEY, JSON.stringify(link))
  }
  if (l.save) keepSave(upgradeStored(l.save))
}

/**
 * The browser keeps data per address. Fetches what stayed at the old one and only stops trying after it answers, even if
 * the answer is "I have nothing". It must run before the app loads, because the app reads the progress as soon as it is imported.
 */
export async function bringFromOldAddress() {
  if (location.origin !== NEW_ADDRESS || localStorage.getItem(MOVED_KEY)) return
  for (;;) {
    const l = await request()
    if (l) {
      await store(l)
      return localStorage.setItem(MOVED_KEY, new Date().toISOString())
    }
    if (!(await askToRetry())) return
  }
}

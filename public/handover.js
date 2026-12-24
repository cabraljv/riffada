// Opened by the app, at its current address, to hand over the practice data left at an old one (src/old-address.ts).
// Only that address receives the message, and nginx only lets it open this page. Nothing is deleted here.
// No old address ever ran the English version, so everything is read, and sent, with the old names.
const NEW_ADDRESS = 'https://app-riffada.cabraljv.dev'
const OLD_NAME = 'guitar-pratice-tracker'

/** Keys and values of both stores. null if the database exists but could not be read. */
const read = () =>
  new Promise((done) => {
    let empty = false
    const request = indexedDB.open(`${OLD_NAME}-dados`)
    request.onupgradeneeded = () => {
      // There was never a database here, and opening it must not create one.
      empty = true
      request.transaction.abort()
    }
    request.onerror = request.onblocked = () => done(empty ? { keys: [], events: [], skills: [] } : null)
    request.onsuccess = () => {
      const t = request.result.transaction(['eventos', 'habilidades'])
      const [keys, events, skills] = [t.objectStore('eventos').getAllKeys(), t.objectStore('eventos').getAll(), t.objectStore('habilidades').getAll()]
      t.oncomplete = () => done({ keys: keys.result, events: events.result, skills: skills.result })
      t.onerror = t.onabort = () => done(null)
    }
  })

/** Lets the new address log in without asking for the password again. null without a login here. */
const loginPass = () =>
  fetch('/api/login-pass', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(5000) })
    .then((r) => (r.ok ? r.json() : null))
    .then((r) => r?.pass ?? null)
    .catch(() => null)

if (parent !== window) {
  parent.postMessage({ type: 'hello' }, NEW_ADDRESS)
  const account = localStorage.getItem(`${OLD_NAME}-conta`)
  Promise.all([read().catch(() => null), account && loginPass()]).then(([r, pass]) => {
    const { keys, events, skills } = r ?? { keys: [], events: [], skills: [] }
    parent.postMessage(
      {
        type: 'luggage', complete: !!r, save: localStorage.getItem(OLD_NAME), account, pass,
        // This address had already collected what was in the one before it.
        moved: localStorage.getItem('riffada-mudanca') !== null,
        events: events.map((e, i) => [keys[i], e]), skills,
      },
      NEW_ADDRESS,
    )
  })
}

// Opened inside https://riffada.cabraljv.dev to hand over the practice data left at the old address (src/old-address.ts).
// Only that address receives the message, and nginx only lets it open this page. Nothing is deleted here.
// The old address never ran the English version, so everything is read, and sent, with the old names.
const NEW_ADDRESS = 'https://riffada.cabraljv.dev'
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

if (parent !== window) {
  parent.postMessage({ type: 'hello' }, NEW_ADDRESS)
  read().catch(() => null).then((r) => {
    const { keys, events, skills } = r ?? { keys: [], events: [], skills: [] }
    parent.postMessage(
      { type: 'luggage', complete: !!r, save: localStorage.getItem(OLD_NAME), account: localStorage.getItem(`${OLD_NAME}-conta`), events: events.map((e, i) => [keys[i], e]), skills },
      NEW_ADDRESS,
    )
  })
}

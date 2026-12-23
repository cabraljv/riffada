import { LOG_DB } from '../state/keys'
import { strikes, addStrike, EVENT_VERSION, type LogEvent, type Skill, type LogRecord } from './events'

const DAY = 86_400_000
/** Notas soltas são o grosso do volume: depois disso fica só o resumo delas. */
const KEEP_NOTES = 400 * DAY
const IDLE_GAP = 30 * 60_000

/** Nome da tela para o registro. O atalho do Cifra Club põe a cifra inteira no endereço: ela não entra. */
export const screenOf = (route: string[]) => route.slice(0, route[1] === 'new' ? 2 : 3).join('/')

const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)

/**
 * Registro de treino, num banco do próprio navegador. Grava em lotes, sem travar quem toca,
 * e nunca derruba o app: se o navegador não deixar gravar, o treino segue igual.
 */
class Log {
  private db: Promise<IDBDatabase | null> | null = null
  private queue: LogRecord[] = []
  private timer = 0
  private sid = newId()
  private seenAt = Date.now()
  private extra: Record<string, string | number> = {}
  private writing: Promise<void> = Promise.resolve()

  constructor() {
    addEventListener('pagehide', () => void this.flush())
    document.addEventListener('visibilitychange', () => document.hidden && void this.flush())
  }

  private open() {
    return (this.db ??= new Promise((resolve) => {
      try {
        const r = indexedDB.open(LOG_DB, 1)
        r.onupgradeneeded = () => {
          const e = r.result.createObjectStore('events', { autoIncrement: true })
          e.createIndex('t', 't')
          e.createIndex('type', ['type', 't'])
          r.result.createObjectStore('skills', { keyPath: 'k' })
        }
        r.onsuccess = () => {
          // Outra aba com versão nova precisa poder atualizar o banco.
          r.result.onversionchange = () => r.result.close()
          resolve(r.result)
        }
        r.onerror = r.onblocked = () => resolve(null)
      } catch {
        resolve(null)
      }
    }))
  }

  /** O que acompanha os próximos eventos (lição, passo, música). Troca o anterior inteiro. */
  context(extra: Record<string, string | number>) {
    this.extra = extra
  }
  newAttempt = newId

  add(e: LogEvent) {
    const t = Date.now()
    const still = t - this.seenAt > IDLE_GAP
    this.seenAt = t
    if (still) {
      this.sid = newId()
      this.session()
    }
    this.queue.push({ ...e, eid: newId(), version: EVENT_VERSION, t, sid: this.sid, where: { route: screenOf(location.hash.replace(/^#\/?/, '').split('/')), ...this.extra } })
    if (!this.timer) this.timer = window.setTimeout(() => void this.flush(), 2000)
  }

  session() {
    this.add({
      type: 'session',
      device: {
        width: innerWidth, height: innerHeight, touch: matchMedia('(pointer: coarse)').matches, language: navigator.language,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, app: matchMedia('(display-mode: standalone)').matches,
      },
    })
  }

  flush(): Promise<void> {
    clearTimeout(this.timer)
    this.timer = 0
    const batch = this.queue
    if (!batch.length) return this.writing
    this.queue = []
    // One batch at a time: the skill counts read before they write.
    return (this.writing = this.writing.then(() => this.batch(batch)).then(() => {}, () => {}))
  }

  /** Adds events recorded elsewhere at the end of the line, counting the skills they exercise. Says whether they were stored. */
  append(records: LogRecord[]): Promise<boolean> {
    const done = this.writing.then(() => this.batch(records)).catch(() => false)
    this.writing = done.then(() => {})
    return done
  }

  private async batch(batch: LogRecord[]) {
    const db = await this.open()
    if (!db) return false
    return new Promise<boolean>((done) => {
      const tx = db.transaction(['events', 'skills'], 'readwrite')
      tx.oncomplete = () => done(true)
      tx.onerror = tx.onabort = () => done(false)
      const events = tx.objectStore('events')
      const skillStore = tx.objectStore('skills')
      const fresh = new Map<string, { g: ReturnType<typeof strikes>[number]; t: number }[]>()
      for (const r of batch) {
        events.add(r)
        for (const g of strikes(r)) fresh.set(g.k, [...(fresh.get(g.k) ?? []), { g, t: r.t }])
      }
      for (const [k, list] of fresh) {
        const get = skillStore.get(k)
        get.onsuccess = () => skillStore.put(list.reduce<Skill | undefined>((h, { g, t }) => addStrike(h, g, t), get.result as Skill | undefined))
      }
    })
  }

  private async read<T>(store: 'events' | 'skills', f: (s: IDBObjectStore) => IDBRequest<T>, empty: T): Promise<T> {
    await this.flush()
    const db = await this.open()
    if (!db) return empty
    return new Promise((resolve) => {
      const r = f(db.transaction(store).objectStore(store))
      r.onsuccess = () => resolve(r.result)
      r.onerror = () => resolve(empty)
    })
  }

  skills = () => this.read<Skill[]>('skills', (s) => s.getAll() as IDBRequest<Skill[]>, [])
  total = () => this.read<number>('events', (s) => s.count(), 0)
  /** Eventos de um tipo desde um momento, do mais antigo para o mais novo. */
  events = <T extends LogEvent['type']>(type: T, since = 0) =>
    this.read('events', (s) => s.index('type').getAll(IDBKeyRange.bound([type, since], [type, Infinity])) as IDBRequest<Extract<LogRecord, { type: T }>[]>, [])
  everything = () => this.read<LogRecord[]>('events', (s) => s.getAll() as IDBRequest<LogRecord[]>, [])

  /** Próximos eventos depois de uma posição, para mandar ao servidor aos poucos. */
  async nextBatch(after: number, max: number): Promise<{ to: number; list: LogRecord[] }> {
    const range = IDBKeyRange.lowerBound(after, true)
    const keys = await this.read('events', (s) => s.getAllKeys(range, max) as IDBRequest<number[]>, [])
    const list = keys.length ? await this.read('events', (s) => s.getAll(IDBKeyRange.bound(keys[0], keys[keys.length - 1])) as IDBRequest<LogRecord[]>, []) : []
    return { to: keys[keys.length - 1] ?? after, list }
  }

  /**
   * Recebe o registro de outro endereço e diz se coube tudo. Num banco vazio guarda as mesmas posições, porque a conta
   * sabe por elas o que já foi enviado; se já há treino aqui, entra no fim da fila.
   */
  async receive(events: [number, LogRecord][], skills: Skill[], empty: boolean): Promise<boolean> {
    const db = await this.open()
    if (!db) return false
    return new Promise((ready) => {
      const tx = db.transaction(['events', 'skills'], 'readwrite')
      tx.oncomplete = () => ready(true)
      tx.onerror = tx.onabort = () => ready(false)
      const store = tx.objectStore('events')
      for (const [key, e] of events) empty ? store.put(e, key) : store.add(e)
      const skillStore = tx.objectStore('skills')
      for (const h of skills) {
        const here = skillStore.get(h.k)
        here.onsuccess = () => ((here.result as Skill | undefined)?.n ?? 0) < h.n && skillStore.put(h)
      }
    })
  }

  /** Um evento por linha (JSONL): abre em pandas, DuckDB ou planilha sem preparo. */
  async export(): Promise<Blob> {
    return new Blob([(await this.everything()).map((r) => JSON.stringify(r)).join('\n')], { type: 'application/x-ndjson' })
  }

  async clear() {
    this.queue = []
    await this.writing
    const db = await this.open()
    if (!db) return
    await new Promise<void>((done) => {
      const tx = db.transaction(['events', 'skills'], 'readwrite')
      tx.oncomplete = tx.onerror = () => done()
      tx.objectStore('events').clear()
      tx.objectStore('skills').clear()
    })
  }

  /** Joga fora as notas muito antigas. As contagens por habilidade continuam. */
  async prune(now = Date.now()) {
    const db = await this.open()
    if (!db) return
    const r = db.transaction('events', 'readwrite').objectStore('events').index('type').openCursor(IDBKeyRange.bound(['note', 0], ['note', now - KEEP_NOTES]))
    r.onsuccess = () => {
      r.result?.delete()
      r.result?.continue()
    }
  }
}

export const log = new Log()

/** Pede ao navegador para não apagar o banco quando faltar espaço. */
export const keepStorage = () => void navigator.storage?.persist?.().catch(() => {})

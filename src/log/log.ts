import { REGISTRO } from '../state/chaves'
import { golpes, somar, VERSAO, type Evento, type Habilidade, type Registro } from './eventos'

const DIA = 86_400_000
/** Notas soltas são o grosso do volume: depois disso fica só o resumo delas. */
const GUARDAR_NOTAS = 400 * DIA
const PAUSA = 30 * 60_000

/** Nome da tela para o registro. O atalho do Cifra Club põe a cifra inteira no endereço: ela não entra. */
export const telaDe = (rota: string[]) => rota.slice(0, rota[1] === 'nova' ? 2 : 3).join('/')

const id = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)

/**
 * Registro de treino, num banco do próprio navegador. Grava em lotes, sem travar quem toca,
 * e nunca derruba o app: se o navegador não deixar gravar, o treino segue igual.
 */
class Log {
  private db: Promise<IDBDatabase | null> | null = null
  private fila: Registro[] = []
  private timer = 0
  private sid = id()
  private visto = Date.now()
  private extra: Record<string, string | number> = {}
  private gravando: Promise<void> = Promise.resolve()

  constructor() {
    addEventListener('pagehide', () => void this.gravar())
    document.addEventListener('visibilitychange', () => document.hidden && void this.gravar())
  }

  private abrir() {
    return (this.db ??= new Promise((resolve) => {
      try {
        const r = indexedDB.open(REGISTRO, 1)
        r.onupgradeneeded = () => {
          const e = r.result.createObjectStore('eventos', { autoIncrement: true })
          e.createIndex('t', 't')
          e.createIndex('tipo', ['tipo', 't'])
          r.result.createObjectStore('habilidades', { keyPath: 'k' })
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
  contexto(extra: Record<string, string | number>) {
    this.extra = extra
  }
  novaTentativa = id

  ev(e: Evento) {
    const t = Date.now()
    const parado = t - this.visto > PAUSA
    this.visto = t
    if (parado) {
      this.sid = id()
      this.sessao()
    }
    this.fila.push({ ...e, eid: id(), versao: VERSAO, t, sid: this.sid, em: { rota: telaDe(location.hash.replace(/^#\/?/, '').split('/')), ...this.extra } })
    if (!this.timer) this.timer = window.setTimeout(() => void this.gravar(), 2000)
  }

  sessao() {
    this.ev({
      tipo: 'sessao',
      aparelho: {
        largura: innerWidth, altura: innerHeight, toque: matchMedia('(pointer: coarse)').matches, idioma: navigator.language,
        fuso: Intl.DateTimeFormat().resolvedOptions().timeZone, app: matchMedia('(display-mode: standalone)').matches,
      },
    })
  }

  gravar(): Promise<void> {
    clearTimeout(this.timer)
    this.timer = 0
    const lote = this.fila
    if (!lote.length) return this.gravando
    this.fila = []
    // Um lote por vez: a soma das habilidades lê antes de escrever.
    return (this.gravando = this.gravando.then(() => this.lote(lote)).catch(() => {}))
  }

  private async lote(lote: Registro[]) {
    const db = await this.abrir()
    if (!db) return
    await new Promise<void>((done) => {
      const tx = db.transaction(['eventos', 'habilidades'], 'readwrite')
      tx.oncomplete = tx.onerror = tx.onabort = () => done()
      const eventos = tx.objectStore('eventos')
      const hab = tx.objectStore('habilidades')
      const novos = new Map<string, { g: ReturnType<typeof golpes>[number]; t: number }[]>()
      for (const r of lote) {
        eventos.add(r)
        for (const g of golpes(r)) novos.set(g.k, [...(novos.get(g.k) ?? []), { g, t: r.t }])
      }
      for (const [k, lista] of novos) {
        const get = hab.get(k)
        get.onsuccess = () => hab.put(lista.reduce<Habilidade | undefined>((h, { g, t }) => somar(h, g, t), get.result as Habilidade | undefined))
      }
    })
  }

  private async ler<T>(loja: 'eventos' | 'habilidades', f: (s: IDBObjectStore) => IDBRequest<T>, vazio: T): Promise<T> {
    await this.gravar()
    const db = await this.abrir()
    if (!db) return vazio
    return new Promise((resolve) => {
      const r = f(db.transaction(loja).objectStore(loja))
      r.onsuccess = () => resolve(r.result)
      r.onerror = () => resolve(vazio)
    })
  }

  habilidades = () => this.ler<Habilidade[]>('habilidades', (s) => s.getAll() as IDBRequest<Habilidade[]>, [])
  total = () => this.ler<number>('eventos', (s) => s.count(), 0)
  /** Eventos de um tipo desde um momento, do mais antigo para o mais novo. */
  eventos = <T extends Evento['tipo']>(tipo: T, desde = 0) =>
    this.ler('eventos', (s) => s.index('tipo').getAll(IDBKeyRange.bound([tipo, desde], [tipo, Infinity])) as IDBRequest<Extract<Registro, { tipo: T }>[]>, [])
  tudo = () => this.ler<Registro[]>('eventos', (s) => s.getAll() as IDBRequest<Registro[]>, [])

  /** Próximos eventos depois de uma posição, para mandar ao servidor aos poucos. */
  async proximos(depois: number, max: number): Promise<{ ate: number; lista: Registro[] }> {
    const faixa = IDBKeyRange.lowerBound(depois, true)
    const chaves = await this.ler('eventos', (s) => s.getAllKeys(faixa, max) as IDBRequest<number[]>, [])
    const lista = chaves.length ? await this.ler('eventos', (s) => s.getAll(IDBKeyRange.bound(chaves[0], chaves[chaves.length - 1])) as IDBRequest<Registro[]>, []) : []
    return { ate: chaves[chaves.length - 1] ?? depois, lista }
  }

  /**
   * Recebe o registro de outro endereço e diz se coube tudo. Num banco vazio guarda as mesmas posições, porque a conta
   * sabe por elas o que já foi enviado; se já há treino aqui, entra no fim da fila.
   */
  async receber(eventos: [number, Registro][], habilidades: Habilidade[], vazio: boolean): Promise<boolean> {
    const db = await this.abrir()
    if (!db) return false
    return new Promise((pronto) => {
      const tx = db.transaction(['eventos', 'habilidades'], 'readwrite')
      tx.oncomplete = () => pronto(true)
      tx.onerror = tx.onabort = () => pronto(false)
      const loja = tx.objectStore('eventos')
      for (const [chave, e] of eventos) vazio ? loja.put(e, chave) : loja.add(e)
      const hab = tx.objectStore('habilidades')
      for (const h of habilidades) {
        const daqui = hab.get(h.k)
        daqui.onsuccess = () => ((daqui.result as Habilidade | undefined)?.n ?? 0) < h.n && hab.put(h)
      }
    })
  }

  /** Um evento por linha (JSONL): abre em pandas, DuckDB ou planilha sem preparo. */
  async exportar(): Promise<Blob> {
    return new Blob([(await this.tudo()).map((r) => JSON.stringify(r)).join('\n')], { type: 'application/x-ndjson' })
  }

  async apagar() {
    this.fila = []
    await this.gravando
    const db = await this.abrir()
    if (!db) return
    await new Promise<void>((done) => {
      const tx = db.transaction(['eventos', 'habilidades'], 'readwrite')
      tx.oncomplete = tx.onerror = () => done()
      tx.objectStore('eventos').clear()
      tx.objectStore('habilidades').clear()
    })
  }

  /** Joga fora as notas muito antigas. As contagens por habilidade continuam. */
  async podar(agora = Date.now()) {
    const db = await this.abrir()
    if (!db) return
    const r = db.transaction('eventos', 'readwrite').objectStore('eventos').index('tipo').openCursor(IDBKeyRange.bound(['nota', 0], ['nota', agora - GUARDAR_NOTAS]))
    r.onsuccess = () => {
      r.result?.delete()
      r.result?.continue()
    }
  }
}

export const log = new Log()

/** Pede ao navegador para não apagar o banco quando faltar espaço. */
export const manter = () => void navigator.storage?.persist?.().catch(() => {})

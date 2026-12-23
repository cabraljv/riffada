import { create } from 'zustand'
import { log } from '../log/log'
import { getSave, useStore } from '../state/store'
import type { Save } from '../state/progress'
import { completar, juntar } from './juntar'

type Estado = 'fora' | 'sincronizando' | 'ok' | 'esperando'
export const useConta = create<{ nome: string | null; estado: Estado; faltam: number }>(() => ({ nome: null, estado: 'fora', faltam: 0 }))

/** Guardado por navegador: de quem é o treino daqui, até onde já foi enviado e a última junção. */
type Vinculo = { nome: string; dentro: boolean; enviado: number; versao: number; base: Save | null }
const CHAVE = 'guitar-pratice-tracker-conta'
const lerVinculo = (): Vinculo | null => {
  try {
    return JSON.parse(localStorage.getItem(CHAVE) ?? 'null') as Vinculo | null
  } catch {
    return null
  }
}
const guardar = (v: Vinculo) => {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(v))
  } catch {
    // Sem espaço: a próxima sincronização refaz a junção do zero.
  }
}

export class ErroDaApi extends Error {
  constructor(public status: number, public codigo: string, texto: string, public corpo: unknown) {
    super(texto)
  }
}
const SEM_REDE = 'Sem conexão com o servidor. Seu treino continua guardado aqui.'

async function api<T>(metodo: string, rota: string, corpo?: unknown): Promise<T> {
  let r: Response
  try {
    r = await fetch(`./api/${rota}`, { method: metodo, credentials: 'same-origin', headers: corpo === undefined ? {} : { 'Content-Type': 'application/json' }, body: corpo === undefined ? undefined : JSON.stringify(corpo) })
  } catch {
    throw new ErroDaApi(0, 'rede', SEM_REDE, null)
  }
  const json = r.headers.get('content-type')?.includes('json') ? ((await r.json().catch(() => null)) as unknown) : null
  if (r.ok) return json as T
  const e = json as { erro?: string; texto?: string } | null
  throw new ErroDaApi(r.status, e?.erro ?? 'rede', e?.texto ?? SEM_REDE, json)
}

/** Existe servidor neste endereço? O app também roda como site puro, sem API. */
export const temServidor = () => api<{ nome: string | null } | null>('GET', 'eu').then((r) => r !== null && 'nome' in r, () => false)

const LOTE = 400
let rodando: Promise<void> | null = null
let denovo = false
let timer = 0

/** Uma sincronização por vez; pedidos no meio viram mais uma rodada no fim. */
export function sincronizar(): Promise<void> {
  if (rodando) {
    denovo = true
    return rodando
  }
  rodando = rodada().finally(() => {
    rodando = null
    if (denovo) {
      denovo = false
      agendar(1000)
    }
  })
  return rodando
}
const agendar = (ms: number) => {
  clearTimeout(timer)
  timer = window.setTimeout(() => void sincronizar(), ms)
}

async function rodada() {
  const v = lerVinculo()
  if (!v?.dentro) return
  useConta.setState({ nome: v.nome, estado: 'sincronizando' })
  try {
    await progresso(v)
    await eventos(v)
    useConta.setState({ estado: 'ok', faltam: 0 })
  } catch (e) {
    if (e instanceof ErroDaApi && e.status === 401) {
      guardar({ ...v, dentro: false })
      useConta.setState({ nome: null, estado: 'fora' })
      return
    }
    useConta.setState({ estado: 'esperando' })
    agendar(e instanceof ErroDaApi && e.status === 429 ? 120_000 : 30_000)
  }
}

type Documento = { versao: number; dados: Record<string, unknown> | null }
async function progresso(v: Vinculo) {
  let remoto = await api<Documento>('GET', 'progresso')
  for (let i = 0; i < 4; i++) {
    const local = getSave()
    const junto = remoto.dados && remoto.versao !== v.versao ? juntar(v.base, local, completar(remoto.dados)) : local
    // O que a pessoa fez enquanto a rede respondia não pode ser pisado: aplica já, de uma vez.
    if (junto !== local && JSON.stringify(junto) !== JSON.stringify(local)) useStore.getState().restore(junto)
    if (remoto.dados && JSON.stringify(junto) === JSON.stringify(completar(remoto.dados))) {
      Object.assign(v, { versao: remoto.versao, base: junto })
      return guardar(v)
    }
    try {
      const r = await api<{ versao: number }>('PUT', 'progresso', { versao: remoto.versao, dados: junto })
      Object.assign(v, { versao: r.versao, base: junto })
      return guardar(v)
    } catch (e) {
      if (!(e instanceof ErroDaApi) || e.status !== 409) throw e
      remoto = e.corpo as Documento
    }
  }
}

async function eventos(v: Vinculo) {
  for (;;) {
    const { ate, lista } = await log.proximos(v.enviado, LOTE)
    if (!lista.length) return
    const { recusados } = await api<{ recusados: string[] }>('POST', 'eventos', { agora: Date.now(), eventos: lista })
    if (recusados.length) console.warn('O servidor recusou registros de treino:', recusados)
    v.enviado = ate
    guardar(v)
    useConta.setState({ faltam: Math.max(0, (await log.total()) - ate) })
  }
}

const aparelho = () => navigator.userAgent.slice(0, 120)
export type Entrada = { nome: string; senha: string }

/** De quem é o treino que já está neste navegador, se for de outra conta. */
export function donoDiferente(nome: string): string | null {
  const v = lerVinculo()
  return v && v.nome !== nome.trim().toLowerCase() ? v.nome : null
}

async function vincular(nome: string, novo: boolean) {
  const v = lerVinculo()
  if (v && v.nome !== nome && !novo) {
    // Entrar em outra conta: o treino da anterior já está no servidor e não se mistura com o desta.
    // Conta nova é diferente: nasce vazia, então leva o que está aqui em vez de jogar fora.
    await log.apagar()
    useStore.getState().reset()
  }
  guardar(v && v.nome === nome && !novo ? { ...v, dentro: true } : { nome, dentro: true, enviado: 0, versao: 0, base: null })
  useConta.setState({ nome })
  await sincronizar()
}

export async function criarConta(c: Entrada) {
  const { nome } = await api<{ nome: string }>('POST', 'conta', { ...c, aparelho: aparelho() })
  await vincular(nome, true)
}
export async function entrar(c: Entrada) {
  const { nome } = await api<{ nome: string }>('POST', 'entrar', { ...c, aparelho: aparelho() })
  await vincular(nome, false)
}
export async function sair() {
  await sincronizar()
  await api('POST', 'sair', {})
  const v = lerVinculo()
  if (v) guardar({ ...v, dentro: false })
  useConta.setState({ nome: null, estado: 'fora' })
}
export async function apagarConta(senha: string) {
  await api('POST', 'conta/apagar', { senha })
  localStorage.removeItem(CHAVE)
  useConta.setState({ nome: null, estado: 'fora' })
}

/** Liga a sincronização: ao abrir, ao mudar algo, ao voltar a rede e ao sair da aba. */
export function ligar() {
  const v = lerVinculo()
  if (v?.dentro) {
    useConta.setState({ nome: v.nome, estado: 'sincronizando' })
    agendar(800)
  }
  let antes = JSON.stringify(getSave())
  const solta = useStore.subscribe(() => {
    if (!useConta.getState().nome) return
    const agora = JSON.stringify(getSave())
    if (agora === antes) return
    antes = agora
    agendar(8000)
  })
  const logo = () => useConta.getState().nome && agendar(500)
  const oculta = () => document.hidden && logo()
  addEventListener('online', logo)
  document.addEventListener('visibilitychange', oculta)
  // Notas gravadas não mexem no progresso; uma volta por minuto leva elas também.
  const id = setInterval(() => useConta.getState().estado === 'ok' && void sincronizar(), 60_000)
  return () => {
    solta()
    clearInterval(id)
    clearTimeout(timer)
    removeEventListener('online', logo)
    document.removeEventListener('visibilitychange', oculta)
  }
}

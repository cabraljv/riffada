import { create } from 'zustand'
import type { Habilidade } from '../log/eventos'
import { log } from '../log/log'
import { aoFaltarEspaco } from '../state/gravacao'
import { igual } from '../state/igual'
import { CONTA as CHAVE, CONVIDADO, SALVO } from '../state/chaves'
import { adotar, getSave, reler, useStore } from '../state/store'
import { completar, documento, juntar, type Documento } from './juntar'

type Estado = 'fora' | 'sincronizando' | 'ok' | 'esperando' | 'cheio'
export const useConta = create<{ nome: string | null; estado: Estado; faltam: number }>(() => ({ nome: null, estado: 'fora', faltam: 0 }))
const FORA = { nome: null, estado: 'fora', faltam: 0 } as const

/** Guardado por navegador: de quem é o treino daqui, até onde já foi enviado e a última junção. */
type Vinculo = {
  id: string
  nome: string
  dentro: boolean
  enviado: number
  versao: number
  base: Documento | null
  /** Mandado, mas sem resposta. Se o servidor tiver exatamente isto, a gravação deu certo. */
  pendente: Documento | null
}
const lerVinculo = (): Vinculo | null => {
  try {
    return JSON.parse(localStorage.getItem(CHAVE) ?? 'null') as Vinculo | null
  } catch {
    return null
  }
}
/** Sem a base, a próxima junção fica com o maior de cada lado, em vez de somar de novo. */
const semBase = (v: Vinculo): Vinculo => ({ ...v, versao: 0, base: null, pendente: null })
const guardar = (v: Vinculo) => {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(v))
  } catch {
    localStorage.removeItem(CHAVE)
    localStorage.setItem(CHAVE, JSON.stringify(semBase(v)))
  }
}
// O vínculo guarda até duas cópias do progresso. Se faltar lugar para o próprio progresso, elas saem primeiro.
aoFaltarEspaco(() => {
  const v = lerVinculo()
  if (v?.base || v?.pendente) guardar(semBase(v))
})

const ehConvidado = () => {
  try {
    return localStorage.getItem(CONVIDADO) !== null
  } catch {
    return false
  }
}
/**
 * Se a pessoa já passou pela tela de entrada, com conta ou como convidado. Fica separado de `nome` porque a sessão pode
 * vencer no meio de uma música: isso não pode tirar ninguém da tela, e a entrada só volta na próxima vez que o app abrir.
 */
export const usePorta = create<{ passou: boolean }>(() => ({ passou: !!lerVinculo()?.dentro || ehConvidado() }))
const abrir = (como: 'conta' | 'convidado') => {
  try {
    if (como === 'conta') localStorage.removeItem(CONVIDADO)
    else localStorage.setItem(CONVIDADO, new Date().toISOString())
  } catch {
    // Sem lugar para lembrar da escolha, ela vale até fechar o app.
  }
  usePorta.setState({ passou: true })
}
const fechar = () => {
  localStorage.removeItem(CONVIDADO)
  usePorta.setState({ passou: false })
}
/** Treinar sem conta: tudo fica só neste navegador. */
export const continuarConvidado = () => abrir('convidado')

/** Uma aba por vez mexe no vínculo. Fora de https o navegador não tem a trava, e aí só vale para esta aba. */
const sozinha = <T,>(f: () => Promise<T>): Promise<T> => (navigator.locks ? (navigator.locks.request(CHAVE, f) as Promise<T>) : f())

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
  rodando = sozinha(rodada).finally(() => {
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
  // Com a aba dormindo, o aviso de que outra treinou pode não ter chegado.
  reler()
  const v = lerVinculo()
  if (!v?.dentro) return useConta.setState(FORA)
  useConta.setState({ nome: v.nome, estado: 'sincronizando' })
  try {
    await progresso(v)
    await eventos(v)
    useConta.setState({ estado: 'ok', faltam: 0 })
  } catch (e) {
    const status = e instanceof ErroDaApi ? e.status : 0
    if (status === 401) {
      guardar({ ...v, dentro: false })
      return useConta.setState(FORA)
    }
    const cheio = status === 413 || status === 507
    useConta.setState({ estado: cheio ? 'cheio' : 'esperando' })
    agendar(cheio ? 30 * 60_000 : status === 429 ? 120_000 : 30_000)
  }
}

type Guardado = { versao: number; dados: Record<string, unknown> | null }
async function progresso(v: Vinculo) {
  const junta = (versao: number, base: Documento) => guardar(Object.assign(v, { versao, base, pendente: null }))
  let remoto = await api<Guardado>('GET', 'progresso')
  for (let i = 0; i < 4; i++) {
    const deLa = remoto.dados && completar(remoto.dados)
    // A última gravação chegou lá e só a resposta se perdeu: ela é a base, senão o treino contaria em dobro.
    if (deLa && v.pendente && igual(deLa, v.pendente)) junta(remoto.versao, v.pendente)
    const local = getSave()
    const junto = deLa && remoto.versao !== v.versao ? juntar(v.base, local, deLa) : local
    // O que a pessoa fez enquanto a rede respondia não pode ser pisado: aplica já, de uma vez.
    adotar(junto)
    const daqui = documento(junto)
    if (deLa && igual(daqui, deLa)) return junta(remoto.versao, daqui)
    guardar(Object.assign(v, { pendente: daqui }))
    try {
      const r = await api<{ versao: number }>('PUT', 'progresso', { versao: remoto.versao, dados: daqui })
      return junta(r.versao, daqui)
    } catch (e) {
      if (!(e instanceof ErroDaApi) || e.status !== 409) throw e
      v.pendente = null
      remoto = e.corpo as Guardado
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

/** Acertos por habilidade somando todos os aparelhos. null sem conta ou sem rede. */
export const habilidadesDaConta = (): Promise<Habilidade[] | null> =>
  useConta.getState().nome ? api<Habilidade[]>('GET', 'habilidades').catch(() => null) : Promise.resolve(null)

const aparelho = () => navigator.userAgent.slice(0, 120)
export type Entrada = { nome: string; senha: string }
type Dono = { id: string; nome: string }

/** De quem é o treino que já está neste navegador, se for de outra conta. */
export function donoDiferente(nome: string): string | null {
  const v = lerVinculo()
  return v && v.nome !== nome.trim().toLowerCase() ? v.nome : null
}

/** Conta que já esteve neste navegador e agora está fora. */
export const contaAnterior = () => lerVinculo()?.nome ?? null

async function vincular({ id, nome }: Dono, nova: boolean) {
  await sozinha(async () => {
    const v = lerVinculo()
    if (v && v.nome !== nome && !nova) {
      // Entrar em outra conta: o treino da anterior já está no servidor e não se mistura com o desta.
      // Conta nova é diferente: nasce vazia, então leva o que está aqui em vez de jogar fora.
      await log.apagar()
      useStore.getState().reset()
    }
    // Mesmo nome com outro id é uma conta apagada e refeita: começa a sincronia do zero.
    guardar(v?.id === id ? { ...v, nome, dentro: true } : { id, nome, dentro: true, enviado: 0, versao: 0, base: null, pendente: null })
  })
  useConta.setState({ nome })
  // A porta só abre com o treino da conta já aqui: antes disso o app acharia que é a primeira visita.
  await sincronizar()
  abrir('conta')
}

export async function criarConta(c: Entrada) {
  await vincular(await api<Dono>('POST', 'conta', { ...c, aparelho: aparelho() }), true)
}
export async function entrar(c: Entrada) {
  await vincular(await api<Dono>('POST', 'entrar', { ...c, aparelho: aparelho() }), false)
}
/** Sai da conta sem mexer na porta: quem chama decide se ela fecha agora ou depois de limpar o resto. */
async function encerrar() {
  await sincronizar()
  clearTimeout(timer)
  await sozinha(async () => {
    await api('POST', 'sair', {})
    const v = lerVinculo()
    if (v) guardar({ ...v, dentro: false })
  })
  useConta.setState(FORA)
}
export async function sair() {
  await encerrar()
  fechar()
}
export async function apagarConta(senha: string) {
  await sozinha(async () => {
    await api('POST', 'conta/apagar', { senha })
    localStorage.removeItem(CHAVE)
  })
  useConta.setState(FORA)
  // O treino continua neste navegador, agora sem conta.
  abrir('convidado')
}

/** Apaga o treino deste navegador. Quem tem conta sai dela antes: zerar aqui não pode zerar o servidor. */
export async function limparAqui() {
  if (useConta.getState().nome) await encerrar().catch(() => {})
  clearTimeout(timer)
  await sozinha(async () => {
    localStorage.removeItem(CHAVE)
    await log.apagar()
    useStore.getState().reset()
  })
  useConta.setState(FORA)
  fechar()
}

/** Liga a sincronização: ao abrir, ao mudar algo, ao voltar a rede, ao sair da aba e entre abas. */
export function ligar() {
  const v = lerVinculo()
  if (v?.dentro) {
    useConta.setState({ nome: v.nome, estado: 'sincronizando' })
    agendar(800)
  }
  let antes = documento(getSave())
  const solta = useStore.subscribe(() => {
    if (!useConta.getState().nome) return
    const agora = documento(getSave())
    if (igual(agora, antes)) return
    antes = agora
    agendar(8000)
  })
  const logo = () => useConta.getState().nome && agendar(500)
  const oculta = () => document.hidden && logo()
  const outraAba = (e: StorageEvent) => {
    if (e.key === SALVO) reler()
    if (e.key === CONVIDADO && e.newValue) usePorta.setState({ passou: true })
    if (e.key === CHAVE) {
      const w = lerVinculo()
      if (!w?.dentro) return useConta.setState(FORA)
      if (useConta.getState().nome !== w.nome) useConta.setState({ nome: w.nome, estado: 'ok' })
      usePorta.setState({ passou: true })
    }
  }
  addEventListener('online', logo)
  addEventListener('storage', outraAba)
  document.addEventListener('visibilitychange', oculta)
  // Notas gravadas não mexem no progresso; uma volta por minuto leva elas também.
  const id = setInterval(() => useConta.getState().estado === 'ok' && void sincronizar(), 60_000)
  return () => {
    solta()
    clearInterval(id)
    clearTimeout(timer)
    removeEventListener('online', logo)
    removeEventListener('storage', outraAba)
    document.removeEventListener('visibilitychange', oculta)
  }
}

// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../src/ui/Guitar3D', async (real) => ({ ...(await real<object>()), Guitar3D: () => null }))

import { apagarConta, criarConta, limparAqui, sair, sincronizar, useConta, usePorta } from '../src/conta/conta'
import { Entrada } from '../src/pages/Entrada'
import { CONTA, CONVIDADO } from '../src/state/chaves'
import { EMPTY } from '../src/state/progress'
import { getSave, useStore } from '../src/state/store'

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
const json = (status: number, b: unknown) => new Response(JSON.stringify(b), { status, headers: { 'content-type': 'application/json' } })
let semRede = false
let vencida = false
let guardado: { versao: number; dados: unknown }
let pedidos: [string, unknown][] = []
vi.stubGlobal('fetch', async (url: string, o: { method: string; body?: string }) => {
  if (semRede) throw new Error('rede')
  const rota = url.replace('./api/', '')
  const corpo = o.body && (JSON.parse(o.body) as Record<string, unknown>)
  pedidos.push([`${o.method} ${rota}`, corpo])
  if (rota === 'eu') return json(200, { nome: null })
  if (rota === 'entrar' && (corpo as { senha: string }).senha !== 'senha-certa') return json(401, { erro: 'credencial', texto: 'Nome ou senha não conferem.' })
  if (rota === 'entrar' || rota === 'conta') return json(200, { id: 'c1', nome: (corpo as { nome: string }).nome })
  if (vencida) return json(401, { erro: 'login', texto: 'Entre de novo.' })
  if (rota === 'progresso' && o.method === 'GET') return json(200, guardado)
  if (rota === 'progresso') {
    guardado = { versao: guardado.versao + 1, dados: (corpo as { dados: unknown }).dados }
    return json(200, { versao: guardado.versao })
  }
  if (rota === 'eventos') return json(200, { recusados: [] })
  return new Response(null, { status: 204 })
})

const caixa = document.createElement('div')
document.body.append(caixa)
let raiz: ReturnType<typeof createRoot>
const abre = async () => {
  raiz = createRoot(caixa)
  await act(async () => raiz.render(<Entrada />))
}
const botao = (texto: string) => [...caixa.querySelectorAll('button')].find((b) => b.textContent === texto)!
const clica = (texto: string) => act(async () => botao(texto).click())
const escreve = (nome: string, v: string) => act(async () => {
  const x = caixa.querySelector<HTMLInputElement>(`input[name=${nome}]`)!
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(x, v)
  x.dispatchEvent(new Event('input', { bubbles: true }))
})
const envia = async () => {
  await act(async () => void caixa.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })))
  // Acaba quando a porta abre ou quando aparece um erro. O act vazio deixa o React desenhar entre uma olhada e outra.
  await vi.waitFor(async () => {
    await act(async () => {})
    expect(passou() || !!caixa.querySelector('[role=alert]')).toBe(true)
  })
}
const passou = () => usePorta.getState().passou

beforeEach(() => {
  semRede = vencida = false
  pedidos = []
  guardado = { versao: 0, dados: null }
  localStorage.clear()
  useStore.getState().restore(EMPTY)
  useConta.setState({ nome: null, estado: 'fora', faltam: 0 })
  usePorta.setState({ passou: false })
})
afterEach(async () => {
  await act(async () => raiz?.unmount())
})

describe('tela de entrada', () => {
  it('convidado passa sem falar com o servidor, e a escolha fica guardada', async () => {
    await abre()
    pedidos = []
    await clica('Continuar como convidado')
    expect([passou(), pedidos, localStorage.getItem(CONTA)]).toEqual([true, [], null])
    expect(localStorage.getItem(CONVIDADO)).toBeTruthy()
  })
  it('cria a conta só com usuário e senha, e leva o treino que já estava aqui', async () => {
    useStore.setState({ comecou: true, fas: 300 })
    await abre()
    await escreve('username', 'joao')
    await escreve('password', 'senha-certa')
    await envia()
    expect(pedidos.find(([r]) => r === 'POST conta')![1]).toEqual({ nome: 'joao', senha: 'senha-certa', aparelho: expect.any(String) })
    expect(guardado.dados).toMatchObject({ comecou: true, fas: 300 })
    expect([passou(), useConta.getState().nome]).toEqual([true, 'joao'])
  })
  it('entrar traz o treino da conta antes de abrir a porta', async () => {
    guardado = { versao: 3, dados: { comecou: true, fas: 700 } }
    const naHora: boolean[] = []
    const solta = usePorta.subscribe((s) => s.passou && naHora.push(getSave().comecou))
    await abre()
    await clica('Já tenho conta')
    await escreve('username', 'joao')
    await escreve('password', 'senha-certa')
    await envia()
    solta()
    expect([naHora, getSave().fas]).toEqual([[true], 700])
  })
  it('senha errada avisa e não deixa passar', async () => {
    await abre()
    await clica('Já tenho conta')
    await escreve('username', 'joao')
    await escreve('password', 'senha-errada')
    await envia()
    expect(caixa.querySelector('[role=alert]')!.textContent).toBe('Nome ou senha não conferem.')
    expect(passou()).toBe(false)
  })
  it('sem servidor sobra o convidado', async () => {
    semRede = true
    await abre()
    expect(caixa.querySelector('form')).toBeNull()
    expect(caixa.textContent).toContain('Sem conexão com o servidor')
    await clica('Continuar como convidado')
    expect(passou()).toBe(true)
  })
})

describe('porta depois de entrar', () => {
  beforeEach(() => criarConta({ nome: 'joao', senha: 'senha-certa' }))

  it('sair volta para a entrada, já com o usuário preenchido', async () => {
    await sair()
    expect(passou()).toBe(false)
    await abre()
    expect(caixa.querySelector<HTMLInputElement>('input[name=username]')!.value).toBe('joao')
    expect(botao('Já tenho conta').getAttribute('aria-checked')).toBe('true')
  })
  it('sessão vencida não tira ninguém da tela', async () => {
    vencida = true
    await sincronizar()
    expect([useConta.getState().nome, passou()]).toEqual([null, true])
    // Na próxima abertura, sim.
    expect(localStorage.getItem(CONVIDADO)).toBeNull()
    expect(JSON.parse(localStorage.getItem(CONTA)!)).toMatchObject({ dentro: false })
  })
  it('apagar a conta deixa a pessoa como convidada, com o treino', async () => {
    useStore.setState({ fas: 50 })
    await apagarConta('senha-certa')
    expect([passou(), getSave().fas, localStorage.getItem(CONTA)]).toEqual([true, 50, null])
    expect(localStorage.getItem(CONVIDADO)).toBeTruthy()
  })
  it('apagar tudo deste navegador volta para a entrada sem lembrar de ninguém', async () => {
    await limparAqui()
    expect([passou(), localStorage.getItem(CONTA), localStorage.getItem(CONVIDADO)]).toEqual([false, null, null])
  })
})

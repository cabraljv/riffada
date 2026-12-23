import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { MicFrame } from '../src/audio/mic'
import type { Evento } from '../src/log/eventos'
import { chordChart, type ChartEvent } from '../src/music/chart'
import { Sessao, type Ajustes, type Fora } from '../src/tocar/sessao'
import { escuta, grava } from './guitarrista'

/** Uma volta inteira em Node: sem tela, sem navegador e sem trocar módulo nenhum. O relógio é o de mentira do Vitest. */
const chart = chordChart('Em|G|D|C', 'baixo4', { bpm: 75 })
const AJUSTES: Ajustes = { modo: 'mic', cabo: false, velocidade: 0.8, repetir: false, guia: true, bateria: true, clique: false }
/** Um compasso de contagem, a um tempo por segundo, mais a folga do agendamento. */
const LARGADA = 4.12

type Toque = Pick<ChartEvent, 'beat' | 'notes'>
function monta() {
  const zero = Date.now()
  const agora = () => (Date.now() - zero) / 1000
  const x = {
    agora, eventos: [] as Evento[], avisos: [] as string[], sons: [] as string[], volume: 0, abertas: 0,
    ouve: null as ((f: MicFrame) => void) | null, solta: () => {}, recusa: null as unknown,
  }
  const som = (nome: string) => () => void x.sons.push(nome)
  let n = 0
  const fora: Fora = {
    som: {
      get now() { return agora() },
      latency: 0, tone: 'crunch', start: () => null as never, silence() {}, setDrumVolume: (v) => void (x.volume = v),
      click: som('clique'), drum: som('bateria'), strum: som('guia'),
    },
    entrada: {
      listen: async (ouve, perda) => {
        if (x.recusa) throw x.recusa
        Object.assign(x, { ouve, solta: perda })
        x.abertas++
        return () => {
          x.ouve = null
          x.abertas--
        }
      },
    },
    registro: { ev: (e) => void x.eventos.push(e), novaTentativa: () => `t${++n}` },
    agora: Date.now,
    nomeDaEntrada: () => 'Linha',
    avisos: {
      comecou: () => void x.avisos.push('comecou'), atividade() {}, modo: (m) => void x.avisos.push(`modo:${m}`),
      evento: (i) => void x.avisos.push(`evento:${i}`), toca() {}, erra: (corda, casa) => void x.avisos.push(`erra:${corda}/${casa}`),
    },
  }
  return { ...x, x, s: new Sessao(fora, chart) }
}
/** Deixa o tempo passar, com a banda agendando e a tela contando os quadros. */
const passa = (s: Sessao, segundos: number, quadros = true) => {
  for (let t = 0; t < segundos * 1000 - 0.5; t += 20) {
    vi.advanceTimersByTime(20)
    if (quadros) s.quadro()
  }
}
/** A pessoa toca `toques` desde a contagem, e a entrada entrega o som na hora em que ele acontece. */
const toca = ({ s, x }: ReturnType<typeof monta>, toques: Toque[], segundos: number, quadros = true) => {
  const zero = x.agora()
  escuta(grava(toques.map((e) => ({ at: LARGADA + e.beat, notes: e.notes })), segundos), (f) => {
    vi.advanceTimersByTime(Math.round((zero + f.at - x.agora()) * 1000))
    if (quadros) s.quadro()
    x.ouve?.({ ...f, at: zero + f.at, level: 0.1 })
  })
}

beforeEach(() => void vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'], now: 1e12 }))
afterEach(() => void vi.useRealTimers())

describe('uma volta com a guitarra', () => {
  it('tudo certo: conta, acompanha, dá a nota cheia, registra e fecha a entrada', async () => {
    const m = monta()
    await m.s.comeca(AJUSTES)
    expect(m.s.le()).toMatchObject({ tocando: true, indice: -1, resultado: null, tentativa: 't1' })
    toca(m, chart.events, 22)
    expect(m.s.le()).toMatchObject({ tocando: false, contagem: 0, indice: -1, erro: '', resultado: { score: 1, spot: null, mudo: false, puladas: 0 } })
    expect(m.s.le().placar).toMatchObject({ otimo: 16, bom: 0, erro: 0, melhor: 16 })
    expect(m.s.le().publico).toBe(1)
    expect(m.eventos.map((e) => e.tipo)).toEqual(['tentativa', ...Array(16).fill('nota'), 'fim'])
    expect(m.eventos.at(-1)).toMatchObject({ tid: 't1', completa: true, nota: 1, otimo: 16, sequencia: 16 })
    expect(m.avisos.slice(0, 17)).toEqual(['comecou', ...chart.events.map((_, i) => `evento:${i}`)])
    expect(m.x.abertas).toBe(0)
  })
  it('acorde trocado e acorde esquecido viram erro, com o motivo e o trecho para treinar', async () => {
    const m = monta()
    const em = chart.events[0].notes
    await m.s.comeca(AJUSTES)
    // No compasso do Sol sai Mi menor, e no do Ré só a primeira batida.
    toca(m, chart.events.flatMap((e) => (e.beat >= 4 && e.beat < 8 ? [{ ...e, notes: em }] : e.beat > 8 && e.beat < 12 ? [] : [e])), 22)
    const { respostas, resultado } = m.s.le()
    expect(respostas.slice(0, 4).every((o) => o?.v === 'otimo')).toBe(true)
    expect(respostas.slice(4, 8)).toMatchObject(Array(4).fill({ v: 'erro', motivo: 'nota', soou: 'Em' }))
    expect(respostas.slice(9, 12)).toMatchObject(Array(3).fill({ v: 'erro', motivo: 'silencio' }))
    expect(resultado).toMatchObject({ mudo: false, spot: { from: 1, to: 3, erros: 7 } })
  })
  it('a nota não depende de a tela contar os quadros', async () => {
    const m = monta()
    await m.s.comeca(AJUSTES)
    toca(m, chart.events, 22, false)
    expect(m.s.le().resultado?.score).toBe(1)
  })
  it('sem som nenhum a volta não vale', async () => {
    const m = monta()
    await m.s.comeca(AJUSTES)
    toca(m, [], 22)
    expect(m.s.le().resultado).toMatchObject({ mudo: true })
    expect(m.eventos.at(-1)).toMatchObject({ tipo: 'fim', completa: true, nota: null })
  })
  it('pelo microfone a guia fica muda e a banda baixa; pelo cabo, não', async () => {
    const m = monta()
    await m.s.comeca(AJUSTES)
    passa(m.s, 6)
    expect([m.x.volume, m.sons.includes('guia'), m.sons.includes('bateria')]).toEqual([0.4, false, true])
    await m.s.comeca({ ...AJUSTES, cabo: true })
    passa(m.s, 6)
    expect([m.x.volume, m.sons.includes('guia')]).toEqual([0.75, true])
    expect(m.eventos.filter((e) => e.tipo === 'tentativa')).toMatchObject([{ entrada: '', guia: false }, { entrada: 'Linha', guia: true }])
  })
})

describe('entrada de áudio', () => {
  it('cabo solto no meio para a música e avisa; tocar de novo limpa o aviso', async () => {
    const m = monta()
    await m.s.comeca(AJUSTES)
    passa(m.s, 6)
    m.x.solta()
    expect(m.s.le()).toMatchObject({ tocando: false, resultado: null })
    expect(m.s.le().erro).toContain('desconectada')
    expect(m.x.abertas).toBe(0)
    const antiga = m.x.solta
    await m.s.comeca(AJUSTES)
    // Aviso atrasado da vez anterior não derruba esta.
    antiga()
    expect(m.s.le()).toMatchObject({ tocando: true, erro: '' })
  })
  it('entrada que não abre: sem cabo segue sem avaliar, com cabo não começa', async () => {
    const m = monta()
    m.x.recusa = new DOMException('', 'NotFoundError')
    await m.s.comeca(AJUSTES)
    expect([m.s.le().tocando, m.avisos]).toEqual([true, ['modo:livre', 'comecou']])
    passa(m.s, 22)
    expect(m.s.le().resultado).toMatchObject({ score: null })
    await m.s.comeca({ ...AJUSTES, cabo: true })
    expect(m.s.le().tocando).toBe(false)
    expect(m.s.le().erro).toContain('Não achei')
    expect(m.eventos.filter((e) => e.tipo === 'tentativa')).toHaveLength(1)
  })
  it('dois começos seguidos deixam uma banda e uma entrada só', async () => {
    const m = monta()
    await Promise.all([m.s.comeca(AJUSTES), m.s.comeca(AJUSTES)])
    expect(m.x.abertas).toBe(1)
    expect(m.eventos.map((e) => e.tipo)).toEqual(['tentativa'])
    m.s.interrompe()
    expect([m.x.abertas, vi.getTimerCount()]).toEqual([0, 0])
  })
})

describe('sem ouvir', () => {
  it('batendo no ritmo, o que falta tocar depois de um pulo não é erro', async () => {
    const m = monta()
    await m.s.comeca({ ...AJUSTES, modo: 'toque' })
    passa(m.s, LARGADA)
    m.s.bate()
    expect(m.s.le().placar.otimo).toBe(1)
    m.s.vai(12)
    passa(m.s, 1)
    expect([m.s.le().contagem, m.s.posicao.last?.[1]]).toEqual([1, 12])
    passa(m.s, 12)
    expect(m.s.le().resultado).toMatchObject({ puladas: 11 })
    expect(m.s.le().placar).toMatchObject({ otimo: 1, erro: 4 })
  })
  it('em loop dá a volta e só acaba quando a pessoa termina', async () => {
    const m = monta()
    await m.s.comeca({ ...AJUSTES, modo: 'livre', repetir: true })
    passa(m.s, LARGADA + 17)
    expect(m.avisos.filter((a) => a === 'evento:0')).toHaveLength(2)
    m.s.termina()
    expect(m.s.le()).toMatchObject({ tocando: false, resultado: { score: null, spot: null } })
    expect(m.eventos.at(-1)).toMatchObject({ tipo: 'fim', completa: false })
  })
  it('a tela só é avisada quando algo mudou', async () => {
    const m = monta()
    let avisos = 0
    m.s.assina(() => avisos++)
    await m.s.comeca({ ...AJUSTES, modo: 'livre' })
    avisos = 0
    // Quatro números da contagem e o fim dela, junto com quatro eventos.
    passa(m.s, LARGADA + 3.5)
    expect(avisos).toBeLessThanOrEqual(10)
  })
})

describe('com a gravação', () => {
  // A gravação começa em 75 bpm e acaba mais devagar.
  const gravado = { ...chart, marcas: Array.from({ length: chart.beats + 1 }, (_, i) => i * 0.8 + (i > 8 ? (i - 8) * 0.1 : 0)) }
  /** `libera` termina o preparo que estiver esperando. */
  const faixa = () => {
    const f = { pedidas: [] as number[], toques: [] as number[][], calou: 0, abafada: false, libera: (_ok: boolean) => {}, quebra: (_e: Error) => {} }
    return {
      f,
      g: {
        prepara: (v: number) => { f.pedidas.push(v); return new Promise<boolean>((sim, nao) => Object.assign(f, { libera: sim, quebra: nao })) },
        toca: (...a: number[]) => void f.toques.push(a), cala: () => void f.calou++, abafa: (s: boolean) => void (f.abafada = s),
      },
    }
  }
  const livre: Ajustes = { ...AJUSTES, modo: 'livre', velocidade: 1 }
  const resolve = async () => { for (let i = 0; i < 6; i++) await Promise.resolve() }

  it('só larga quando ela está pronta, na velocidade que a pessoa quer por último', async () => {
    const { s } = monta()
    const { f, g } = faixa()
    s.troca(gravado, g)
    s.ajusta(livre)
    void s.comeca(livre)
    expect(s.le()).toMatchObject({ preparando: true, tocando: false })
    s.ajusta({ ...livre, velocidade: 0.5 })
    f.libera(true)
    await resolve()
    expect([f.pedidas, s.le().tocando]).toEqual([[1, 0.5], false])
    f.libera(true)
    await resolve()
    expect(s.le()).toMatchObject({ preparando: false, tocando: true })
    expect(f.toques).toHaveLength(1)
    expect(f.toques[0].slice(1)).toEqual([0, gravado.marcas[chart.beats]])
  })
  it('sair antes de ela chegar não começa a música depois', async () => {
    const { s } = monta()
    const { f, g } = faixa()
    s.troca(gravado, g)
    void s.comeca(livre)
    s.interrompe()
    f.libera(true)
    await resolve()
    expect([s.le().tocando, s.le().preparando, f.toques.length]).toEqual([false, false, 0])
  })
  it('mudar a velocidade segue tocando até a nova ficar pronta e volta ao começo do compasso', async () => {
    const { s } = monta()
    const { f, g } = faixa()
    s.troca(gravado, g)
    void s.comeca(livre)
    f.libera(true)
    await resolve()
    passa(s, 7.5)
    s.acelera(0.8)
    expect(s.le()).toMatchObject({ preparando: true, tocando: true })
    expect(f.toques).toHaveLength(1)
    f.libera(true)
    await resolve()
    expect(f.toques).toHaveLength(2)
    expect(f.toques[1][1]).toBeCloseTo(gravado.marcas[4], 6)
    expect(s.le()).toMatchObject({ preparando: false, tocando: true })
  })
  it('se ela não abrir, diz o que fazer e fecha a entrada', async () => {
    const { s, x } = monta()
    const { f, g } = faixa()
    s.troca(gravado, g)
    void s.comeca({ ...livre, modo: 'mic' })
    await resolve()
    f.quebra(new Error('404'))
    await resolve()
    expect(s.le().erro).toContain('Gravação')
    expect([s.le().tocando, x.abertas]).toEqual([false, 0])
  })
})

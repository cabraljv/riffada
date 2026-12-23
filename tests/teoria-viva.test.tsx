// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const relogio = vi.hoisted(() => ({ now: 0 }))
vi.mock('../src/audio/ampli', () => ({ ampli: () => no() }))
vi.mock('../src/audio/engine', () => ({
  pluckSamples: () => new Float32Array(1),
  engine: new Proxy({}, { get: (_, k) => (k === 'now' ? relogio.now : k === 'latency' ? 0 : k === 'start' ? () => contexto : () => {}) }),
}))
/** Um nó de áudio de mentira: aceita tudo e não faz nada. */
// oxlint-disable-next-line typescript/no-explicit-any
const no = (): any => new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : no()), apply: () => no(), construct: () => no(), set: () => true })
const contexto = new Proxy({}, { get: (_, k) => (k === 'currentTime' ? relogio.now : k === 'state' ? 'running' : no()) })
for (const n of ['GainNode', 'AnalyserNode', 'DynamicsCompressorNode', 'AudioBufferSourceNode', 'BiquadFilterNode']) vi.stubGlobal(n, function () { return no() })
vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

import { banda, sequencia, tocador } from '../src/audio/teoria-sons'
import { rng, THEORY, type Demo } from '../src/data/teoria'
import { cifra } from '../src/data/teoria/ajuda'
import { chordOffsets, mod12, pitch, SCALES, scalePitches } from '../src/music/escalas'
import { mostraDe } from '../src/ui/teoria/Exercicio'
import { Palco } from '../src/ui/teoria/Palco'

const passa = (s: number) => act(async () => { relogio.now += s; await vi.advanceTimersByTimeAsync(30) })
beforeEach(() => { vi.useFakeTimers(); relogio.now = 0 })
afterEach(() => { tocador.parar(); vi.useRealTimers() })

const cartoes = THEORY.flatMap((l) => l.cartoes.map((c, i) => ({ c, onde: `${l.id}/${i + 1}` })))
const naFaixa = (clip: number[][]) => clip.some((g) => g.length) && clip.flat().every((m) => Number.isFinite(m) && m >= 26 && m <= 100)

describe('sons da teoria', () => {
  it('todo trecho de cartão toca notas que existem e tem um nome por acorde', () => {
    for (const { c, onde } of cartoes) for (const t of c.ouvir ?? []) {
      expect(naFaixa(t.clip), `${onde} ${t.nome}`).toBe(true)
      if (t.nomes) expect(t.nomes.length, `${onde} ${t.nome}`).toBe(t.clip.length)
      if (c.demo.t === 'vozes') expect(t.nomes, `${onde} ${t.nome}`).toBeDefined()
    }
  })
  it('acordes com nome soam como o nome', () => {
    for (const { c, onde } of cartoes) for (const t of c.ouvir ?? []) t.nomes?.forEach((n, i) => {
      const [, tonica, cauda] = /([A-G][♯♭]*)(m7\(♭5\)|m7|7M|m|7|°)?(?:\/[A-G][♯♭]*)?$/.exec(n)!
      const certo = new Set(chordOffsets((cauda ?? '') as '').map((d) => mod12(pitch(tonica) + d)))
      for (const m of t.clip[i]) expect(certo.has(mod12(m)), `${onde} ${t.nome}: ${n} com ${m}`).toBe(true)
    })
  })
  it('frase marcada com uma escala só usa notas dela', () => {
    for (const { c, onde } of cartoes) {
      if (c.demo.t !== 'passos') continue
      const { tonica } = c.demo as Extract<Demo, { t: 'passos' }>
      for (const t of c.ouvir ?? []) if (t.escala) {
        const tem = scalePitches(pitch(tonica), t.escala)
        // Power chord traz a quinta junto: quem manda é a nota de baixo.
        for (const g of t.clip) if (g.length) expect(tem, `${onde} ${t.nome} (${SCALES[t.escala].nome})`).toContain(mod12(g[0]))
      }
    }
  })
  it('toda resposta tem um som para mostrar, menos o compasso, que toca o que a pessoa montou', () => {
    const r = rng(5)
    for (const l of THEORY) for (const [k, faz] of Object.entries(l.perguntas)) for (let n = 0; n < 40; n++) {
      const q = faz(r)
      const m = mostraDe(q)
      if (q.t === 'compasso') continue
      expect(m && naFaixa(m.clip), `${l.id}#${k}: ${JSON.stringify(m)}`).toBe(true)
      if (m!.nomes) expect(m!.nomes.length, `${l.id}#${k}`).toBe(m!.clip.filter((g) => g.length).length)
    }
  })
  it('cifra põe o baixo pedido embaixo', () => {
    expect(cifra('G/B').map(mod12)).toEqual([11, 7, 11, 2])
    expect(cifra('F♯m').map(mod12)).toEqual([6, 6, 9, 1])
    for (const n of ['C', 'E7', 'B♭7M', 'F♯°', 'Bm7(♭5)', 'A♭/C']) expect(cifra(n)[0], n).toBeLessThan(Math.min(...cifra(n).slice(1)))
  })
})

describe('tocador', () => {
  it('acende na hora em que a nota soa, passa pelo silêncio e para sozinho', async () => {
    tocador.tocar(sequencia('a', { nome: '', clip: [[60], [], [64]], passo: 0.5 }, 'piano'))
    expect(tocador.estado).toEqual({ id: 'a', i: -1, notas: [] })
    await passa(0.1)
    expect(tocador.estado?.notas).toEqual([60])
    await passa(0.6)
    expect(tocador.estado?.notas).toEqual([60])
    await passa(0.45)
    expect(tocador.estado).toEqual({ id: 'a', i: 1, notas: [64] })
    await passa(2)
    expect(tocador.estado).toBeNull()
    expect(vi.getTimerCount()).toBeLessThanOrEqual(1)
  })
  it('a roda volta ao começo e só um roteiro toca por vez', async () => {
    tocador.tocar(banda('b', [[45, 60, 64, 69], [41, 60, 65, 69]], { tempo: 0.5, tempos: 2 }))
    await passa(1.2)
    expect(tocador.estado?.i).toBe(1)
    await passa(1)
    expect(tocador.estado?.i).toBe(0)
    tocador.tocar(sequencia('c', { nome: '', clip: [[60]] }, 'limpo'))
    expect(tocador.estado?.id).toBe('c')
  })
})

describe('cartões', () => {
  let raiz: Root
  const caixa = document.createElement('div')
  document.body.append(caixa)
  beforeEach(() => { raiz = createRoot(caixa) })
  afterEach(() => act(async () => raiz.unmount()))
  it.each(cartoes)('$onde tem o que ouvir ou mexer', async ({ c, onde }) => {
    await act(async () => raiz.render(<Palco c={c} id={onde} />))
    const botoes = [...caixa.querySelectorAll<HTMLButtonElement>('.demo-corpo button, .faixas button')]
    expect(botoes.length).toBeGreaterThan(0)
    for (const b of botoes) expect(b.textContent || b.getAttribute('aria-label'), onde).toBeTruthy()
    // Todo botão aguenta um clique, e nada fica tocando depois.
    for (const b of botoes) if (b.isConnected) await act(async () => b.click())
    await passa(0.2)
    await act(async () => tocador.parar())
    expect(tocador.estado).toBeNull()
  })
})

import { describe, expect, it } from 'vitest'
import { SONGS } from '../src/data/songs'
import { chordChart, riff } from '../src/music/chart'
import { comprimento, coresDosAcordes, espacoDoNome, menorDistancia, seApresenta } from '../src/music/pista'
import { CORES_ACORDE, type Quadro } from '../src/ui/hud/pista/comum'
import { Fogo } from '../src/ui/hud/pista/fogo'
import { horizontal, medidas } from '../src/ui/hud/pista/horizontal'
import { vertical } from '../src/ui/hud/pista/vertical'

const nomes = (c: { events: Parameters<typeof seApresenta>[0]; meter: number }) => c.events.flatMap((e, i) => (seApresenta(c.events, i, c.meter) ? [`${e.beat}:${e.chord}`] : []))

describe('nome do acorde na pista', () => {
  it('aparece quando o acorde muda e no começo do compasso, não em toda batida', () => {
    expect(nomes(chordChart('Em G|G', 'baixo4', { bpm: 100 }))).toEqual(['0:Em', '2:G', '4:G'])
  })
  it('tem o espaço até o próximo nome para caber', () => {
    const c = chordChart('Em G|G', 'baixo4', { bpm: 100 })
    expect([0, 2, 4].map((i) => espacoDoNome(c.events, i, c.meter))).toEqual([2, 2, 1])
  })
  it('cada acorde tem a sua cor, e ela não muda no meio da música', () => {
    const cores = coresDosAcordes(chordChart('Em G|D Em', 'baixo4', { bpm: 100 }).events, ['a', 'b', 'c'])
    expect([...cores]).toEqual([['Em', 'a'], ['G', 'b'], ['D', 'c']])
  })
  it('o bloco deixa respiro sem sumir com a batida rápida', () => {
    for (const d of [0.25, 0.5, 1, 4]) {
      expect(comprimento(d)).toBeLessThan(d)
      expect(comprimento(d)).toBeGreaterThanOrEqual(d * 0.75)
    }
  })
})

describe('pista deitada', () => {
  it('a corda mais fina fica em cima, como na tablatura', () => {
    const { Y, topo, base } = medidas(1920, 480)
    const ys = [5, 4, 3, 2, 1, 0].map(Y)
    expect(ys).toEqual([...ys].sort((a, b) => a - b))
    expect(ys[0]).toBeGreaterThan(topo)
    expect(ys[5]).toBeLessThan(base)
  })
  it('em toda música e tela, notas seguidas não se cobrem e dá para ver o que vem', () => {
    for (const s of SONGS) for (const [W, H] of [[1920, 430], [1366, 230], [375, 170]]) {
      const menor = menorDistancia(s.chart.events)
      const m = medidas(W, H, menor)
      expect(m.ahead, `${s.id} ${W}`).toBeGreaterThanOrEqual(2.49)
      expect(menor * m.porTempo, `${s.id} ${W}`).toBeGreaterThan(m.raio * (W < 600 ? 1 : 1.9))
    }
  })
})

/** Contexto de mentira que anota os textos e recusa medida impossível, que no navegador vira desenho sumido ou exceção. */
function papel() {
  const textos: string[] = []
  const g = new Proxy({} as Record<string, unknown>, {
    get: (alvo, k) => alvo[k as string] ?? ((...a: unknown[]) => {
      for (const x of a) if (typeof x === 'number' && !Number.isFinite(x)) throw new Error(`${String(k)}(${a.join()})`)
      if (k === 'ellipse' && ((a[2] as number) < 0 || (a[3] as number) < 0)) throw new Error('raio negativo')
      if (k === 'fillText') textos.push(a[0] as string)
      if (k === 'measureText') return { width: (a[0] as string).length * 20 }
      return { addColorStop() {} }
    }),
    set: (alvo, k, v) => {
      if (/NaN|Infinity|undefined/.test(String(v))) throw new Error(`${String(k)} = ${String(v)}`)
      alvo[k as string] = v
      return true
    },
  }) as unknown as CanvasRenderingContext2D
  return { g, textos }
}
const quadro = (chart: Quadro['chart'], p: Partial<Quadro>) => {
  const { g, textos } = papel()
  return { textos, q: { g, W: 1280, H: 420, beat: 0, largada: 0, now: 1000, chart, seen: new Map(), rotulo: 'nome', cores: coresDosAcordes(chart.events, CORES_ACORDE), fogo: new Fogo(), ...p } as Quadro }
}
const numeros = (t: string[]) => t.filter((x) => /^\d+$/.test(x))

describe.each([['vertical', vertical], ['horizontal', horizontal]] as const)('desenho %s', (_, d) => {
  const acordes = chordChart('Em|G', 'classica', { bpm: 100 })
  it('com o nome, o acorde não mostra casas', () => {
    const { q, textos } = quadro(acordes, {})
    d.desenha(q)
    expect(textos).toContain('Em')
    expect(textos).toContain('G')
    expect(numeros(textos)).toEqual([])
  })
  it('com as casas, mostra o número de cada corda e também o nome', () => {
    const { q, textos } = quadro(acordes, { rotulo: 'casas' })
    d.desenha(q)
    expect(textos).toContain('Em')
    expect(numeros(textos).length).toBeGreaterThanOrEqual(12)
  })
  it('riff continua com números mesmo com o nome ligado', () => {
    const { q, textos } = quadro(riff('6:0 6:3 5:2+4:2', { bpm: 100 }), {})
    d.desenha(q)
    expect(numeros(textos).sort()).toEqual(['0', '2', '2', '3'])
  })
  it('largando do meio, o que ficou antes não aparece', () => {
    const { q, textos } = quadro(chordChart('Em|G', 'inteira', { bpm: 100 }), { beat: 3, largada: 4 })
    d.desenha(q)
    expect(textos).toContain('G')
    expect(textos).not.toContain('Em')
  })
  it('desenha todas as músicas, do começo ao fim, sem medida impossível', () => {
    for (const s of SONGS) for (const rotulo of ['nome', 'casas'] as const) for (const [W, H] of [[1920, 430], [375, 120], [320, 40]]) {
      for (let beat = -4; beat <= s.chart.beats; beat += 7.3) {
        const seen: Quadro['seen'] = new Map(s.chart.events.flatMap((e, i) => (e.beat < beat ? [[i, { v: (['otimo', 'bom', 'erro'] as const)[i % 3], at: 900 }] as const] : [])))
        expect(() => d.desenha(quadro(s.chart, { rotulo, W, H, beat, seen }).q), `${s.id} ${rotulo} ${beat}`).not.toThrow()
      }
    }
  })
  it('a linha de toque e o fogo ficam dentro da tela', () => {
    for (const [W, H] of [[1920, 430], [375, 170]]) {
      for (let c = 0; c < 6; c++) {
        const [x, y] = d.toque(W, H, c)
        expect(x > 0 && x < W && y > 0 && y < H).toBe(true)
      }
      for (const { de, ate } of d.brasas(W, H)) for (const [, y] of [de, ate]) expect(y > 0 && y <= H).toBe(true)
    }
  })
})

describe('fogo', () => {
  const brasas = vertical.brasas(1280, 420)
  const roda = (f: Fogo, s: number, aceso: boolean, parado = false) => { for (let t = 0; t < s; t += 1 / 60) f.anda(1 / 60, aceso, brasas, 420, parado) }
  it('acende aos poucos, e apaga de vez quando a sequência quebra', () => {
    const f = new Fogo()
    roda(f, 0.2, true)
    expect(f.forca).toBeGreaterThan(0)
    expect(f.forca).toBeLessThan(1)
    roda(f, 1, true)
    expect(f.forca).toBe(1)
    expect(f.chamas.length).toBeGreaterThan(20)
    roda(f, 1.5, false)
    expect(f.vivo).toBe(false)
  })
  it('não cresce sem parar', () => {
    const f = new Fogo()
    roda(f, 20, true)
    expect(f.chamas.length).toBeLessThanOrEqual(900)
  })
  it('com menos movimento, só brilha', () => {
    const f = new Fogo()
    roda(f, 2, true, true)
    expect([f.forca, f.chamas.length]).toEqual([1, 0])
  })
  it('faísca some sozinha', () => {
    const f = new Fogo()
    f.estoura(10, 10, 420, '#ffffff', 9)
    expect(f.faiscas).toHaveLength(9)
    roda(f, 1, false)
    expect(f.vivo).toBe(false)
  })
})

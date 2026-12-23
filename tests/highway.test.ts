import { describe, expect, it } from 'vitest'
import { SONGS } from '../src/data/songs'
import { chordChart, riff } from '../src/music/chart'
import { blockLength, chordColors, nameSpace, minDistance, showsName } from '../src/music/highway'
import { CHORD_COLORS, type DrawFrame } from '../src/ui/hud/highway/shared'
import { Fire } from '../src/ui/hud/highway/fire'
import { horizontal, metrics } from '../src/ui/hud/highway/horizontal'
import { vertical } from '../src/ui/hud/highway/vertical'

const names = (c: { events: Parameters<typeof showsName>[0]; meter: number }) => c.events.flatMap((e, i) => (showsName(c.events, i, c.meter) ? [`${e.beat}:${e.chord}`] : []))

describe('nome do acorde na pista', () => {
  it('aparece quando o acorde muda e no começo do compasso, não em toda batida', () => {
    expect(names(chordChart('Em G|G', 'down4', { bpm: 100 }))).toEqual(['0:Em', '2:G', '4:G'])
  })
  it('tem o espaço até o próximo nome para caber', () => {
    const c = chordChart('Em G|G', 'down4', { bpm: 100 })
    expect([0, 2, 4].map((i) => nameSpace(c.events, i, c.meter))).toEqual([2, 2, 1])
  })
  it('cada acorde tem a sua cor, e ela não muda no meio da música', () => {
    const colors = chordColors(chordChart('Em G|D Em', 'down4', { bpm: 100 }).events, ['a', 'b', 'c'])
    expect([...colors]).toEqual([['Em', 'a'], ['G', 'b'], ['D', 'c']])
  })
  it('o bloco deixa respiro sem sumir com a batida rápida', () => {
    for (const d of [0.25, 0.5, 1, 4]) {
      expect(blockLength(d)).toBeLessThan(d)
      expect(blockLength(d)).toBeGreaterThanOrEqual(d * 0.75)
    }
  })
})

describe('pista deitada', () => {
  it('a corda mais fina fica em cima, como na tablatura', () => {
    const { Y, top, base } = metrics(1920, 480)
    const ys = [5, 4, 3, 2, 1, 0].map(Y)
    expect(ys).toEqual([...ys].sort((a, b) => a - b))
    expect(ys[0]).toBeGreaterThan(top)
    expect(ys[5]).toBeLessThan(base)
  })
  it('em toda música e tela, notas seguidas não se cobrem e dá para ver o que vem', () => {
    for (const s of SONGS) for (const [W, H] of [[1920, 430], [1366, 230], [375, 170]]) {
      const minor = minDistance(s.chart.events)
      const m = metrics(W, H, minor)
      expect(m.ahead, `${s.id} ${W}`).toBeGreaterThanOrEqual(2.49)
      expect(minor * m.perBeat, `${s.id} ${W}`).toBeGreaterThan(m.bolt * (W < 600 ? 1 : 1.9))
    }
  })
})

/** Contexto de mentira que anota os textos e recusa medida impossível, que no navegador vira desenho sumido ou exceção. */
function role() {
  const texts: string[] = []
  const g = new Proxy({} as Record<string, unknown>, {
    get: (target, k) => target[k as string] ?? ((...a: unknown[]) => {
      for (const x of a) if (typeof x === 'number' && !Number.isFinite(x)) throw new Error(`${String(k)}(${a.join()})`)
      if (k === 'ellipse' && ((a[2] as number) < 0 || (a[3] as number) < 0)) throw new Error('raio negativo')
      if (k === 'fillText') texts.push(a[0] as string)
      if (k === 'measureText') return { width: (a[0] as string).length * 20 }
      return { addColorStop() {} }
    }),
    set: (target, k, v) => {
      if (/NaN|Infinity|undefined/.test(String(v))) throw new Error(`${String(k)} = ${String(v)}`)
      target[k as string] = v
      return true
    },
  }) as unknown as CanvasRenderingContext2D
  return { g, texts }
}
const frame = (chart: DrawFrame['chart'], p: Partial<DrawFrame>) => {
  const { g, texts } = role()
  return { texts, q: { g, W: 1280, H: 420, beat: 0, startBeat: 0, now: 1000, chart, seen: new Map(), label: 'name', colors: chordColors(chart.events, CHORD_COLORS), fire: new Fire(), ...p } as DrawFrame }
}
const numbers = (t: string[]) => t.filter((x) => /^\d+$/.test(x))

describe.each([['vertical', vertical], ['horizontal', horizontal]] as const)('desenho %s', (_, d) => {
  const chords = chordChart('Em|G', 'classic', { bpm: 100 })
  it('com o nome, o acorde não mostra casas', () => {
    const { q, texts } = frame(chords, {})
    d.draw(q)
    expect(texts).toContain('Em')
    expect(texts).toContain('G')
    expect(numbers(texts)).toEqual([])
  })
  it('com as casas, mostra o número de cada corda e também o nome', () => {
    const { q, texts } = frame(chords, { label: 'frets' })
    d.draw(q)
    expect(texts).toContain('Em')
    expect(numbers(texts).length).toBeGreaterThanOrEqual(12)
  })
  it('riff continua com números mesmo com o nome ligado', () => {
    const { q, texts } = frame(riff('6:0 6:3 5:2+4:2', { bpm: 100 }), {})
    d.draw(q)
    expect(numbers(texts).sort()).toEqual(['0', '2', '2', '3'])
  })
  it('largando do meio, o que ficou antes não aparece', () => {
    const { q, texts } = frame(chordChart('Em|G', 'whole', { bpm: 100 }), { beat: 3, startBeat: 4 })
    d.draw(q)
    expect(texts).toContain('G')
    expect(texts).not.toContain('Em')
  })
  it('desenha todas as músicas, do começo ao fim, sem medida impossível', () => {
    for (const s of SONGS) for (const label of ['name', 'frets'] as const) for (const [W, H] of [[1920, 430], [375, 120], [320, 40]]) {
      for (let beat = -4; beat <= s.chart.beats; beat += 7.3) {
        const seen: DrawFrame['seen'] = new Map(s.chart.events.flatMap((e, i) => (e.beat < beat ? [[i, { v: (['perfect', 'good', 'miss'] as const)[i % 3], at: 900 }] as const] : [])))
        expect(() => d.draw(frame(s.chart, { label, W, H, beat, seen }).q), `${s.id} ${label} ${beat}`).not.toThrow()
      }
    }
  })
  it('a linha de toque e o fogo ficam dentro da tela', () => {
    for (const [W, H] of [[1920, 430], [375, 170]]) {
      for (let c = 0; c < 6; c++) {
        const [x, y] = d.hitPoint(W, H, c)
        expect(x > 0 && x < W && y > 0 && y < H).toBe(true)
      }
      for (const { from, to } of d.embers(W, H)) for (const [, y] of [from, to]) expect(y > 0 && y <= H).toBe(true)
    }
  })
})

describe('fire', () => {
  const embers = vertical.embers(1280, 420)
  const wheel = (f: Fire, s: number, lit: boolean, still = false) => { for (let t = 0; t < s; t += 1 / 60) f.advance(1 / 60, lit, embers, 420, still) }
  it('acende aos poucos, e apaga de vez quando a sequência quebra', () => {
    const f = new Fire()
    wheel(f, 0.2, true)
    expect(f.strength).toBeGreaterThan(0)
    expect(f.strength).toBeLessThan(1)
    wheel(f, 1, true)
    expect(f.strength).toBe(1)
    expect(f.flames.length).toBeGreaterThan(20)
    wheel(f, 1.5, false)
    expect(f.alive).toBe(false)
  })
  it('não cresce sem parar', () => {
    const f = new Fire()
    wheel(f, 20, true)
    expect(f.flames.length).toBeLessThanOrEqual(900)
  })
  it('com menos movimento, só brilha', () => {
    const f = new Fire()
    wheel(f, 2, true, true)
    expect([f.strength, f.flames.length]).toEqual([1, 0])
  })
  it('faísca some sozinha', () => {
    const f = new Fire()
    f.burst(10, 10, 420, '#ffffff', 9)
    expect(f.sparks).toHaveLength(9)
    wheel(f, 1, false)
    expect(f.alive).toBe(false)
  })
})

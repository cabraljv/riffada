import { beforeEach, describe, expect, it } from 'vitest'
import { musicaDoArquivo } from '../dev/alinhar/arquivo'
import { estica } from '../src/audio/estica'
import { Transport, type Som } from '../src/audio/transport'
import { ligacaoDe, temGravacao } from '../src/data/gravacoes'
import { SONGS } from '../src/data/songs'
import { chordChart, comAcordes, sliceChart } from '../src/music/chart'
import { naGravacao, trechosDe } from '../src/music/gravada'
import { segundosEm, tempoEm } from '../src/music/relogio'
import type { Ligacao } from '../src/tipos/gravacao'

const curta = chordChart('G D | Am', 'baixo4', { bpm: 60, repeat: 2 })
const partes = trechosDe(curta)
/** Liga trechos seguidos; cada um diz qual é, quando começa e quanto dura cada meia batida. */
const ligacao = (t: [number, number, number][], segundos: number): Ligacao => {
  const batidas: number[] = []
  const trechos: Ligacao['trechos'] = t.map(([trecho, de, meia]) => {
    const n = partes[trecho].tempos
    // No solo a banda continua batendo, uma por segundo.
    while (batidas.length && de - batidas.at(-1)! > 1.5) batidas.push(batidas.at(-1)! + 1)
    if (Math.abs((batidas.at(-1) ?? -9) - de) > 1e-6) batidas.push(de)
    const a = batidas.length - 1
    for (let i = 1; i <= n; i++) batidas.push(de + i * 2 * meia)
    return [trecho, a * 2, (a + n) * 2]
  })
  return { arquivo: '', origem: '', sha256: '', tom: 0, desafino: 0, segundos, cobre: 1, batidas, trechos }
}

describe('pista do tamanho da gravação', () => {
  // Introdução de 4 s, uma volta, 8 s de solo, outra volta mais lenta e um fim.
  const l = ligacao([[0, 4, 0.5], [1, 6, 0.5], [2, 8, 0.5], [0, 20, 0.55], [1, 22.2, 0.55], [2, 24.4, 0.55]], 33)
  const p = naGravacao(curta, l)
  it('põe cada acorde no segundo em que ele soa', () => {
    const trocas = p.events.filter((e, i) => e.chord !== p.events[i - 1]?.chord || e.beat - p.events[i - 1].beat > 2)
    expect(trocas.map((e) => [e.chord, +segundosEm(p, e.beat).toFixed(2)])).toEqual([['G', 4], ['D', 6], ['Am', 8], ['G', 20], ['D', 22.2], ['Am', 24.4]])
  })
  it('compassos inteiros, vazios onde a cifra não chega, até o fim do arquivo', () => {
    expect(p.beats % 4).toBe(0)
    expect(p.marcas).toHaveLength(p.beats + 1)
    expect(p.marcas!.every((m, i, a) => !i || m > a[i - 1])).toBe(true)
    expect(p.events.filter((e) => e.chord === 'G').every((e) => e.beat % 4 < 2)).toBe(true)
    expect(p.marcas![p.beats]).toBeCloseTo(33, 5)
  })
  it('um trecho para treinar leva o pedaço certo da gravação', () => {
    const s = sliceChart(p, 1, 2)
    expect([segundosEm(s, 0), segundosEm(s, s.beats)]).toEqual([segundosEm(p, 4), segundosEm(p, 8)])
  })
  it('gravação que começa no meio do compasso', () => {
    const q = naGravacao(curta, ligacao([[1, 0, 0.5], [2, 2, 0.5], [0, 6, 0.5], [1, 8, 0.5]], 10))
    expect(q.events[0]).toMatchObject({ chord: 'D', beat: 2 })
    expect(segundosEm(q, 2)).toBeCloseTo(0, 5)
    expect(q.marcas!.every((m, i, a) => !i || m > a[i - 1])).toBe(true)
  })
  it('outra versão da música cai nos mesmos lugares, mesmo quando dois acordes viram um só', () => {
    const q = naGravacao(comAcordes(curta, { D: 'G' }), l, curta)
    expect(q.events.map((e) => e.beat)).toEqual(p.events.map((e) => e.beat))
    expect(q.marcas).toEqual(p.marcas)
  })
  it('acorde que dura metade do escrito vira meia batida, no andamento da música', () => {
    const c = chordChart('Em | C', 'baixo8', { bpm: 120, repeat: 2 })
    // A 120 bpm, cada acorde dura 1 s em vez de 2.
    const q = naGravacao(c, { ...l, batidas: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4], trechos: [[0, 0, 4], [1, 4, 8], [0, 8, 12], [1, 12, 16]], segundos: 4 })
    expect([q.bpm, q.beats]).toEqual([120, 8])
    expect(q.events.filter((e, i) => e.chord !== q.events[i - 1]?.chord).map((e) => [e.chord, e.beat])).toEqual([['Em', 0], ['C', 2], ['Em', 4], ['C', 6]])
    expect(q.events).toHaveLength(16)
  })
  it('ir e voltar entre tempo e segundo, na contagem e na segunda volta também', () => {
    for (const t of [-4, 0, 3.3, 17.25, p.beats, p.beats + 5.5]) expect(tempoEm(p, segundosEm(p, t))).toBeCloseTo(t, 6)
  })
})

it('em toda música pronta, cada acorde é palhetado na hora em que entra', () => {
  for (const { id, chart: c } of SONGS) {
    if (c.kind !== 'acordes') continue
    let tempo = 0
    for (const t of trechosDe(c)) {
      expect(c.events.find((e) => Math.abs(e.beat - tempo) < 1e-6)?.chord, `${id}, tempo ${tempo}`).toBe(t.acorde)
      tempo += t.tempos
    }
  }
})

describe('tocador com gravação', () => {
  const audio = { now: 0, cliques: [] as number[] }
  const som: Som = { get now() { return audio.now }, tone: 'limpo', start: () => null as never, click: (at) => void audio.cliques.push(at), drum() {}, strum() {}, silence() {} }
  beforeEach(() => void Object.assign(audio, { now: 0, cliques: [] }))
  const p = naGravacao(curta, ligacao([[0, 0, 0.5], [1, 2, 0.5], [2, 4, 0.6]], 8.8))
  const abre = (o: Partial<Transport['o']> = {}) => {
    const toques: number[][] = []
    const t = new Transport({ chart: p, speed: 1, loop: false, guide: false, drums: false, click: true, onEnd: () => {}, gravacao: { toca: (...a) => void toques.push(a), cala: () => {} }, ...o }, som)
    const anda = (ate: number) => { for (; audio.now < ate; audio.now += 0.05) (t as unknown as { tick: () => void }).tick() }
    return { t, toques, anda }
  }
  it('larga a gravação no fim da contagem, no segundo certo, e o clique segue as batidas dela', () => {
    const { t, toques, anda } = abre({ speed: 0.5 })
    t.play(4)
    const [at, seg, dura] = toques[0]
    expect(at).toBeCloseTo(t.timeOf(4), 6)
    expect([seg, +dura.toFixed(4)]).toEqual([4, 4.8])
    anda(at + 3)
    // 1,2 s por tempo na gravação, pela metade da velocidade.
    expect(audio.cliques.filter((c) => c > at - 0.01).slice(0, 2).map((c) => +(c - at).toFixed(3))).toEqual([0, 2.4])
    t.stop()
  })
  it('a contagem anda no andamento da música, mesmo largando depois de um trecho torto', () => {
    // O compasso antes do tempo 8 passa em meio segundo.
    const torto = { ...p, marcas: [...p.marcas!.slice(0, 5), 4.1, 4.2, 4.3, 4.5, ...[1, 2, 3, 4].map((k) => 4.5 + k)], beats: 12, bpm: 60 }
    const { t } = abre({ chart: torto })
    t.play(8)
    expect([4, 5, 6, 7, 8].map((b) => +(t.timeOf(b) - t.timeOf(4)).toFixed(6))).toEqual([0, 1, 2, 3, 4])
    audio.now = t.timeOf(6.5)
    expect(t.beat).toBeCloseTo(6.5, 6)
    audio.now = t.timeOf(9.5)
    expect(t.beat).toBeCloseTo(9.5, 6)
    t.stop()
  })
  it('do começo, o que a gravação tem antes do primeiro compasso soa durante a contagem', () => {
    const c = naGravacao(curta, ligacao([[0, 1.28, 0.5], [1, 3.28, 0.5], [2, 5.28, 0.5]], 9.28))
    expect(c.marcas![0]).toBeCloseTo(1.28, 6)
    const { t, toques } = abre({ chart: c })
    t.play(0)
    expect(toques[0][1]).toBeCloseTo(0, 6)
    expect(t.timeOf(0) - toques[0][0]).toBeCloseTo(1.28, 6)
    t.stop()
  })
  it('repetindo, a gravação recomeça junto com a pista', () => {
    const { t, toques, anda } = abre({ loop: true })
    t.play(0)
    anda(t.timeOf(p.beats) + 0.5)
    expect(toques).toHaveLength(2)
    expect(toques[1][0]).toBeCloseTo(t.timeOf(p.beats), 6)
    expect(toques[1][1]).toBe(p.marcas![0])
    t.stop()
  })
})

describe('esticar', () => {
  const taxa = 22050
  /** Um estalo por segundo sobre um Lá. */
  const x = Float32Array.from({ length: taxa * 6 }, (_, i) => Math.sin((2 * Math.PI * 220 * i) / taxa) * 0.2 + (i % taxa < 40 && i > 100 ? 0.8 : 0))
  it.each([1.25, 2, 0.8])('a %s vezes, dura o esperado, os ataques caem no lugar e a nota é a mesma', (f) => {
    const [y] = estica([x], f, taxa)
    expect(y.length / x.length).toBeCloseTo(f, 3)
    for (const s of [1, 2, 3, 4]) {
      const c = Math.round(s * f * taxa)
      let topo = c - 1500
      for (let i = c - 1500; i < c + 1500; i++) if (Math.abs(y[i]) > Math.abs(y[topo])) topo = i
      expect(Math.abs(topo - c) / taxa).toBeLessThan(0.025)
    }
    let voltas = 0
    const [a, b] = [Math.round(1.2 * f * taxa), Math.round(1.8 * f * taxa)]
    for (let i = a; i < b; i++) if (y[i - 1] < 0 && y[i] >= 0) voltas++
    expect(voltas / ((b - a) / taxa)).toBeCloseTo(220, -1)
  })
})

describe('de que música é o arquivo', () => {
  it.each([
    ["Bob Dylan - Knockin' On Heaven's Door (Official Audio).opus", 'heavens-door'], ['Que Pais É Este.opus', 'que-pais'], ['Será.opus', 'sera'],
    ['Mozart - Rondo Alla Turca (Turkish March).opus', 'marcha-turca'], ['Where Did You Sleep Last Night？.opus', 'in-the-pines'], ['CAPITAL INICIAL ｜ NATASHA - ACÚSTICO MTV.opus', 'natasha'],
    ['Pais E Filhos.opus', 'pais-e-filhos'], ['Tim Maia - Você.mp3', undefined],
  ])('%s', (nome, id) => expect(musicaDoArquivo(nome)?.id).toBe(id))
  it('todo título leva à própria música', () => {
    for (const s of SONGS) expect(musicaDoArquivo(`${s.artista} - ${s.titulo}.mp3`)?.id).toBe(s.id)
  })
})

describe('ligações guardadas', () => {
  it('cada uma é de uma música que existe, com trechos e batidas que existem, e dá uma pista inteira', async () => {
    const ids = SONGS.map((s) => s.id).filter(temGravacao)
    expect(ids.length).toBeGreaterThan(30)
    for (const id of ids) {
      const { chart } = SONGS.find((s) => s.id === id)!
      const l = (await ligacaoDe(id))!
      const n = trechosDe(chart).length
      expect(l.arquivo).toMatch(new RegExp(`^${id}\\.(opus|m4a|mp3|ogg)$`))
      expect(l.trechos.every(([t, a, b]) => t < n && a >= 0 && b > a && b <= (l.batidas.length - 1) * 2), id).toBe(true)
      const p = naGravacao(chart, l)
      expect(p.marcas, id).toHaveLength(p.beats + 1)
      expect(p.marcas!.every((m, i, a) => !i || m > a[i - 1]), id).toBe(true)
      // A pista não pode disparar nem travar nos compassos vazios.
      const passo = 60 / p.bpm
      const ritmo = p.marcas!.slice(1).map((m, i) => passo / (m - p.marcas![i]))
      expect(Math.max(...ritmo), id).toBeLessThan(2)
      expect(Math.min(...ritmo), id).toBeGreaterThan(0.45)
      // Ninguém acompanha uma batida no dobro da velocidade da música.
      if (chart.kind === 'acordes') expect(p.bpm / chart.bpm, id).toBeLessThan(1.6)
    }
  })
})

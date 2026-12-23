import { beforeEach, describe, expect, it } from 'vitest'
import { songOfFile } from '../dev/align/file'
import { stretch } from '../src/audio/stretch'
import { Transport, type Engine } from '../src/audio/transport'
import { recordingLink, hasRecording } from '../src/data/recordings'
import { SONGS } from '../src/data/songs'
import { chordChart, withChords, sliceChart } from '../src/music/chart'
import { onRecording, sectionsOf } from '../src/music/recorded'
import { secondsAt, beatAt } from '../src/music/clock'
import type { RecordingLink } from '../src/types/recording'

const short = chordChart('G D | Am', 'down4', { bpm: 60, repeat: 2 })
const parts = sectionsOf(short)
/** Liga trechos seguidos; cada um diz qual é, quando começa e quanto dura cada meia batida. */
const link = (t: [number, number, number][], seconds: number): RecordingLink => {
  const beats: number[] = []
  const sections: RecordingLink['sections'] = t.map(([section, from, half]) => {
    const n = parts[section].beats
    // No solo a banda continua batendo, uma por segundo.
    while (beats.length && from - beats.at(-1)! > 1.5) beats.push(beats.at(-1)! + 1)
    if (Math.abs((beats.at(-1) ?? -9) - from) > 1e-6) beats.push(from)
    const a = beats.length - 1
    for (let i = 1; i <= n; i++) beats.push(from + i * 2 * half)
    return [section, a * 2, (a + n) * 2]
  })
  return { file: '', source: '', sha256: '', shift: 0, detune: 0, seconds, coverage: 1, beats, sections }
}

describe('pista do tamanho da gravação', () => {
  // Introdução de 4 s, uma volta, 8 s de solo, outra volta mais lenta e um fim.
  const l = link([[0, 4, 0.5], [1, 6, 0.5], [2, 8, 0.5], [0, 20, 0.55], [1, 22.2, 0.55], [2, 24.4, 0.55]], 33)
  const p = onRecording(short, l)
  it('põe cada acorde no segundo em que ele soa', () => {
    const changes = p.events.filter((e, i) => e.chord !== p.events[i - 1]?.chord || e.beat - p.events[i - 1].beat > 2)
    expect(changes.map((e) => [e.chord, +secondsAt(p, e.beat).toFixed(2)])).toEqual([['G', 4], ['D', 6], ['Am', 8], ['G', 20], ['D', 22.2], ['Am', 24.4]])
  })
  it('compassos inteiros, vazios onde a cifra não chega, até o fim do arquivo', () => {
    expect(p.beats % 4).toBe(0)
    expect(p.beatTimes).toHaveLength(p.beats + 1)
    expect(p.beatTimes!.every((m, i, a) => !i || m > a[i - 1])).toBe(true)
    expect(p.events.filter((e) => e.chord === 'G').every((e) => e.beat % 4 < 2)).toBe(true)
    expect(p.beatTimes![p.beats]).toBeCloseTo(33, 5)
  })
  it('um trecho para treinar leva o pedaço certo da gravação', () => {
    const s = sliceChart(p, 1, 2)
    expect([secondsAt(s, 0), secondsAt(s, s.beats)]).toEqual([secondsAt(p, 4), secondsAt(p, 8)])
  })
  it('gravação que começa no meio do compasso', () => {
    const q = onRecording(short, link([[1, 0, 0.5], [2, 2, 0.5], [0, 6, 0.5], [1, 8, 0.5]], 10))
    expect(q.events[0]).toMatchObject({ chord: 'D', beat: 2 })
    expect(secondsAt(q, 2)).toBeCloseTo(0, 5)
    expect(q.beatTimes!.every((m, i, a) => !i || m > a[i - 1])).toBe(true)
  })
  it('outra versão da música cai nos mesmos lugares, mesmo quando dois acordes viram um só', () => {
    const q = onRecording(withChords(short, { D: 'G' }), l, short)
    expect(q.events.map((e) => e.beat)).toEqual(p.events.map((e) => e.beat))
    expect(q.beatTimes).toEqual(p.beatTimes)
  })
  it('acorde que dura metade do escrito vira meia batida, no andamento da música', () => {
    const c = chordChart('Em | C', 'down8', { bpm: 120, repeat: 2 })
    // A 120 bpm, cada acorde dura 1 s em vez de 2.
    const q = onRecording(c, { ...l, beats: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4], sections: [[0, 0, 4], [1, 4, 8], [0, 8, 12], [1, 12, 16]], seconds: 4 })
    expect([q.bpm, q.beats]).toEqual([120, 8])
    expect(q.events.filter((e, i) => e.chord !== q.events[i - 1]?.chord).map((e) => [e.chord, e.beat])).toEqual([['Em', 0], ['C', 2], ['Em', 4], ['C', 6]])
    expect(q.events).toHaveLength(16)
  })
  it('ir e voltar entre tempo e segundo, na contagem e na segunda volta também', () => {
    for (const t of [-4, 0, 3.3, 17.25, p.beats, p.beats + 5.5]) expect(beatAt(p, secondsAt(p, t))).toBeCloseTo(t, 6)
  })
})

it('em toda música pronta, cada acorde é palhetado na hora em que entra', () => {
  for (const { id, chart: c } of SONGS) {
    if (c.kind !== 'chords') continue
    let beat = 0
    for (const t of sectionsOf(c)) {
      expect(c.events.find((e) => Math.abs(e.beat - beat) < 1e-6)?.chord, `${id}, tempo ${beat}`).toBe(t.chord)
      beat += t.beats
    }
  }
})

describe('tocador com gravação', () => {
  const audio = { now: 0, clicks: [] as number[] }
  const sound: Engine = { get now() { return audio.now }, tone: 'clean', start: () => null as never, click: (at) => void audio.clicks.push(at), drum() {}, strum() {}, silence() {} }
  beforeEach(() => void Object.assign(audio, { now: 0, clicks: [] }))
  const p = onRecording(short, link([[0, 0, 0.5], [1, 2, 0.5], [2, 4, 0.6]], 8.8))
  const open = (o: Partial<Transport['o']> = {}) => {
    const strokes: number[][] = []
    const t = new Transport({ chart: p, speed: 1, loop: false, guide: false, drums: false, click: true, onEnd: () => {}, recording: { play: (...a) => void strokes.push(a), silence: () => {} }, ...o }, sound)
    const advance = (to: number) => { for (; audio.now < to; audio.now += 0.05) (t as unknown as { tick: () => void }).tick() }
    return { t, strokes, advance }
  }
  it('larga a gravação no fim da contagem, no segundo certo, e o clique segue as batidas dela', () => {
    const { t, strokes, advance } = open({ speed: 0.5 })
    t.play(4)
    const [at, sec, duration] = strokes[0]
    expect(at).toBeCloseTo(t.timeOf(4), 6)
    expect([sec, +duration.toFixed(4)]).toEqual([4, 4.8])
    advance(at + 3)
    // 1,2 s por tempo na gravação, pela metade da velocidade.
    expect(audio.clicks.filter((c) => c > at - 0.01).slice(0, 2).map((c) => +(c - at).toFixed(3))).toEqual([0, 2.4])
    t.stop()
  })
  it('a contagem anda no andamento da música, mesmo largando depois de um trecho torto', () => {
    // O compasso antes do tempo 8 passa em meio segundo.
    const skew = { ...p, beatTimes: [...p.beatTimes!.slice(0, 5), 4.1, 4.2, 4.3, 4.5, ...[1, 2, 3, 4].map((k) => 4.5 + k)], beats: 12, bpm: 60 }
    const { t } = open({ chart: skew })
    t.play(8)
    expect([4, 5, 6, 7, 8].map((b) => +(t.timeOf(b) - t.timeOf(4)).toFixed(6))).toEqual([0, 1, 2, 3, 4])
    audio.now = t.timeOf(6.5)
    expect(t.beat).toBeCloseTo(6.5, 6)
    audio.now = t.timeOf(9.5)
    expect(t.beat).toBeCloseTo(9.5, 6)
    t.stop()
  })
  it('do começo, o que a gravação tem antes do primeiro compasso soa durante a contagem', () => {
    const c = onRecording(short, link([[0, 1.28, 0.5], [1, 3.28, 0.5], [2, 5.28, 0.5]], 9.28))
    expect(c.beatTimes![0]).toBeCloseTo(1.28, 6)
    const { t, strokes } = open({ chart: c })
    t.play(0)
    expect(strokes[0][1]).toBeCloseTo(0, 6)
    expect(t.timeOf(0) - strokes[0][0]).toBeCloseTo(1.28, 6)
    t.stop()
  })
  it('repetindo, a gravação recomeça junto com a pista', () => {
    const { t, strokes, advance } = open({ loop: true })
    t.play(0)
    advance(t.timeOf(p.beats) + 0.5)
    expect(strokes).toHaveLength(2)
    expect(strokes[1][0]).toBeCloseTo(t.timeOf(p.beats), 6)
    expect(strokes[1][1]).toBe(p.beatTimes![0])
    t.stop()
  })
})

describe('esticar', () => {
  const rate = 22050
  /** Um estalo por segundo sobre um Lá. */
  const x = Float32Array.from({ length: rate * 6 }, (_, i) => Math.sin((2 * Math.PI * 220 * i) / rate) * 0.2 + (i % rate < 40 && i > 100 ? 0.8 : 0))
  it.each([1.25, 2, 0.8])('a %s vezes, dura o esperado, os ataques caem no lugar e a nota é a mesma', (f) => {
    const [y] = stretch([x], f, rate)
    expect(y.length / x.length).toBeCloseTo(f, 3)
    for (const s of [1, 2, 3, 4]) {
      const c = Math.round(s * f * rate)
      let top = c - 1500
      for (let i = c - 1500; i < c + 1500; i++) if (Math.abs(y[i]) > Math.abs(y[top])) top = i
      expect(Math.abs(top - c) / rate).toBeLessThan(0.025)
    }
    let laps = 0
    const [a, b] = [Math.round(1.2 * f * rate), Math.round(1.8 * f * rate)]
    for (let i = a; i < b; i++) if (y[i - 1] < 0 && y[i] >= 0) laps++
    expect(laps / ((b - a) / rate)).toBeCloseTo(220, -1)
  })
})

describe('de que música é o arquivo', () => {
  it.each([
    ["Bob Dylan - Knockin' On Heaven's Door (Official Audio).opus", 'heavens-door'], ['Que Pais É Este.opus', 'que-pais'], ['Será.opus', 'sera'],
    ['Mozart - Rondo Alla Turca (Turkish March).opus', 'turkish-march'], ['Where Did You Sleep Last Night？.opus', 'in-the-pines'], ['CAPITAL INICIAL ｜ NATASHA - ACÚSTICO MTV.opus', 'natasha'],
    ['Pais E Filhos.opus', 'pais-e-filhos'], ['Tim Maia - Você.mp3', undefined],
  ])('%s', (name, id) => expect(songOfFile(name)?.id).toBe(id))
  it('todo título leva à própria música', () => {
    for (const s of SONGS) expect(songOfFile(`${s.artist} - ${s.title}.mp3`)?.id).toBe(s.id)
  })
})

describe('ligações guardadas', () => {
  /** Recordings already on the server when the song ids changed. */
  const OLD_FILES: Record<string, string> = { 'silent-night': 'noite-feliz', 'rising-sun': 'sol-nascente' }
  it('cada uma é de uma música que existe, com trechos e batidas que existem, e dá uma pista inteira', async () => {
    const ids = SONGS.map((s) => s.id).filter(hasRecording)
    expect(ids.length).toBeGreaterThan(30)
    for (const id of ids) {
      const { chart } = SONGS.find((s) => s.id === id)!
      const l = (await recordingLink(id))!
      const n = sectionsOf(chart).length
      expect(l.file).toMatch(new RegExp(`^${OLD_FILES[id] ?? id}\\.(opus|m4a|mp3|ogg)$`))
      expect(l.sections.every(([t, a, b]) => t < n && a >= 0 && b > a && b <= (l.beats.length - 1) * 2), id).toBe(true)
      const p = onRecording(chart, l)
      expect(p.beatTimes, id).toHaveLength(p.beats + 1)
      expect(p.beatTimes!.every((m, i, a) => !i || m > a[i - 1]), id).toBe(true)
      // A pista não pode disparar nem travar nos compassos vazios.
      const step = 60 / p.bpm
      const rhythm = p.beatTimes!.slice(1).map((m, i) => step / (m - p.beatTimes![i]))
      expect(Math.max(...rhythm), id).toBeLessThan(2)
      expect(Math.min(...rhythm), id).toBeGreaterThan(0.45)
      // Ninguém acompanha uma batida no dobro da velocidade da música.
      if (chart.kind === 'chords') expect(p.bpm / chart.bpm, id).toBeLessThan(1.6)
    }
  })
})

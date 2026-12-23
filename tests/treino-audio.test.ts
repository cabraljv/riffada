import { describe, expect, it } from 'vitest'
import { ChordEar } from '../src/audio/chord-ear'
import { Judge, ONSET_BACK } from '../src/audio/judge'
import { chartDe, EXERCICIOS } from '../src/data/exercicios'
import { SONGS } from '../src/data/songs'
import { chordNotes, type Chart } from '../src/music/chart'
import { LIBRARY } from '../src/music/chords'
import { foiLimpa } from '../src/music/escada'
import { escuta, grava } from './guitarrista'

/** Toca uma volta do exercício e devolve quantas notas o app aceitou. */
function volta(c: Chart, bpm: number, erra: (i: number) => boolean = () => false) {
  const spb = 60 / bpm
  const tape = grava(c.events.map((e, i) => ({ at: 0.5 + e.beat * spb, notes: e.notes, tech: e.tech, semis: erra(i) ? 1 : 0 })), 1.5 + c.beats * spb)
  const j = new Judge(c.events, (i) => 0.5 + c.events[i].beat * spb, () => {})
  escuta(tape, (f) => {
    if (f.onset) j.onset(f.at - ONSET_BACK)
    j.hear(f.samples, f.rate, f.at)
    j.expire(f.at, 0.42)
  })
  j.expire(Infinity)
  return j.tally.otimo + j.tally.bom
}

describe('escada pela guitarra', () => {
  for (const e of EXERCICIOS) if (e.tipo === 'escada') {
    it(`${e.nome}: tocar certo passa limpo em todo degrau que o app se propõe a ouvir`, () => {
      const c = chartDe(e)
      for (let bpm = e.ouve; bpm >= e.medida.inicio; bpm -= 15) {
        const ok = volta(c, bpm)
        expect(foiLimpa(ok, c.events.length), `${bpm} bpm: ${ok} de ${c.events.length}`).toBe(true)
      }
    }, 60_000)
  }
  it('uma nota ou batida errada a cada três não passa', () => {
    for (const e of EXERCICIOS) if (e.tipo === 'escada') {
      const c = chartDe(e)
      expect(foiLimpa(volta(c, e.medida.inicio, (i) => i % 3 === 1), c.events.length), e.nome).toBe(false)
    }
  }, 60_000)
})

describe('melodias pela guitarra', () => {
  for (const s of SONGS) if (s.tipo === 'riff') {
    it(`${s.titulo}: tocar certo no andamento normal é aceito`, () => {
      const ok = volta(s.chart, s.chart.bpm)
      expect(ok / s.chart.events.length, `${ok} de ${s.chart.events.length}`).toBeGreaterThanOrEqual(0.95)
    }, 60_000)
  }
})

describe('cartas pela guitarra', () => {
  const all = LIBRARY.flatMap((g) => g.acordes)
  const joga = (antes: string, tocado: string, pedido: string) => {
    const ear = new ChordEar()
    const heard: string[] = []
    const tape = grava([{ at: 0.4, notes: chordNotes(antes) }, ...(tocado ? [{ at: 1.4, notes: chordNotes(tocado) }] : [])], 2.8, 0, true)
    escuta(tape, (f) => {
      if (f.at < 1.2) return
      const r = ear.feed(f, pedido, all)
      if (r) heard.push(r.ok ? 'certo' : r.nome)
    })
    return heard
  }
  it('reconhece todo acorde da biblioteca, vindo de qualquer outro', () => {
    for (const a of all) for (const b of ['Em', 'G', 'A5']) if (a !== b) expect(joga(b, a, a), `${b} e depois ${a}`).toContain('certo')
  }, 60_000)
  it('o acorde anterior ainda soando não vira a carta seguinte', () => {
    for (const [b, a] of [['Em', 'G'], ['Am', 'C'], ['Em', 'Em7'], ['C', 'Am'], ['E', 'E7']]) expect(joga(b, '', a)).not.toContain('certo')
  })
  it('acorde trocado não passa, e o app diz o que soou', () => {
    for (const [pedido, tocado] of [['Em', 'E'], ['E', 'Em'], ['Am', 'A'], ['A', 'Am'], ['G', 'C'], ['D', 'Dm'], ['C', 'Am'], ['G5', 'A5']]) {
      const r = joga('B7', tocado, pedido)
      expect(r, `pediu ${pedido}, tocou ${tocado}`).not.toContain('certo')
      expect(r.length).toBeGreaterThan(0)
    }
  })
})

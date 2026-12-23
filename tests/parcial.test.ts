import { describe, expect, it } from 'vitest'
import { explain, Judge, ONSET_BACK, type Outcome } from '../src/audio/judge'
import { chordNotes, noteMidi, type ChartEvent, type Note } from '../src/music/chart'
import { chordTones, parseChordName } from '../src/music/theory'
import { escuta, grava } from './guitarrista'

type Tocado = Pick<Note, 'string' | 'fret'>[]
/** Toca o acorde anterior, depois o que a pessoa fez no lugar do pedido, e devolve o que o app achou. */
function julga(antes: ChartEvent, pedido: ChartEvent, feito: Tocado, drive = 0): Outcome {
  const events = [antes, pedido, antes].map((e, beat) => ({ ...e, beat }))
  const at = (i: number) => 0.6 + i * 0.6
  const j = new Judge(events, at, () => {})
  escuta(grava([antes.notes, feito, antes.notes].map((notes, i) => ({ at: at(i), notes })), 2.6, drive), (f) => {
    if (f.onset) j.onset(f.at - ONSET_BACK)
    j.hear(f.samples, f.rate, f.at)
    j.expire(f.at, 0.42)
  })
  j.expire(Infinity)
  return j.outcomes[1]!
}
const acorde = (n: string): ChartEvent => ({ beat: 0, dur: 1, notes: chordNotes(n), chord: n })
const nota = (string: number, fret: number): ChartEvent => ({ beat: 0, dur: 1, notes: [{ string, fret, finger: fret ? 1 : 0 }] })
const ACORDES = ['E', 'Em', 'A', 'Am', 'D', 'Dm', 'C', 'A7', 'E7', 'B7', 'F', 'Bm', 'E5', 'A5', 'F7M']
const NOTAS: [number, number][] = [[0, 0], [0, 3], [1, 2], [2, 2], [3, 2], [4, 1], [5, 0], [5, 3], [1, 10]]

describe('batida quase certa', () => {
  it('acorde certo nunca é acusado de falhar uma corda, nem com distorção', () => {
    for (const n of ACORDES) {
      expect(julga(acorde('G'), acorde(n), chordNotes(n)), n).toMatchObject({ v: 'otimo' })
      for (const drive of [3, 8]) expect(julga(acorde('G'), acorde(n), chordNotes(n), drive).motivo, `${n} ${drive}`).not.toBe('parcial')
    }
  }, 60_000)
  it('um dedo uma casa fora: quase sempre percebe, e nunca passa a maioria', () => {
    let total = 0
    let cheio = 0
    for (const n of ACORDES) for (const x of chordNotes(n)) for (const d of [-1, 1]) {
      if (x.fret + d < 0 || chordTones(parseChordName(n)!).includes((noteMidi(x) + d) % 12)) continue
      total++
      const feito = chordNotes(n).map((y) => (y.string === x.string ? { ...y, fret: y.fret + d } : y))
      if (julga(acorde('G'), acorde(n), feito).v === 'otimo') cheio++
    }
    expect(cheio / total).toBeLessThan(0.18)
  }, 60_000)
  it('diz qual corda falhou', () => {
    const sem = (n: string, corda: number) => julga(acorde('G'), acorde(n), chordNotes(n).filter((x) => 6 - x.string !== corda))
    const r = sem('E', 3)
    expect(r).toMatchObject({ v: 'bom', motivo: 'parcial', deslize: { corda: 3, como: 'muda' } })
    expect(explain(r, acorde('E'))).toEqual({ titulo: 'Quase', texto: 'A 3ª corda não soou' })
    // Corda que não entra: aparece como deslize ou, se tomar conta do som, como erro. Em cheio, nunca.
    expect(julga(acorde('G'), acorde('D'), [...chordNotes('D'), { string: 0, fret: 0 }]).v).not.toBe('otimo')
  })
  it('acorde trocado ou uma casa inteira ao lado é erro', () => {
    for (const n of ['E', 'Am', 'D', 'C', 'F']) {
      expect(julga(acorde('G'), acorde(n), chordNotes(n).map((x) => ({ ...x, fret: x.fret + 1 }))).v, n).toBe('erro')
      expect(julga(acorde('A'), acorde(n), chordNotes('G')).v, n).toBe('erro')
    }
  })
  it('nota: casa errada, corda errada e silêncio são erro; encostar na vizinha não passa em branco', () => {
    for (const [s, f] of NOTAS) {
      const antes = nota(s === 2 ? 3 : 2, 4)
      const com = (feito: Tocado) => julga(antes, nota(s, f), feito).v
      expect(com([{ string: s, fret: f }]), `${s}:${f}`).toBe('otimo')
      for (const d of [-2, -1, 1, 2]) if (f + d >= 0) expect(com([{ string: s, fret: f + d }]), `${s}:${f} casa ${f + d}`).toBe('erro')
      for (const d of [-1, 1]) if (s + d >= 0 && s + d < 6) {
        expect(com([{ string: s + d, fret: f }]), `${s}:${f} corda ${s + d}`).toBe('erro')
        expect(com([{ string: s, fret: f }, { string: s + d, fret: 0 }]), `${s}:${f} com a ${s + d} solta`).not.toBe('otimo')
      }
      expect(com([])).toBe('erro')
    }
  }, 60_000)
})

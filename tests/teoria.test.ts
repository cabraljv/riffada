import { describe, expect, it } from 'vitest'
import { rng, round, THEORY } from '../src/data/teoria'
import { accidentals, harmonicField, MAJOR_KEYS, mod12, orbit, pitch, relativeMinor, SCALES, scalePitches, spellScale, type ScaleId } from '../src/music/escalas'

describe('escalas', () => {
  it('toda receita soma 12 e anda as sete letras', () => {
    for (const [id, s] of Object.entries(SCALES)) {
      expect(s.passos.reduce((a, b) => a + b), id).toBe(12)
      expect(s.letras.reduce((a, b) => a + b), id).toBe(7)
      expect(s.passos.length).toBe(s.letras.length)
    }
  })
  it('grafia certa', () => {
    expect(spellScale('F', 'maior')).toEqual(['F', 'G', 'A', 'B♭', 'C', 'D', 'E'])
    expect(spellScale('E', 'maior')).toEqual(['E', 'F♯', 'G♯', 'A', 'B', 'C♯', 'D♯'])
    expect(spellScale('C', 'menor')).toEqual(['C', 'D', 'E♭', 'F', 'G', 'A♭', 'B♭'])
    expect(spellScale('A', 'harmonica')).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G♯'])
    expect(spellScale('A', 'blues')).toEqual(['A', 'C', 'D', 'E♭', 'E', 'G'])
    expect(harmonicField('G')).toEqual(['G', 'Am', 'Bm', 'C', 'D', 'Em', 'F♯°'])
    expect(relativeMinor('C')).toBe('A')
  })
  it('nome e número concordam em todos os tons e escalas', () => {
    for (const k of MAJOR_KEYS) for (const id of Object.keys(SCALES) as ScaleId[]) expect(spellScale(k, id).map(pitch), `${k} ${id}`).toEqual(scalePitches(pitch(k), id))
    for (const k of MAJOR_KEYS) {
      const s = spellScale(k, 'maior')
      expect(new Set(s.map((n) => n[0])).size, k).toBe(7)
      expect(s.filter((n) => n.length > 1).length, k).toBe(Math.abs(accidentals(k)))
    }
  })
  it('modos são rotações da maior', () => {
    const p = SCALES.maior.passos
    const ids: ScaleId[] = ['dorico', 'frigio', 'lidio', 'mixolidio', 'menor', 'locrio']
    ids.forEach((id, i) => expect(SCALES[id].passos, id).toEqual([...p.slice(i + 1), ...p.slice(0, i + 1)]))
  })
  it('órbitas no relógio', () => expect([1, 2, 3, 4, 5, 6, 7].map(orbit)).toEqual([12, 6, 4, 3, 12, 2, 12]))
})

describe('exercícios gerados', () => {
  it('cada pergunta tem resposta possível e única', () => {
    const r = rng(7)
    for (const l of THEORY) for (const [k, make] of Object.entries(l.perguntas)) for (let n = 0; n < 150; n++) {
      const q = make(r)
      const where = `${l.id}#${k}: ${JSON.stringify(q)}`
      expect(q.pergunta.length, where).toBeGreaterThan(5)
      expect(q.explica.length, where).toBeGreaterThan(5)
      expect(JSON.stringify(q), where).not.toMatch(/undefined|NaN|null/)
      if (q.t === 'escolha') {
        expect(new Set(q.opcoes).size, where).toBe(q.opcoes.length)
        expect(q.opcoes.length, where).toBeGreaterThanOrEqual(2)
        expect(q.certa, where).toBeGreaterThanOrEqual(0)
      } else if (q.t === 'teclado' || q.t === 'relogio') {
        expect(q.alvo.length, where).toBeGreaterThan(0)
        expect(new Set(q.alvo).size, where).toBe(q.alvo.length)
        for (const p of q.alvo) expect(p === mod12(p) && Number.isInteger(p), where).toBe(true)
      } else if (q.t === 'numero') expect(Number.isInteger(q.certa) && q.certa >= 0, where).toBe(true)
      else if (q.t === 'montar') {
        expect([...q.pecas].sort(), where).toEqual([...q.certa].sort())
      } else {
        const s = q.cheio.reduce((a, b) => a + b, 0)
        expect(s < q.alvo && ((q.alvo - s) * 4) % 1 === 0, where).toBe(true)
      }
    }
  })
  it('a rodada tem o tamanho pedido e não repete pergunta', () => {
    for (const l of THEORY) {
      const q = round([l], 8, rng(3))
      expect(q.length, l.id).toBeGreaterThanOrEqual(5)
      expect(new Set(q.map((x) => JSON.stringify(x))).size, l.id).toBe(q.length)
    }
    expect(new Set(THEORY.map((l) => l.id)).size).toBe(THEORY.length)
  })
  it('em "que tom é este", só a resposta certa serve', () => {
    const make = THEORY.find((l) => l.id === 't-campo')!.perguntas['qual-tom']
    const r = rng(11)
    for (let n = 0; n < 200; n++) {
      const q = make(r)
      if (q.t !== 'escolha') throw new Error('tipo')
      const chords = /usa (.*)\. Em/.exec(q.pergunta)![1].split(', ')
      expect(q.opcoes.filter((k) => chords.every((c) => harmonicField(k).includes(c)))).toEqual([q.opcoes[q.certa]])
    }
  })
})

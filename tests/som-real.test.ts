import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { oQueSoou } from '../src/audio/afinador'
import { NoteEar, OnsetDetector } from '../src/audio/detect'
import { Judge, ONSET_BACK } from '../src/audio/judge'
import { PEDAIS } from '../src/audio/pedais'
import { noteMidi, type ChartEvent } from '../src/music/chart'
import { midiToFreq, noteName } from '../src/music/theory'
import { escuta, RATE } from './guitarrista'

/*
 * Guitarra elétrica de verdade, gravada direto no cabo: ver tests/reais/LEIA.md. Os limites são o que o app consegue
 * hoje, com pouca folga. Se um cair, o ouvido piorou para quem toca, mesmo que a corda sintética continue passando.
 */
type Batida = { at: number; notes: { string: number; fret: number }[] }
function abre(nome: string) {
  const b = readFileSync(new URL(`reais/${nome}.wav`, import.meta.url))
  const som = Float32Array.from({ length: (b.length - 44) / 2 }, (_, i) => b.readInt16LE(44 + i * 2) / 32768)
  const batidas = JSON.parse(readFileSync(new URL(`reais/${nome}.json`, import.meta.url), 'utf8')) as Batida[]
  return { som, batidas }
}
const [notas, acordes, escala, dedilhado] = ['notas', 'acordes', 'escala', 'dedilhado'].map(abre)

/** O app pede `pede(batida)` e ouve o que o músico tocou. */
function julga({ som, batidas }: ReturnType<typeof abre>, pede: (b: Batida, i: number) => Partial<ChartEvent> = () => ({})) {
  const eventos = batidas.map((b, i): ChartEvent => ({ beat: i, dur: 1, notes: b.notes.map((n) => ({ ...n, finger: 0 })), ...pede(b, i) }))
  const j = new Judge(eventos, (i) => batidas[i].at, () => {})
  escuta(som, (f) => {
    if (f.onset) j.onset(f.at - ONSET_BACK)
    j.hear(f.samples, f.rate, f.at)
    j.expire(f.at, 0.42)
  })
  j.expire(Infinity)
  const { otimo, bom, parcial, erro } = j.tally
  const n = eventos.length
  return { certas: (otimo + bom) / n, parciais: parcial / n, erradas: erro / n }
}
const move = (casas: number, qual = -1) => (b: Batida) => ({ notes: b.notes.map((n, k) => ({ ...n, fret: n.fret + (qual < 0 || k === qual ? casas : 0), finger: 0 })) })
/** Fundamental da tríade maior, em qualquer inversão. */
const raiz = (b: Batida) => {
  const tons = new Set(b.notes.map((n) => noteMidi(n) % 12))
  return [...tons].find((r) => tons.has((r + 4) % 12) && tons.has((r + 7) % 12))!
}
const cifra = (sobe: number) => (b: Batida) => ({ chord: noteName(60 + ((raiz(b) + sobe) % 12)) })

describe('guitarra real: uma nota por vez', () => {
  it('reconhece todas, em toda corda e do começo ao fim do braço', () => {
    expect(julga(notas)).toEqual({ certas: 1, parciais: 0, erradas: 0 })
  })
  it.each([-2, -1, 1, 2, 5, 7])('não aceita a nota %i casas ao lado', (casas) => {
    expect(julga(notas, move(casas)).certas).toBe(0)
  })
  it('mede a oitava certa, inclusive nas casas mais agudas', () => {
    for (const b of notas.batidas) {
      const fim = Math.round((b.at + 0.35) * RATE)
      const alvo = noteMidi(b.notes[0])
      expect(oQueSoou({ samples: notas.som.subarray(fim - 8192, fim), rate: RATE }, 0), `corda ${6 - b.notes[0].string}, casa ${b.notes[0].fret}`).toEqual({ midi: alvo, exata: true })
    }
  })
  it('as lições que ouvem uma nota aceitam a certa e recusam a vizinha', () => {
    for (const b of notas.batidas) for (const casas of [0, 1]) {
      const ouvido = new NoteEar()
      const de = Math.round((b.at - 0.35) * RATE)
      let ouviu: boolean | null = null
      escuta(notas.som.subarray(Math.max(0, de), de + RATE * 0.85), (f) => {
        ouviu ??= ouvido.feed(f, noteMidi(b.notes[0]) + casas)?.ok ?? null
      })
      expect(ouviu, `corda ${6 - b.notes[0].string}, casa ${b.notes[0].fret}`).toBe(casas === 0)
    }
  })
  it('zumbido da tomada não atrapalha', () => {
    const suja = notas.som.map((v, i) => v + 0.003 * Math.sin((2 * Math.PI * 60 * i) / RATE) + 0.001 * Math.sin((2 * Math.PI * 180 * i) / RATE))
    expect(julga({ ...notas, som: suja }).certas).toBe(1)
  })
})

describe('guitarra real: acordes', () => {
  it('reconhece todos, pelo nome e pelas notas', () => {
    expect(julga(acordes).certas).toBe(1)
    expect(julga(acordes, cifra(0)).certas).toBe(1)
  })
  it('não diz que uma corda falhou quando o acorde está certo, mesmo batido devagar', () => {
    expect(julga(acordes).parciais).toBe(0)
    expect(julga(acordes, cifra(0)).parciais).toBe(0)
  })
  it('acorde trocado nunca passa', () => {
    for (const sobe of [1, 2, 5, 7]) expect(julga(acordes, cifra(sobe)).certas, `${sobe} semitons acima`).toBe(0)
  })
  it('um dedo uma casa fora quase nunca passa como certo', () => {
    const passou = [0, 1, 2].flatMap((q) => [-1, 1].map((d) => julga(acordes, move(d, q)))).map((r) => 1 - r.erradas - r.parciais)
    expect(passou.reduce((a, b) => a + b, 0) / passou.length).toBeLessThan(0.1)
  })
})

describe('guitarra real: tocando', () => {
  it('escala: acompanha nota por nota', () => expect(julga(escala).certas).toBe(1))
  it('dedilhado com as cordas soando juntas', () => {
    expect(julga(dedilhado).certas).toBeGreaterThanOrEqual(0.7)
    expect(julga(dedilhado, move(1)).certas).toBeLessThan(0.1)
  })
  it('cada nota é uma palhetada só, e a corda morrendo não vira outra', () => {
    const ouvido = new OnsetDetector()
    const ouviu: number[] = []
    for (let i = 1024; i < notas.som.length; i += 1024) if (ouvido.feed(notas.som.subarray(i - 1024, i), i / RATE)) ouviu.push(i / RATE)
    // Fora desta janela está a emenda entre um recorte e outro, que não existe numa guitarra.
    const vezes = notas.batidas.map((b) => ouviu.filter((t) => t > b.at - 0.1 && t < b.at + 0.45).length)
    expect(Math.min(...vezes)).toBe(1)
    // Uma delas, na casa 19 da 5ª corda, ainda conta em dobro.
    expect(vezes.filter((n) => n > 1).length).toBeLessThanOrEqual(1)
  })
})

describe('guitarra real: pedais', () => {
  it('oitavador segue a nota nas seis cordas', () => {
    let Oitava!: new () => { process(i: Float32Array[][], o: Float32Array[][], p: { quanto: number[] }): boolean }
    new Function('registerProcessor', 'AudioWorkletProcessor', 'sampleRate', PEDAIS)((n: string, c: typeof Oitava) => n === 'oitava' && (Oitava = c), class { port = {} }, RATE)
    const segue = notas.batidas.filter((b) => {
      const pedal = new Oitava()
      const de = Math.round((b.at - 0.1) * RATE)
      const entra = notas.som.subarray(de, de + 128 * 210)
      const sai = new Float32Array(entra.length)
      for (let i = 0; i < entra.length; i += 128) pedal.process([[entra.subarray(i, i + 128)]], [[sai.subarray(i, i + 128)]], { quanto: [1] })
      const forca = (hz: number) => {
        const [a, c] = [Math.cos, Math.sin].map((onda) => sai.subarray(12_000).reduce((t, v, i) => t + (v - entra[i + 12_000] * 0.8) * onda((2 * Math.PI * hz * i) / RATE), 0))
        return Math.hypot(a, c)
      }
      const hz = midiToFreq(noteMidi(b.notes[0]))
      return forca(hz / 2) > forca(hz) * 2
    })
    expect(segue.length / notas.batidas.length).toBeGreaterThanOrEqual(0.95)
  })
})

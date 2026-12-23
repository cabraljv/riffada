import { voicingFor } from './chords'
import { TUNING } from './theory'

export type Note = { string: number; fret: number; finger: number }
export type Stroke = 'd' | 'u'
export type Technique = 'pm' | 'h' | 'p' | 'b' | 'v' | 's' | 't'
export type ChartEvent = {
  beat: number
  dur: number
  notes: Note[]
  chord?: string
  stroke?: Stroke
  tech?: Technique
}
export type Drums = 'rock' | 'metal' | 'punk' | 'lento' | 'seis' | 'valsa' | 'nenhuma'
export type Tone = 'limpo' | 'crunch' | 'metal'
export type Chart = {
  events: ChartEvent[]
  beats: number
  meter: number
  bpm: number
  drums: Drums
  tone: Tone
  kind: 'acordes' | 'riff'
}

export type StrumId = 'inteira' | 'baixo4' | 'baixo8' | 'classica' | 'vaivem' | 'respiro' | 'galope' | 'seis' | 'valsa'
type Hit = [number, Stroke, Technique?]
export const STRUMS: Record<StrumId, { nome: string; meter: number; hits: Hit[] }> = {
  inteira: { nome: 'Uma por compasso', meter: 4, hits: [[0, 'd']] },
  baixo4: { nome: 'Quatro para baixo', meter: 4, hits: [[0, 'd'], [1, 'd'], [2, 'd'], [3, 'd']] },
  baixo8: { nome: 'Punk, oito para baixo', meter: 4, hits: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].map((b) => [b, 'd'] as Hit) },
  classica: { nome: 'Batida clássica do rock', meter: 4, hits: [[0, 'd'], [1, 'd'], [1.5, 'u'], [2.5, 'u'], [3, 'd'], [3.5, 'u']] },
  vaivem: { nome: 'Baixo e cima sem parar', meter: 4, hits: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].map((b) => [b, b % 1 ? 'u' : 'd'] as Hit) },
  respiro: { nome: 'Batida com respiro', meter: 4, hits: [[0, 'd'], [1, 'd'], [1.5, 'u'], [2.5, 'u'], [3, 'd']] },
  galope: { nome: 'Galope', meter: 4, hits: [0, 1, 2, 3].flatMap((b) => [[b, 'd', 'pm'], [b + 0.5, 'd', 'pm'], [b + 0.75, 'u', 'pm']] as Hit[]) },
  seis: { nome: 'Balada em seis', meter: 6, hits: [[0, 'd'], [2, 'd'], [3, 'd'], [4, 'u'], [5, 'd']] },
  valsa: { nome: 'Três para baixo', meter: 3, hits: [[0, 'd'], [1, 'd'], [2, 'd']] },
}

export function chordNotes(name: string): Note[] {
  const x = voicingFor(name)
  if (!x) return []
  return x.frets.flatMap((fret, i) => (fret < 0 ? [] : [{ string: i, fret, finger: x.fingers[i] }]))
}

type Opts = { bpm: number; drums?: Drums; tone?: Tone; repeat?: number }

/** "Em | C G | D" → cada barra é um compasso; dois acordes dividem o compasso. */
export function chordChart(bars: string, strum: StrumId, o: Opts): Chart {
  const { meter, hits } = STRUMS[strum]
  const list = bars.split('|').map((b) => b.trim().split(/\s+/).filter(Boolean)).filter((b) => b.length)
  const all = Array.from({ length: o.repeat ?? 1 }, () => list).flat()
  const events: ChartEvent[] = []
  all.forEach((bar, n) => {
    const chordAt = (b: number) => bar[Math.min(bar.length - 1, Math.floor((b / meter) * bar.length))]
    const hs: Hit[] = bar.length > 1 && hits.length === 1 ? bar.map((_x, i) => [(i * meter) / bar.length, 'd'] as Hit) : hits
    hs.forEach(([b, stroke, tech], i) => {
      const next = i + 1 < hs.length ? hs[i + 1][0] : meter
      const chord = chordAt(b)
      events.push({ beat: n * meter + b, dur: next - b, notes: chordNotes(chord), chord, stroke, ...(tech ? { tech } : {}) })
    })
  })
  return {
    events, beats: all.length * meter, meter, bpm: o.bpm, kind: 'acordes',
    drums: o.drums ?? (meter === 6 ? 'seis' : meter === 3 ? 'valsa' : 'rock'), tone: o.tone ?? 'crunch',
  }
}

/**
 * Riff em texto curto. Cada item é `corda:casa` e pode ter `:dedo`, `+` para notas juntas,
 * uma técnica no fim (`.` abafado, `h`, `p`, `b` bend, `v` vibrato, `s` slide, `t` tapping)
 * e a duração em tempos depois de `*` (padrão 0.5). `r` é pausa. `pos` é a casa do indicador.
 */
export function riff(text: string, o: Opts & { pos?: number; meter?: number }): Chart {
  const events: ChartEvent[] = []
  let beat = 0
  const TECH: Record<string, Technique> = { '.': 'pm', h: 'h', p: 'p', b: 'b', v: 'v', s: 's', t: 't' }
  const tokens = text.split(/\s+/).filter((t) => t && t !== '|')
  for (const token of Array.from({ length: o.repeat ?? 1 }, () => tokens).flat()) {
    const [body, d] = token.split('*')
    const dur = d ? Number(d) : 0.5
    if (body !== 'r') {
      const last = body[body.length - 1]
      const tech = TECH[last]
      const notes = (tech ? body.slice(0, -1) : body).split('+').map((n) => {
        const [s, f, g] = n.split(':').map(Number)
        return { string: 6 - s, fret: f, finger: g ?? (f === 0 ? 0 : Math.min(4, Math.max(1, f - (o.pos ?? 1) + 1))) }
      })
      events.push({ beat, dur, notes, ...(tech ? { tech } : {}) })
    }
    beat += dur
  }
  const meter = o.meter ?? 4
  const beats = Math.ceil(Math.round((beat / meter) * 1000) / 1000) * meter
  return { events, beats, meter, bpm: o.bpm, drums: o.drums ?? 'rock', tone: o.tone ?? 'metal', kind: 'riff' }
}

export const noteMidi = (n: Pick<Note, 'string' | 'fret'>) => TUNING[n.string] + n.fret
export const uniqueChordNames = (events: ChartEvent[]) => [...new Set(events.flatMap((e) => (e.chord ? [e.chord] : [])))]
export const uniqueChords = (c: Chart) => uniqueChordNames(c.events)

/** Recorta compassos [de, até) para treinar só um trecho. */
export function sliceChart(c: Chart, from: number, to: number): Chart {
  const a = from * c.meter
  const b = Math.min(c.beats, to * c.meter)
  return {
    ...c,
    beats: b - a,
    events: c.events.filter((e) => e.beat >= a - 1e-6 && e.beat < b - 1e-6).map((e) => ({ ...e, beat: e.beat - a, dur: Math.min(e.dur, b - e.beat) })),
  }
}

/** O mesmo chart com outros acordes no lugar (tom ou versão diferente). */
export const comAcordes = (chart: Chart, map: Record<string, string>): Chart => ({
  ...chart,
  events: chart.events.map((e) => (e.chord ? { ...e, chord: map[e.chord] ?? e.chord, notes: chordNotes(map[e.chord] ?? e.chord) } : e)),
})

/** O motor do blues: em cada par de cordas, a grave solta e a outra indo e voltando entre as casas 2 e 4. Um compasso por par. */
export const motorBlues = (pares: [number, number][]) =>
  pares.map(([a, b]) => {
    const [x, y] = [`${a}:0+${b}:2:1`, `${a}:0+${b}:4:3`]
    return `${x} ${x} ${y} ${y} ${x} ${x} ${y} ${y}`
  }).join(' ')

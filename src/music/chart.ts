import { voicingFor } from './chords'
import { semitones, leftover, type Tuning } from './tuning'
import { TUNING } from './theory'
import type { Tone } from '../types/sound'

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
export type Drums = 'rock' | 'metal' | 'punk' | 'slow' | 'six' | 'waltz' | 'none'
export type Chart = {
  events: ChartEvent[]
  beats: number
  meter: number
  bpm: number
  drums: Drums
  tone: Tone
  /** Semitons que cada corda soa além da afinação padrão: outra afinação, capotraste. Sem isto, nenhum. */
  offsets?: number[]
  /** Com gravação: o segundo dela em que cai cada tempo, do primeiro ao fim. São `beats + 1`. */
  beatTimes?: number[]
  kind: 'chords' | 'riff'
}

export type StrumId = 'whole' | 'down4' | 'down8' | 'classic' | 'upDown' | 'breath' | 'gallop' | 'six' | 'waltz'
type Hit = [number, Stroke, Technique?]
export const STRUMS: Record<StrumId, { name: string; meter: number; hits: Hit[] }> = {
  whole: { name: 'Uma por compasso', meter: 4, hits: [[0, 'd']] },
  down4: { name: 'Quatro para baixo', meter: 4, hits: [[0, 'd'], [1, 'd'], [2, 'd'], [3, 'd']] },
  down8: { name: 'Punk, oito para baixo', meter: 4, hits: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].map((b) => [b, 'd'] as Hit) },
  classic: { name: 'Batida clássica do rock', meter: 4, hits: [[0, 'd'], [1, 'd'], [1.5, 'u'], [2.5, 'u'], [3, 'd'], [3.5, 'u']] },
  upDown: { name: 'Baixo e cima sem parar', meter: 4, hits: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].map((b) => [b, b % 1 ? 'u' : 'd'] as Hit) },
  breath: { name: 'Batida com respiro', meter: 4, hits: [[0, 'd'], [1, 'd'], [1.5, 'u'], [2.5, 'u'], [3, 'd']] },
  gallop: { name: 'Galope', meter: 4, hits: [0, 1, 2, 3].flatMap((b) => [[b, 'd', 'pm'], [b + 0.5, 'd', 'pm'], [b + 0.75, 'u', 'pm']] as Hit[]) },
  six: { name: 'Balada em seis', meter: 6, hits: [[0, 'd'], [2, 'd'], [3, 'd'], [4, 'u'], [5, 'd']] },
  waltz: { name: 'Três para baixo', meter: 3, hits: [[0, 'd'], [1, 'd'], [2, 'd']] },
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
    // Acorde novo entra na hora dele. Sem palhetada ali, ele só apareceria na próxima da batida, atrasado.
    const lateChanges = bar.map((_x, i) => (i * meter) / bar.length).filter((b, i) => i > 0 && (hits.length === 1 || bar[i] !== bar[i - 1]) && !hits.some(([h]) => Math.abs(h - b) < 1e-6))
    const hs: Hit[] = lateChanges.length ? [...hits, ...lateChanges.map((b) => [b, 'd'] as Hit)].sort((x, y) => x[0] - y[0]) : hits
    hs.forEach(([b, stroke, tech], i) => {
      const next = i + 1 < hs.length ? hs[i + 1][0] : meter
      const chord = chordAt(b)
      events.push({ beat: n * meter + b, dur: next - b, notes: chordNotes(chord), chord, stroke, ...(tech ? { tech } : {}) })
    })
  })
  return {
    events, beats: all.length * meter, meter, bpm: o.bpm, kind: 'chords',
    drums: o.drums ?? (meter === 6 ? 'six' : meter === 3 ? 'waltz' : 'rock'), tone: o.tone ?? 'crunch',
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

/**
 * Como avaliar uma guitarra que soa diferente da padrão: o que é igual em todas as cordas sai pela taxa de leitura
 * (gravação lida mais devagar soa mais grave), e o que sobra numa corda entra na casa dela.
 */
export function earFor(chart: Pick<Chart, 'events' | 'offsets'>): { events: ChartEvent[]; rate: number } {
  if (!chart.offsets) return { events: chart.events, rate: 1 }
  const strings = chart.offsets.map((d, i) => TUNING[i] + d)
  const outside = leftover(strings)
  return {
    rate: rateFor(semitones(strings)),
    events: outside.some(Boolean) ? chart.events.map((e) => ({ ...e, notes: e.notes.map((n) => ({ ...n, fret: n.fret + outside[n.string] })) })) : chart.events,
  }
}
/** Lendo o som nesta taxa, uma guitarra `s` semitons fora soa como se estivesse na afinação padrão. */
export const rateFor = (s: number) => 2 ** (-s / 12)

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
    ...(c.beatTimes ? { beatTimes: c.beatTimes.slice(a, b + 1) } : {}),
    events: c.events.filter((e) => e.beat >= a - 1e-6 && e.beat < b - 1e-6).map((e) => ({ ...e, beat: e.beat - a, dur: Math.min(e.dur, b - e.beat) })),
  }
}

/** O mesmo chart com outros acordes no lugar (tom ou versão diferente). */
export const withChords = (chart: Chart, map: Record<string, string>): Chart => ({
  ...chart,
  events: chart.events.map((e) => (e.chord ? { ...e, chord: map[e.chord] ?? e.chord, notes: chordNotes(map[e.chord] ?? e.chord) } : e)),
})

/**
 * O mesmo chart numa guitarra em outra afinação ou com capotraste. Os desenhos de acorde são da afinação padrão:
 * a corda que saiu dela sozinha (a 6ª, em Drop D) fica fora do acorde.
 */
export function withTuning(chart: Chart, tuning: Tuning, capo = 0): Chart {
  const offsets = tuning.map((m, i) => m - TUNING[i] + capo)
  if (offsets.every((x) => !x)) return chart
  return { ...chart, offsets, events: chart.events.map((e) => (e.chord ? { ...e, notes: withoutStrings(e.notes, tuning) } : e)) }
}
export const withoutStrings = (notes: Note[], tuning: Tuning) => {
  const outside = leftover(tuning)
  return outside.some(Boolean) ? notes.filter((n) => !outside[n.string]) : notes
}

/** O motor do blues: em cada par de cordas, a grave solta e a outra indo e voltando entre as casas 2 e 4. Um compasso por par. */
export const bluesShuffle = (pairs: [number, number][]) =>
  pairs.map(([a, b]) => {
    const [x, y] = [`${a}:0+${b}:2:1`, `${a}:0+${b}:4:3`]
    return `${x} ${x} ${y} ${y} ${x} ${x} ${y} ${y}`
  }).join(' ')

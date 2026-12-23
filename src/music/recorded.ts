import type { RecordingLink } from '../types/recording'
import { noteMidi, type Chart, type ChartEvent } from './chart'

/** One chord of the sheet, or one beat of the melody, to be found whole in the recording. */
export type Section = { chord: string; beats: number; start?: 'bar' | 'section'; /** Melody: how much of each of the 12 notes sounds, in place of the chord. */ profile?: number[] }

/** Just one lap of what repeats. */
function period(t: Section[]): Section[] {
  for (let p = 1; p <= t.length / 2; p++) if (t.length % p === 0 && t.every((x, i) => x.chord === t[i % p].chord && x.beats === t[i % p].beats && !!x.start === !!t[i % p].start)) return t.slice(0, p)
  return t
}

/**
 * The sections of a built-in song. `RecordingLink.sections` relies on this order: changing it here means linking the
 * recordings again.
 */
export function sectionsOf(c: Chart): Section[] {
  if (c.kind === 'riff') {
    const profiles = Array.from({ length: c.beats }, () => Array<number>(12).fill(0))
    for (const e of c.events) for (const n of e.notes) {
      for (let b = Math.floor(e.beat); b < Math.min(c.beats, e.beat + e.dur); b++) profiles[b][noteMidi(n) % 12] += Math.min(b + 1, e.beat + e.dur) - Math.max(b, e.beat)
    }
    return profiles.map((profile, b): Section => ({ chord: profile.map((v) => v.toFixed(2)).join(), beats: 1, profile, ...(b % c.meter ? {} : { start: 'bar' as const }) }))
  }
  const sections: Section[] = []
  for (let k = 0; k * c.meter < c.beats; k++) {
    // Two chords split the bar in half, even if the stroke of the pattern falls a little later.
    const names = c.events.filter((e) => Math.floor(e.beat / c.meter) === k && e.chord).map((e) => e.chord!).filter((n, i, l) => n !== l[i - 1])
    names.forEach((chord, i) => sections.push({ chord, beats: c.meter / names.length, ...(i ? {} : { start: 'bar' as const }) }))
  }
  return period(sections)
}

/** Second of a half beat: the even ones are beats, the odd ones sit in the middle of two. */
const secondOf = (beats: number[], half: number) => (half % 2 ? (beats[(half - 1) / 2] + beats[(half + 1) / 2]) / 2 : beats[half / 2])

/** A piece of the highway: where in the bar it starts, how many beats it lasts and what is played in it. */
type Piece = { phase: number; beats: number; events: ChartEvent[] }

/**
 * The song at the length of the recording: each section of the sheet where it sounds, and empty bars where the sheet
 * does not reach. `beatTimes` tells the second of the recording where each beat falls.
 */
function assemble(base: Chart, l: RecordingLink, piece: (section: number) => Piece): Chart {
  const { meter } = base
  const pieces = l.sections.map(([section, a, b]) => ({ a, b, ...piece(section) }))
  // A jump that lands mid bar would leave the bar lines crooked: the bar that was cut becomes empty.
  const kept = pieces.filter((c, i) => {
    for (let k = i, end = c.phase + c.beats; k < pieces.length; k++) {
      if (end % meter === 0) return true
      const n = pieces[k + 1]
      if (!n || n.a > pieces[k].b) return true
      if (n.phase !== end % meter) return false
      end += n.beats
    }
    return true
  })
  /** Beats of the highway in each half beat heard: a 6/8 may have been counted in two. */
  const perHalf = kept.reduce((s, c) => s + c.beats, 0) / kept.reduce((s, c) => s + c.b - c.a, 0)
  const last = (l.beats.length - 1) * 2
  const average = kept.reduce((s, c) => s + secondOf(l.beats, c.b) - secondOf(l.beats, c.a), 0) / kept.reduce((s, c) => s + c.beats, 0)
  /** Second of any point of the recording, in half beats. Outside of what was heard, it follows the average tempo. */
  const secAt = (h: number) => {
    if (h <= 0) return l.beats[0] + h * perHalf * average
    if (h >= last) return l.beats[l.beats.length - 1] + (h - last) * perHalf * average
    const i = Math.floor(h)
    const [x, y] = [secondOf(l.beats, i), secondOf(l.beats, i + 1)]
    return x + (h - i) * (y - x)
  }
  /** Empty beats between two sections: enough for the next one to come in at the right point of the bar. */
  const emptyBeats = (c: (typeof kept)[number], n: (typeof kept)[number]) => {
    const rest = (((n.phase - c.phase - c.beats) % meter) + meter) % meter
    return rest + Math.max(rest ? 0 : 1, Math.round(((n.a - c.b) * perHalf - rest) / meter)) * meter
  }
  // A gap of a single beat, stretched to a whole bar, would make the highway race. The bar before it joins the gap.
  for (let i = 1; i < kept.length; i++) {
    const gap = (kept[i].a - kept[i - 1].b) * perHalf
    if (!gap || emptyBeats(kept[i - 1], kept[i]) <= gap * 1.5) continue
    let k = i - 1
    while (k > 0 && kept[k].phase && kept[k - 1].b === kept[k].a) k--
    if (!k) continue
    kept.splice(k, i - k)
    i = k - 1 || 0
  }
  const beatTimes: number[] = []
  const events: ChartEvent[] = []
  const beatNow = () => beatTimes.length - 1
  /** Moves `n` beats ahead, passing through the beats between two points. */
  const advance = (n: number, a: number, b: number) => { for (let k = 1; k <= n; k++) beatTimes.push(secAt(a + ((b - a) * k) / n)) }

  // The intro in whole bars, at its own speed. What is left before them plays during the count-in.
  const first = kept[0]
  let intro = first.phase
  while (secAt(first.a - (intro + meter) / perHalf) >= 0) intro += meter
  beatTimes.push(secAt(first.a - intro / perHalf))
  advance(intro, first.a - intro / perHalf, first.a)
  let position = first.a
  kept.forEach((c, i) => {
    if (c.a > position) advance(emptyBeats(kept[i - 1], c), position, c.a)
    const t = beatNow()
    events.push(...c.events.map((e) => ({ ...e, beat: t + e.beat })))
    advance(c.beats, c.a, c.b)
    position = c.b
  })
  // Up to the end of the file, closing the bar.
  while (beatNow() % meter || l.seconds - beatTimes[beatNow()] > 0.3) {
    advance(1, position, position + 1 / perHalf)
    position += 1 / perHalf
  }
  return { ...base, events, beats: beatNow(), bpm: Math.round(60 / average), beatTimes }
}

/**
 * A built-in song: repeats the strokes of the progression on every lap the recording takes. The link was made with the
 * chords of `original`; `chart` can be another version of it, with the same rhythm.
 */
export function onRecording(chart: Chart, l: RecordingLink, original = chart): Chart {
  const written = sectionsOf(original).map((t) => t.beats)
  // In the recording the chords may last half of what the sheet says. Playing the whole pattern on each one would mean
  // playing at twice the speed of the song: half a pattern per chord is right, at its own tempo.
  const [sec, beats] = l.sections.reduce(([s, t], [k, a, b]) => [s + secondOf(l.beats, b) - secondOf(l.beats, a), t + written[k]], [0, 0])
  const halved = chart.kind === 'chords' && (60 * beats) / sec > original.bpm * 1.6 && written.every((d) => d % 2 === 0)
  const lengths = written.map((d) => (halved ? d / 2 : d))
  const start: number[] = []
  lengths.reduce((s, d) => (start.push(s), s + d), 0)
  return assemble(chart, l, (section) => {
    const beats = lengths[section]
    const a = halved ? start[section] * 2 : start[section]
    return { phase: start[section] % chart.meter, beats, events: chart.events.filter((e) => e.beat >= a - 1e-6 && e.beat < a + beats - 1e-6).map((e) => ({ ...e, beat: e.beat - a })) }
  })
}

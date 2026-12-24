import { chordTones, INTERVALS, parseChordName } from '../../src/music/theory'
import type { Section } from '../../src/music/recorded'
import { tempos, onsets, trackBeats, noteGrid, RATE, type NoteGrid } from './signal'

export type Sheet = {
  sections: Section[]
  /** `exact`: the lengths are real (built-in songs). `approximate`: only the order is right (imported sheet). */
  length: 'exact' | 'approximate'
  /** After the last chord it goes back to the first as many times as needed. */
  repeats: boolean
  bpm?: number
}
export type Matched = { section: number; chord: string; from: number; to: number; /** Half beats of the recording it took. */ halves: number; /** 0 to 1. */ confidence: number }
export type Match = {
  bpm: number
  /** Semitones the recording sounds above the sheet. */
  shift: number
  detune: number
  beats: number[]
  matched: Matched[]
  /** Total evidence in favor of the sheet, to compare hypotheses. */
  points: number
}

/** Weight of the harmony: points per second with the right chord. */
const STRENGTH = 14
/** How much better another chord can explain the sound before the sheet loses its place. */
const SLACK = 0.12
/** How much the note of the melody has to stand out. */
const MELODY = 0.2
const EXIT = 5
const ENTER = { section: 4, bar: 5, middle: 12 }
const JUMP = { section: 7, bar: 12, middle: 22 }

type Model = { name: string; v: Float64Array }
const norm = (v: Float64Array) => { const m = v.reduce((a, b) => a + b, 0) / 12; const w = v.map((x) => x - m); const n = Math.hypot(...w) || 1; return w.map((x) => x / n) }
/** How the chord shows up in the sound: its notes and a bit of the harmonics of each one. */
function buildModel(tones: number[], bass: number | null): Float64Array {
  const v = new Float64Array(12)
  tones.forEach((t, i) => { const p = i === 0 ? 1.15 : 1; v[t] += p; v[(t + 7) % 12] += 0.2 * p; v[(t + 4) % 12] += 0.08 * p })
  if (bass !== null) v[bass] += 0.5
  return norm(v)
}
const TRIADS: Model[] = Array.from({ length: 12 }, (_, r) => (['maj', 'm'] as const).map((q) => ({ name: `${r}${q}`, v: buildModel(INTERVALS[q].map((i) => (i + r) % 12), null) }))).flat()

/** Average of the notes in each half beat, centered and normalized. */
function perHalf(n: NoteGrid, grid: number[]): Float64Array[] {
  return grid.slice(0, -1).map((a, k) => {
    const b = grid[k + 1]
    const v = new Float64Array(12)
    const i0 = Math.max(0, Math.round(a / n.step)), i1 = Math.min(n.frames - 1, Math.max(i0, Math.round(b / n.step)))
    for (let i = i0; i <= i1; i++) for (let p = 0; p < 12; p++) v[p] += n.c[i * 12 + p]
    return v.some((x) => x > 0) ? norm(v) : v
  })
}
const similarity = (a: Float64Array, b: Float64Array, rotation = 0) => { let s = 0; for (let p = 0; p < 12; p++) s += a[(p + rotation) % 12] * b[p]; return s }

type Span = { d: number; cost: number }
function lengths(beats: number, type: Sheet['length']): Span[] {
  const nominal = Math.max(1, Math.round(beats * 2))
  if (type === 'exact') return [{ d: nominal, cost: 0 }, ...[-1, 1].map((x) => ({ d: nominal + x, cost: 7 })), ...[-2, 2].map((x) => ({ d: nominal + x, cost: 9 }))].filter((x) => x.d > 0)
  // In half beats. Round lengths come out cheaper.
  const ternary = nominal % 3 === 0
  return (ternary ? [[1, 5], [2, 3], [3, 1.2], [6, 0.3], [9, 3], [12, 0], [18, 1.6], [24, 0.3], [36, 1.5]] : [[1, 5], [2, 1.2], [3, 4], [4, 0.3], [6, 2], [8, 0], [12, 1.6], [16, 0.3], [24, 2], [32, 1.5]]).map(([d, c]) => ({ d, cost: c + 1.3 * Math.abs(Math.log2(d / nominal)) }))
}

type Path = { points: number; steps: { i: number; from: number; to: number }[] }
/**
 * Viterbi over half beats. Each chord takes a whole block; between blocks the song follows the sheet, jumps to another
 * point of it or stays outside (intro, solo, ending). Staying outside is worth zero, so the sheet only comes in where
 * it explains the sound. Outside the sheet it remembers where it stopped: after the solo, going on from there is the
 * likely thing.
 */
function viterbi(c: Sheet, cumulative: Float64Array[], which: number[], rhythm: Float64Array, M: number, nominal: number): Path {
  const N = c.sections.length
  const level = c.sections.map((t, i) => (i === 0 ? 'section' : (t.start ?? 'middle')))
  const durs = c.sections.map((t) => lengths(t.beats * nominal, c.length))
  const opens = new Float64Array((M + 1) * N)
  /** Where the chord came from: `j` is chord j, `N + j` is "outside, having stopped at chord j - 1". */
  const cameFrom = new Int32Array((M + 1) * N)
  const closes = new Float64Array((M + 1) * N).fill(-Infinity)
  const begins = new Int32Array((M + 1) * N)
  const outside = new Float64Array(N + 1).fill(-Infinity)
  outside[0] = 0
  /** Since when it has been outside, having stopped at `j - 1`. */
  const outSince = new Int32Array((M + 1) * (N + 1))
  for (let t = 0; t <= M; t++) {
    let jump = -Infinity
    let jumpFrom = 0
    if (t) for (let i = 0; i < N; i++) {
      let best = -Infinity
      const ac = cumulative[which[i]]
      for (const { d, cost } of durs[i]) {
        if (d > t) continue
        const v = opens[(t - d) * N + i] + ac[t] - ac[t - d] - cost
        if (v > best) { best = v; begins[t * N + i] = t - d }
      }
      closes[t * N + i] = best
      if (best > jump) { jump = best; jumpFrom = i }
    }
    let outMax = -Infinity
    let outFrom = 0
    for (let j = 0; j <= N; j++) {
      const k = t * (N + 1) + j
      outSince[k] = t ? outSince[k - N - 1] : 0
      if (j && t && closes[t * N + j - 1] - EXIT > outside[j]) { outside[j] = closes[t * N + j - 1] - EXIT; outSince[k] = t }
      if (outside[j] > outMax) { outMax = outside[j]; outFrom = j }
    }
    for (let i = 0; i < N; i++) {
      let v = -Infinity
      let from = N
      const attempt = (x: number, d: number) => { if (x > v) { v = x; from = d } }
      // Comes back from where it stopped, or from another point. In a progression that repeats, it makes no difference.
      attempt(outside[i] - ENTER[c.repeats ? level[i] : 'section'], N + i)
      attempt(outMax - ENTER[level[i]] - (c.repeats ? 0 : JUMP[level[i]]), N + outFrom)
      const prev = i ? i - 1 : c.repeats ? N - 1 : -1
      if (t) {
        if (prev >= 0) attempt(closes[t * N + prev], prev)
        attempt(jump - JUMP[level[i]], jumpFrom)
      }
      opens[t * N + i] = v + rhythm[t]
      cameFrom[t * N + i] = from
    }
  }
  // The audio may end inside the sheet: then there is no charge for leaving.
  let points = -Infinity
  let at = N
  for (let j = 0; j <= N; j++) if (outside[j] > points) { points = outside[j]; at = N + j }
  for (let k = 0; k < N; k++) if (closes[M * N + k] > points) { points = closes[M * N + k]; at = k }
  const steps: Path['steps'] = []
  for (let t = M; ;) {
    if (at >= N) {
      const j = at - N
      if (!j) break
      t = outSince[t * (N + 1) + j]
      at = j - 1
    }
    const from = begins[t * N + at]
    steps.push({ i: at, from, to: t })
    at = cameFrom[from * N + at]
    t = from
  }
  return { points, steps: steps.reverse() }
}

export type Sound = { onsets: Float32Array; notes: NoteGrid; seconds: number }
/** The expensive part, which does not depend on the sheet. `x` is mono at 22050 Hz. */
export const analyze = (x: Float32Array): Sound => ({ onsets: onsets(x), notes: noteGrid(x), seconds: x.length / RATE })

export function align(sound: Sound, c: Sheet, { shift }: { shift?: number } = {}): Match {
  const names = [...new Set(c.sections.map((t) => t.chord))]
  const melody = c.sections.some((t) => t.profile)
  const models = names.map((n) => {
    const profile = c.sections.find((t) => t.chord === n)!.profile
    if (profile) return norm(Float64Array.from(profile))
    const a = parseChordName(n)
    if (!a) throw new Error(`I do not know the chord "${n}"`)
    return buildModel(chordTones(a), a.bass)
  })
  const which = c.sections.map((t) => names.indexOf(t.chord))
  // How many of the beats heard make one beat of the sheet: a 6/8 can be counted in three or in six.
  const units = [1, 0.5, 2, 1 / 3, 2 / 3, 1.5].filter((n) => c.sections.every((t) => { const d = t.beats * 2 * n; return d >= 1 && Math.abs(d - Math.round(d)) < 1e-6 }))
  let best: Match | null = null
  // The bpm of the sheet is only a hint: the recording may be of another version, or counted in another unit.
  const candidates = [...tempos(sound.onsets, c.bpm), ...(c.bpm ? tempos(sound.onsets, undefined, 4) : [])]
  for (const bpm of candidates.filter((b, i) => candidates.findIndex((x) => Math.abs(Math.log2(x / b)) < 0.03) === i)) {
    const b = trackBeats(sound.onsets, bpm)
    if (b.length < 4) continue
    const grid = b.flatMap((t, i) => (i + 1 < b.length ? [t, (t + b[i + 1]) / 2] : [t]))
    const M = grid.length - 1
    const halves = perHalf(sound.notes, grid)
    // A weak hint that chords change together with an onset: it breaks ties, it does not decide.
    const rhythm = Float64Array.from(grid, (t) => { const q = Math.round((t * RATE) / 256); let m = 0; for (let k = -2; k <= 2; k++) m = Math.max(m, sound.onsets[q + k] ?? 0); return 0.25 * Math.min(4, m) - 0.5 })
    // Only the keys in which the chords of the sheet, in any order, look most like the sound.
    const keys = Array.from({ length: 12 }, (_, g) => {
      const alike = models.map((m) => halves.map((v) => similarity(v, m, g)))
      return { g, alike, score: halves.reduce((s, _v, t) => s + Math.max(...alike.map((l) => l[t])), 0) }
    }).filter(({ g }) => shift === undefined || g === ((shift % 12) + 12) % 12).sort((x, y) => y.score - x.score).slice(0, 4)
    for (const { g, alike } of keys) {
      const sum = alike.map((l, k) => {
        const s = new Float64Array(M + 1)
        if (melody) {
          // The melody comes with the harmony on top of it, so it does not beat a chord. Sounding more than the rest of
          // the scale is enough.
          l.forEach((v, t) => (s[t + 1] = s[t] + STRENGTH * (grid[t + 1] - grid[t]) * (0.5 * v - MELODY)))
          return s
        }
        l.forEach((_v, t) => {
          let rival = 0
          for (const x of TRIADS) rival = Math.max(rival, similarity(halves[t], x.v, g))
          for (const p of alike) rival = Math.max(rival, p[t])
          s[t + 1] = s[t] + STRENGTH * (grid[t + 1] - grid[t]) * (rival > 0 ? Math.max(-0.45, alike[k][t] - rival + SLACK + 0.12 * (alike[k][t] - 0.5)) : -0.05)
        })
        return s
      })
      // In an imported sheet, the length of each chord is a guess: also try half and double.
      const [{ value, steps }] = (c.length === 'exact' ? units : [1, 0.5, 2, 1.5, 0.75]).map((n) => {
        const v = viterbi(c, sum, which, rhythm, M, n)
        // When in doubt, the tempo closest to what the sheet says, counted in its unit.
        return { ...v, value: v.points - (c.bpm ? 6 * Math.abs(Math.log2(bpm / n / c.bpm)) : 0) }
      }).sort((x, y) => y.value - x.value)
      if (best && value <= best.points) continue
      best = {
        bpm, shift: g > 6 ? g - 12 : g, detune: sound.notes.detune, beats: b, points: value,
        matched: steps.map(({ i, from, to }) => {
          const average = (l: number[]) => { let s = 0; for (let t = from; t < to; t++) s += l[t]; return s / (to - from) }
          const mine = average(alike[which[i]])
          let other = -1
          alike.forEach((l, k) => { if (k !== which[i]) other = Math.max(other, average(l)) })
          return { section: i, chord: c.sections[i].chord, from: grid[from], to: grid[to], halves: to - from, confidence: Math.min(1, Math.max(0, 0.5 + (mine - Math.max(other, 0.3)) * 2)) * Math.min(1, Math.max(0, mine / 0.6)) }
        }),
      }
    }
  }
  if (!best) throw new Error('No beats found in this audio')
  return best
}

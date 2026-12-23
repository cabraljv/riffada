import { pluckSamples } from '../../src/audio/engine'
import { chordNotes, noteMidi } from '../../src/music/chart'
import { chordTones, midiToFreq, parseChordName } from '../../src/music/theory'
import { RATE } from './signal'

/**
 * The real block: the chord that sounds, how many beats it lasts and its position in the sheet (-1 when the sheet does
 * not cover it).
 */
export type Block = { chord: string | null; beats: number; section: number }
export type BandOptions = { bpm: number; drift: number; semis: number; voice: number; drums: number; seed: number; silence: number }
export type AnswerKey = { section: number; from: number; to: number }

const cache = new Map<number, Float32Array>()
const string = (m: number) => cache.get(m) ?? (cache.set(m, pluckSamples(m, RATE, 2.5)), cache.get(m)!)

/**
 * A whole made-up band: guitar, bass, drums and a voice that wanders outside the chord. Returns the audio and the
 * answer key.
 */
export function playBand(blocks: Block[], o: BandOptions): { x: Float32Array; answerKey: AnswerKey[] } {
  let seed = (o.seed * 7919 + 13) % 2147483647
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const total = blocks.reduce((s, b) => s + b.beats, 0)
  // A human tempo: it slowly drifts up and down, and each beat still trembles by a few milliseconds.
  const beat: number[] = [o.silence]
  let offset = 0
  for (let i = 0; i < total * 2; i++) {
    offset = Math.max(-o.drift, Math.min(o.drift, offset + (rnd() - 0.5) * o.drift * 0.25))
    beat.push(beat[i] + 30 / (o.bpm * (1 + offset)))
  }
  const x = new Float32Array(Math.ceil((beat[beat.length - 1] + 2) * RATE))
  const jitter = () => (rnd() - 0.5) * 0.016
  const mixIn = (s: Float32Array, at: number, dur: number, g: number) => {
    const a = Math.round(at * RATE), n = Math.min(s.length, Math.round(dur * RATE))
    for (let i = Math.max(0, -a); i < n && a + i < x.length; i++) x[a + i] += s[i] * g * Math.min(1, (n - i) / 200)
  }
  const hiss = (at: number, dur: number, g: number, low: number) => {
    const a = Math.round(at * RATE), n = Math.round(dur * RATE)
    let prev = 0
    for (let i = 0; i < n * 4 && a + i < x.length; i++) { const r = rnd() * 2 - 1; const v = r - prev * (1 - low); prev = r; if (a + i >= 0) x[a + i] += v * g * Math.exp(-i / n) }
  }
  const kick = (at: number) => { const a = Math.round(at * RATE); let f = 0; for (let i = 0; i < 0.25 * RATE && a + i < x.length; i++) { f += (2 * Math.PI * (46 + 110 * Math.exp(-i / (0.03 * RATE)))) / RATE; if (a + i >= 0) x[a + i] += Math.sin(f) * o.drums * Math.exp(-i / (0.07 * RATE)) } }
  const sing = (midi: number, at: number, dur: number) => {
    const a = Math.round(at * RATE), n = Math.round(dur * RATE)
    const f = midiToFreq(midi)
    let phase = 0
    for (let i = 0; i < n && a + i < x.length; i++) {
      const t = i / RATE
      phase += (2 * Math.PI * f * 2 ** ((0.35 * Math.sin(2 * Math.PI * 5.5 * t) * Math.min(1, t * 3)) / 12)) / RATE
      const env = Math.min(1, t / 0.05, (dur - t) / 0.05)
      let v = 0
      for (let h = 1; h <= 7; h++) v += Math.sin(h * phase) / h ** 0.9
      x[a + i] += v * env * o.voice
    }
  }
  const answerKey: AnswerKey[] = []
  let m = 0
  const scale = [0, 2, 4, 5, 7, 9, 11]
  let pitchNow = 60
  for (const b of blocks) {
    const end = m + b.beats * 2
    if (b.section >= 0) answerKey.push({ section: b.section, from: beat[m], to: beat[end] })
    const ac = b.chord ? parseChordName(b.chord) : null
    const ns = b.chord ? chordNotes(b.chord).map(noteMidi) : []
    for (let k = m; k < end; k++) {
      const at = beat[k]
      const halfLength = beat[k + 1] - at
      const even = k % 2 === 0
      const beatInBar = (k >> 1) % 4
      hiss(at + jitter() / 2, 0.02, 0.18 * o.drums, 0)
      if (even && beatInBar % 2 === 0) kick(at + jitter() / 2)
      if (even && beatInBar % 2 === 1) hiss(at + jitter() / 2, 0.06, 0.5 * o.drums, 0.7)
      if (ns.length && (even || rnd() < 0.6)) {
        const t = at + jitter()
        ns.forEach((n, i) => mixIn(string(n + o.semis), t + (even ? i : ns.length - i) * 0.008, halfLength * 1.9, (0.7 / Math.sqrt(ns.length)) * (even ? 1 : 0.7)))
      }
      if (ac && even) mixIn(string((ac.bass ?? ac.root) + (((ac.bass ?? ac.root) < 4) ? 36 : 24) + o.semis), at + jitter(), halfLength * 1.9, 0.6)
      if (o.voice && rnd() < 0.45) {
        pitchNow = Math.max(55, Math.min(74, pitchNow + Math.round((rnd() - 0.5) * 7)))
        const base = parseChordName(blocks.find((y) => y.chord)!.chord!)!.root
        // Half of the time on a note of the chord, half on any note of the scale.
        const target = ac && rnd() < 0.5 ? chordTones(ac) : scale.map((e) => (e + base) % 12)
        while (!target.includes(pitchNow % 12)) pitchNow--
        sing(pitchNow + o.semis + (rnd() - 0.5) * 0.3, at + jitter() * 2, halfLength * (1 + Math.floor(rnd() * 3)))
      }
    }
    m = end
  }
  let peak = 0
  for (const v of x) peak = Math.max(peak, Math.abs(v))
  // The compression of a rock recording.
  return { x: x.map((v) => Math.tanh((v / peak) * 2.5) * 0.7), answerKey }
}

import { SONGS } from '../../src/data/songs'
import { align, analyze, type Sheet, type Match } from './align'
import { fromChart } from './sheet'
import { playBand, type Block, type AnswerKey } from './synth'

/** Share of the time of the sheet where the map points at the right section, and the error of the changes. */
export function check(m: Match, g: AnswerKey[], end: number, name: (i: number) => string) {
  let right = 0, chord = 0, total = 0, outRight = 0, outTotal = 0
  for (let t = 0.05; t < end; t += 0.05) {
    const v = g.find((x) => x.from <= t && t < x.to)
    const p = m.matched.find((x) => x.from <= t && t < x.to)
    if (v) { total++; if (p?.section === v.section) right++; if (p && p.chord === name(v.section)) chord++ } else { outTotal++; if (!p) outRight++ }
  }
  const misses = g.map((v) => Math.min(9, ...m.matched.filter((p) => p.section === v.section).map((p) => Math.abs(p.from - v.from)))).sort((a, b) => a - b)
  return { right: right / total, chord: chord / total, outside: outTotal ? outRight / outTotal : 1, median: misses[misses.length >> 1] * 1000, p90: misses[Math.floor(misses.length * 0.9)] * 1000 }
}

const FOREIGN = ['Eb', 'Bbm', 'F#', 'Abm', 'Db', 'Fm', 'B', 'Cm']
export function assemble(id: string, n: number, type: 'exact' | 'approximate') {
  const s = SONGS.find((x) => x.id === id)!
  const base = fromChart(s.chart)
  let r = (n * 48271 + 7) % 2147483647
  const rnd = () => (r = (r * 48271) % 2147483647) / 2147483647
  const others = (k: number): Block[] => Array.from({ length: k }, (_, i) => ({ chord: FOREIGN.filter((e) => !base.sections.some((t) => t.chord === e))[(i + n) % 6], beats: 4, section: -1 }))
  const drumsOnly = (k: number): Block[] => [{ chord: null, beats: k, section: -1 }]
  let sheet: Sheet
  let blocks: Block[]
  if (type === 'exact') {
    sheet = base
    const cycle = base.sections.map((t, i) => ({ chord: t.chord, beats: t.beats, section: i }))
    const times = (k: number) => Array.from({ length: Math.max(1, Math.round((k * 16) / cycle.reduce((a, b) => a + b.beats, 0))) }, () => cycle).flat()
    blocks = [...drumsOnly(8), ...times(4), ...others(8), ...times(4), ...drumsOnly(4)]
  } else {
    // An imported sheet only knows the order: the audio stretches some chords, shortens others and has a solo the sheet
    // does not bring.
    const seq = Array.from({ length: Math.ceil(40 / base.sections.length) }, () => base.sections).flat()
    sheet = { sections: seq.map((t, i) => ({ chord: t.chord, beats: 4, ...(i % 16 === 0 ? { start: 'section' as const } : i % 4 === 0 ? { start: 'bar' as const } : {}) })), length: 'approximate', repeats: false, bpm: base.bpm }
    const bl = seq.map((t, i) => ({ chord: t.chord, beats: rnd() < 0.2 ? 8 : rnd() < 0.2 ? 2 : t.beats, section: i }))
    blocks = [...drumsOnly(8), ...bl.slice(0, 16), ...others(8), ...bl.slice(16), ...drumsOnly(4)]
  }
  const semis = [0, -1, 0, 0.15, -1, 0][n % 6]
  const { x, answerKey } = playBand(blocks, { bpm: base.bpm! * (0.96 + 0.08 * rnd()), drift: 0.03, semis, voice: 0.12, drums: 0.8, seed: n + 1, silence: rnd() * 2 })
  return { sound: analyze(x), sheet, answerKey, semis }
}
export function testCase(id: string, n: number, type: 'exact' | 'approximate', ready = assemble(id, n, type)) {
  const { sound, sheet, answerKey, semis } = ready
  const m = align(sound, sheet)
  return { ...check(m, answerKey, sound.seconds, (i) => sheet.sections[i].chord), m, answerKey, rightShift: m.shift === Math.round(semis), bpm: sheet.bpm! }
}

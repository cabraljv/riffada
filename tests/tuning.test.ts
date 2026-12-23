import { describe, expect, it } from 'vitest'
import { TunerEar } from '../src/audio/tuner-ear'
import { OnsetDetector } from '../src/audio/detect'
import { pluckSamples } from '../src/audio/engine'
import { tuningName } from '../src/i18n/say'
import { isFresh, parseTuning, STANDARD, semitones, leftover, VALID_FOR } from '../src/music/tuning'
import { parseSheet } from '../src/music/sheet'
import { RATE } from './guitarist'

const DROP_D = [38, 45, 50, 55, 59, 64]
const HALF_STEP = STANDARD.map((m) => m - 1)

// The Portuguese here is on purpose: it is how Brazilian sheets write the tuning.
describe('tuning of the sheet', () => {
  it.each([
    ['E A D G B E', STANDARD], ['D A D G B E', DROP_D], ['DADGBe', DROP_D], ['Eb Ab Db Gb Bb Eb', HALF_STEP], ['D# G# C# F# A# D#', HALF_STEP],
    ['Drop D', DROP_D], ['drop C#', DROP_D.map((m) => m - 1)], ['Drop C', DROP_D.map((m) => m - 2)], ['meio tom abaixo', HALF_STEP], ['1/2 tom abaixo', HALF_STEP],
    ['um tom abaixo', STANDARD.map((m) => m - 2)], ['1 tom e meio abaixo', STANDARD.map((m) => m - 3)], ['padrão', STANDARD], ['D A D G A D', [38, 45, 50, 55, 57, 62]],
  ])('%s', (text, right) => expect(parseTuning(text)).toEqual(right))
  it('what is not a tuning does not become one', () => {
    for (const t of ['', 'E A D', 'boa sorte', 'A guitarra base e a solo', 'A B C D E F G']) expect(parseTuning(t), t).toBeNull()
  })
  it('comes from the right line of the sheet, and without it standard is used', () => {
    expect(parseSheet('Tom: D\nAfinação: D A D G B E\n\nD   G\noi  oi').tuning).toEqual(DROP_D)
    expect(parseSheet('(Afinação em Eb Ab Db Gb Bb Eb)\nD   G\noi  oi').tuning).toEqual(HALF_STEP)
    const s = parseSheet('Afinação: a de sempre\nD   G\noi  oi')
    expect(s.tuning).toEqual(STANDARD)
    expect(s.chords).toEqual(['D', 'G'])
  })
  it('tells the whole guitar tuned down from a single string tuned down', () => {
    expect([semitones(HALF_STEP), leftover(HALF_STEP)]).toEqual([-1, [0, 0, 0, 0, 0, 0]])
    expect([semitones(DROP_D), leftover(DROP_D)]).toEqual([0, [-2, 0, 0, 0, 0, 0]])
    expect([STANDARD, HALF_STEP, DROP_D].map(tuningName)).toEqual(['Standard tuning', 'Half step down', 'Drop D'])
  })
})

it('a check is good for 30 minutes, and only for the same tuning', () => {
  const c = { at: 1_000_000, strings: STANDARD }
  expect(isFresh(null, STANDARD)).toBe(false)
  expect(isFresh(c, STANDARD, c.at + VALID_FOR - 1)).toBe(true)
  expect(isFresh(c, STANDARD, c.at + VALID_FOR)).toBe(false)
  expect(isFresh(c, DROP_D, c.at + 1000)).toBe(false)
})

/** Plays the given strings one after the other, until the tuner is ready or they run out. */
function playStrings(a: TunerEar, notes: number[], duration: number) {
  const ear = new OnsetDetector()
  const step = Math.round(duration * RATE)
  const tape = new Float32Array(8192 + notes.length * step)
  notes.forEach((m, k) => tape.set(pluckSamples(m, RATE, duration).subarray(0, step).map((v) => v * 0.3), 8192 + k * step))
  for (let end = 8192; end <= tape.length; end += 1024) a.hear({ samples: tape.subarray(end - 8192, end), rate: RATE, onset: ear.feed(tape.subarray(end - 1024, end), end / RATE), at: end / RATE })
  return a.state
}
describe('checking before the song', () => {
  it('with everything in tune, one stroke per string is enough', () => {
    for (const strings of [STANDARD, DROP_D, HALF_STEP]) expect(playStrings(new TunerEar(strings, true), strings, 1).phase, tuningName(strings)).toBe('ready')
  })
  it('an out-of-tune string opens the meter and does not pass', () => {
    expect(playStrings(new TunerEar(STANDARD, true), [39.7], 2)).toMatchObject({ phase: 'check', string: 0, meter: true })
  })
  it('a guitar in standard tuning does not pass for Drop D or half step down', () => {
    for (const strings of [DROP_D, HALF_STEP]) expect(playStrings(new TunerEar(strings, true), STANDARD, 1).phase).not.toBe('ready')
  })
})

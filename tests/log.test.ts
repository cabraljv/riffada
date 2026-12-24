import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { practiceRoute, weakSpots, strikes, recentRate, addStrike, type LogEvent, type Skill } from '../src/log/events'

const noteEvent = (x: Partial<Extract<LogEvent, { type: 'note' }>> = {}): LogEvent => ({
  type: 'note', tid: 't', i: 0, beat: 0, bar: 0, target: { chord: 'F', notes: [{ string: 0, fret: 1, finger: 1 }] }, previous: 'C', v: 'miss', reason: 'note', heard: 'Fm', offset: 12, bpm: 80, mode: 'mic', listening: true, ...x,
})
const settleOn = (es: LogEvent[]) => {
  const m = new Map<string, Skill>()
  es.forEach((e, t) => strikes(e).forEach((g) => m.set(g.k, addStrike(m.get(g.k), g, t))))
  return m
}

describe('practice log', () => {
  it('counts the same as the database (api/testdata, the same file as the Go test)', async () => {
    const events = JSON.parse(readFileSync('api/testdata/strikes.json', 'utf8')) as LogEvent[]
    const here = [...settleOn(events).values()].map(({ first: _f, last: _l, ...h }) => h).sort((a, b) => (a.k < b.k ? -1 : 1))
    await expect(JSON.stringify(here, null, 1) + '\n').toMatchFileSnapshot('../api/testdata/skills.json')
  })
  it('a note found on the fretboard counts, on screen or heard', () => {
    const e: LogEvent = { type: 'fretboard', string: 6, note: 'G', fret: 3, how: 'screen', ok: false, heard: 'F', ms: 900 }
    expect(settleOn([e, { ...e, ok: true, heard: undefined }]).get('note:6/G')).toMatchObject({ n: 2, right: 1, heard: { F: 1 } })
    expect(practiceRoute('note:6/G')).toEqual(['practice', 'notes'])
  })
  it('a heard note counts for the chord, the change and the rhythm', () => {
    expect(strikes(noteEvent()).map((g) => g.k)).toEqual(['rhythm:guitar', 'chord:F', 'change:C>F'])
    expect(strikes(noteEvent({ previous: 'F' })).map((g) => g.k)).not.toContain('change:F>F')
    expect(strikes(noteEvent({ target: { notes: [{ string: 1, fret: 2, finger: 2 }], technique: 'pm' }, previous: undefined })).map((g) => g.k)).toEqual(['rhythm:guitar', 'fret:5/2', 'technique:pm'])
  })
  it('tapping the rhythm proves nothing about the chord', () => expect(strikes(noteEvent({ mode: 'tap', v: 'perfect' })).map((g) => g.k)).toEqual(['rhythm:tap']))
  it('self-rating never becomes a hit statistic', () => {
    expect(strikes({ type: 'chord', chord: 'F', how: 'self-rated', ok: true, ms: 0 })).toEqual([])
    expect(strikes({ type: 'self-rating', target: 'chord:F', score: 1 })).toEqual([])
  })
  it('silence from the start is a loose cable, not a mistake', () => expect(strikes(noteEvent({ listening: false, reason: 'silence' }))).toEqual([]))
  it('adds up hits, reasons and average offset', () => {
    const h = settleOn([noteEvent(), noteEvent({ v: 'good', reason: 'late', heard: undefined, offset: 120 }), noteEvent({ v: 'perfect', reason: undefined, heard: undefined, offset: 0 })]).get('chord:F')!
    expect(h).toMatchObject({ n: 3, right: 2, almost: 1, recent: '011', reasons: { note: 1, late: 1 }, heard: { Fm: 1 }, measured: 3 })
    expect(h.offset).toBeCloseTo(44)
  })
  it('keeps only the last 30 for the recent rate', () => {
    const h = settleOn([...Array(40).fill(noteEvent()), ...Array(30).fill(noteEvent({ v: 'perfect', heard: undefined }))]).get('chord:F')!
    expect([h.n, h.recent.length, recentRate(h)]).toEqual([70, 30, 1])
  })
  it('points out the F that always fails, but not after three attempts', () => {
    const bad = [...settleOn(Array(12).fill(noteEvent())).values()]
    expect(weakSpots(bad, 'chord').map((h) => h.k)).toEqual(['chord:F'])
    expect(weakSpots(bad, 'change').map((h) => h.k)).toEqual(['change:C>F'])
    expect(weakSpots([...settleOn(Array(3).fill(noteEvent())).values()], 'chord')).toEqual([])
  })
  it('knows where to send you to practice', () => {
    expect(practiceRoute('chord:D/F#')).toEqual(['practice', 'cards', 'focus', 'D/F#'])
    expect(practiceRoute('change:C>F')).toEqual(['practice', 'changes', 'C', 'F'])
    expect(practiceRoute('theory:t-major#recipe')).toEqual(['theory', 't-major'])
    expect(practiceRoute('rhythm:tap')).toBeNull()
  })
})

import { describe, expect, it } from 'vitest'
import { ChordEar } from '../src/audio/chord-ear'
import { Judge, ONSET_BACK } from '../src/audio/judge'
import { chartOf, EXERCISES } from '../src/data/exercises'
import { SONGS } from '../src/data/songs'
import { chordNotes, type Chart } from '../src/music/chart'
import { LIBRARY } from '../src/music/chords'
import { wasClean } from '../src/music/ladder'
import { t } from '../src/i18n'
import { song } from '../src/ui/content'
import { listenTo, recordTape } from './guitarist'

/** Plays one lap of the exercise and returns how many notes the app accepted. */
function playLap(c: Chart, bpm: number, markMiss: (i: number) => boolean = () => false) {
  const spb = 60 / bpm
  const tape = recordTape(c.events.map((e, i) => ({ at: 0.5 + e.beat * spb, notes: e.notes, tech: e.tech, semis: markMiss(i) ? 1 : 0 })), 1.5 + c.beats * spb)
  const j = new Judge(c.events, (i) => 0.5 + c.events[i].beat * spb, () => {})
  listenTo(tape, (f) => {
    if (f.onset) j.onset(f.at - ONSET_BACK)
    j.hear(f.samples, f.rate, f.at)
    j.expire(f.at, 0.42)
  })
  j.expire(Infinity)
  return j.tally.perfect + j.tally.good
}

describe('ladder by guitar', () => {
  for (const e of EXERCISES) if (e.type === 'ladder') {
    it(`${t.practice.exercises[e.id].name}: playing right is a clean lap at every speed the app sets out to hear`, () => {
      const c = chartOf(e)
      for (let bpm = e.hear; bpm >= e.measure.start; bpm -= 15) {
        const ok = playLap(c, bpm)
        expect(wasClean(ok, c.events.length), `${bpm} bpm: ${ok} of ${c.events.length}`).toBe(true)
      }
    }, 60_000)
  }
  it('one wrong note or strum in every three does not pass', () => {
    for (const e of EXERCISES) if (e.type === 'ladder') {
      const c = chartOf(e)
      expect(wasClean(playLap(c, e.measure.start, (i) => i % 3 === 1), c.events.length), e.id).toBe(false)
    }
  }, 60_000)
})

describe('melodies by guitar', () => {
  for (const s of SONGS) if (s.type === 'riff') {
    it(`${song(s).title}: playing right at the normal tempo is accepted`, () => {
      const ok = playLap(s.chart, s.chart.bpm)
      expect(ok / s.chart.events.length, `${ok} of ${s.chart.events.length}`).toBeGreaterThanOrEqual(0.95)
    }, 60_000)
  }
})

describe('cards by guitar', () => {
  const all = LIBRARY.flatMap((g) => g.chords)
  const playRound = (before: string, playing: string, wanted: string) => {
    const ear = new ChordEar()
    const heard: string[] = []
    const tape = recordTape([{ at: 0.4, notes: chordNotes(before) }, ...(playing ? [{ at: 1.4, notes: chordNotes(playing) }] : [])], 2.8, 0, true)
    listenTo(tape, (f) => {
      if (f.at < 1.2) return
      const r = ear.feed(f, wanted, all)
      if (r) heard.push(r.ok ? 'right' : r.name)
    })
    return heard
  }
  it('recognizes every chord in the library, coming from any other', () => {
    for (const a of all) for (const b of ['Em', 'G', 'A5']) if (a !== b) expect(playRound(b, a, a), `${b} and then ${a}`).toContain('right')
  }, 60_000)
  it('the previous chord, still ringing, does not flip the next card', () => {
    for (const [b, a] of [['Em', 'G'], ['Am', 'C'], ['Em', 'Em7'], ['C', 'Am'], ['E', 'E7']]) expect(playRound(b, '', a)).not.toContain('right')
  })
  it('a swapped chord does not pass, and the app says what sounded', () => {
    for (const [wanted, playing] of [['Em', 'E'], ['E', 'Em'], ['Am', 'A'], ['A', 'Am'], ['G', 'C'], ['D', 'Dm'], ['C', 'Am'], ['G5', 'A5']]) {
      const r = playRound('B7', playing, wanted)
      expect(r, `asked for ${wanted}, played ${playing}`).not.toContain('right')
      expect(r.length).toBeGreaterThan(0)
    }
  })
})

import { beforeEach, describe, expect, it } from 'vitest'
import { Judge, ONSET_BACK } from '../src/audio/judge'
import { LESSONS, nextLesson, nextLessonAfter, STAGES } from '../src/data/curriculum'
import { EXERCISES } from '../src/data/exercises'
import { cardsOf, nextTheoryAfter, rng, THEMES, THEORY, type Question } from '../src/data/theory'
import { chordOffsets, dominantOf, harmonicField, mod12, pitch, SEVENTHS, spellChord, spellScale, type ChordTail } from '../src/music/scales'
import { riff, type Chart } from '../src/music/chart'
import { chordTones, parseChordName } from '../src/music/theory'
import { EMPTY } from '../src/state/progress'
import { useStore } from '../src/state/store'
import { t } from '../src/i18n'
import { lesson, step, theoryLesson } from '../src/ui/content'
import { listenTo, recordTape } from './guitarist'
import type { Step } from '../src/data/types'
import type { Save } from '../src/types/save'

/** How long the app waits for a late note, same as the play screen. */
const WAIT = 0.42
/** Someone plays the whole chart without a mistake, and the app judges it. */
function playThrough(c: Chart, speed = 1) {
  const spb = 60 / (c.bpm * speed)
  const tape = recordTape(c.events.map((e) => ({ at: 0.5 + e.beat * spb, notes: e.notes, tech: e.tech })), 1.5 + c.beats * spb)
  const j = new Judge(c.events, (i) => 0.5 + c.events[i].beat * spb, () => {})
  listenTo(tape, (f) => {
    if (f.onset) j.onset(f.at - ONSET_BACK)
    j.hear(f.samples, f.rate, f.at)
    j.expire(f.at, WAIT)
  })
  j.expire(Infinity)
  return { right: (j.tally.perfect + j.tally.good) / c.events.length, partials: j.tally.partial / c.events.length }
}

describe('lessons played by a clean guitarist', () => {
  // Three picks ask for 85%. The margin up to 90% covers the odd chord the app misses while other strings ring over it.
  for (const l of LESSONS) for (const s of l.steps) if (s.t === 'play') {
    it(`${lesson(l.id).title}: ${step(l.id, s).title}`, () => {
      const { right, partials } = playThrough(s.chart)
      expect(right).toBeGreaterThanOrEqual(0.9)
      // Whoever plays right must not be told that a string failed.
      expect(partials).toBeLessThanOrEqual(0.03)
    }, 60_000)
  }
  it('the landing note of a slide counts without a stroke', () => {
    const c = riff('4:5:3*2 4:7:3s*2', { bpm: 72 })
    const j = new Judge(c.events, (i) => 0.5 + c.events[i].beat * (60 / 72), () => {})
    // The second note rings, but the onset detector notices nothing.
    listenTo(recordTape(c.events.map((e) => ({ at: 0.5 + e.beat * (60 / 72), notes: e.notes })), 4), (f) => {
      if (f.onset && f.at < 1.5) j.onset(f.at - ONSET_BACK)
      j.hear(f.samples, f.rate, f.at)
      j.expire(f.at, WAIT)
    })
    expect(j.outcomes.map((o) => o?.v)).toEqual(['perfect', 'perfect'])
  })
})

describe('every lesson of the tour gets the person playing', () => {
  // The lessons that only talk came before this rule.
  const talk = ['meet-guitar', 'tune', 'fretboard-map', 'how-to-practice']
  it('has at least one step with the guitar in hand', () => {
    for (const l of LESSONS) if (!talk.includes(l.id)) expect(l.steps.some((s) => s.t === 'play' || s.t === 'change' || s.t === 'chord'), l.id).toBe(true)
  })
  it('the show closes each stage', () => {
    for (const s of STAGES) expect(s.lessons.findIndex((l) => l.show), s.id).toBe(s.lessons.length - 1)
  })
})

/** What already existed: ids and keys are in people's history. New ones can come in, but none can leave or change. */
const TOUR = 'meet-guitar tune posture fretboard-map spider how-to-practice show-garage em e-major am downstrokes a-major d-major show-bar g c dm classic-strum one-minute show-club open-power movable-power palm-mute gallop legato show-theater barre movable-barre pentatonic bend show-arena alternate tapping own-riff show-festival'.split(' ')
const THEORY_LINES: Record<string, string> = {
  't-twelve': 'key enharmonic no-black-key letter', 't-octave': 'octave-hz up-octaves twelfth-root hear-higher hear-octave', 't-steps': 'up-semitones down-tones naturals hear-tone', 't-clock': 'sum mark orbit distance',
  't-intervals': 'name semitones play listen', 't-major': 'play recipe missing-note spelling', 't-minor': 'relative play recipe listen', 't-penta': 'major-clock minor-play dropped-notes recipe', 't-modes': 'steps rotate listen',
  't-fifths': 'accidentals fifth-above why-twelve sequence', 't-degrees': 'note-name play-fifth hear-cadence', 't-transpose': 'sequence capo semitones', 't-triads': 'build listen clock major-to-minor', 't-diatonic': 'degree which-key intruder types',
  't-note-values': 'complete how-many-fit dotted', 't-bpm': 'beat eighth bars',
}

describe('who was already on the road', () => {
  const done = { status: 'done' as const, picks: 3, at: 1 }
  const old: Save = {
    ...EMPTY, started: true, fans: 5000,
    lessons: Object.fromEntries(TOUR.map((id) => [id, done])), theory: Object.fromEntries(Object.keys(THEORY_LINES).map((id) => [id, { picks: 3, at: 1 }])),
    trophies: { vest: 1, theory: 1, theory5: 1, first: 1, flawless: 1 },
  }
  beforeEach(() => useStore.getState().restore(old))

  it('no old lesson or question is gone, and they keep the same order', () => {
    expect(LESSONS.map((l) => l.id).filter((id) => TOUR.includes(id))).toEqual(TOUR)
    expect(THEORY.map((l) => l.id).filter((id) => THEORY_LINES[id])).toEqual(Object.keys(THEORY_LINES))
    for (const l of THEORY) for (const k of (THEORY_LINES[l.id] ?? '').split(' ').filter(Boolean)) expect(Object.keys(l.questions), l.id).toContain(k)
  })
  it('the trophies for finishing everything stay, even with new lessons still open', () => {
    expect(LESSONS.length).toBeGreaterThan(TOUR.length)
    useStore.getState().finishLesson('spider', 1)
    useStore.getState().finishTheory('t-twelve', 1)
    expect(useStore.getState().trophies).toMatchObject({ vest: 1, theory: 1 })
    expect(useStore.getState().notices.filter((a) => a.type === 'trophy')).toEqual([])
  })
  it('the new ones come up as next, from first to last, without repeating what is done', () => {
    const lessons = { ...old.lessons }
    const offered: string[] = []
    for (let l = nextLesson(lessons); l; l = nextLessonAfter(l.id, lessons)) {
      lessons[l.id] = done
      offered.push(l.id)
    }
    expect(offered).toEqual(LESSONS.map((l) => l.id).filter((id) => !TOUR.includes(id)))
    expect(nextTheoryAfter('t-intervals', old.theory)?.id).toBe('t-harmonics')
    expect(nextLessonAfter('show-festival', {})?.id).toBe('meet-guitar')
  })
})

describe('texts', () => {
  const spokenLines = (x: unknown): string[] => (typeof x === 'string' ? [x] : Array.isArray(x) ? x.flatMap(spokenLines) : x && typeof x === 'object' ? Object.values(x).flatMap(spokenLines) : [])
  const r = rng(21)
  const stage = (id: keyof typeof t.lessons) => t.lessons[id]
  const everything = [
    ...STAGES.flatMap((s) => [stage(s.id).name, stage(s.id).objective, ...s.lessons.flatMap((l) => [lesson(l.id).title, lesson(l.id).summary, ...l.steps.flatMap((p) => [...spokenLines('chart' in p ? [] : p), ...spokenLines(step(l.id, p as Extract<Step, { t: 'read' }>))])])]),
    ...THEMES.flatMap((x) => [t.theory[x.id].name, t.theory[x.id].objective, ...x.lessons.flatMap((l) => [theoryLesson(l.id).title, theoryLesson(l.id).summary, ...spokenLines(cardsOf(l)), ...Object.values(l.questions).flatMap((f) => Array.from({ length: 20 }, () => spokenLines(f(r))).flat())])]),
    ...EXERCISES.flatMap(({ id }) => [t.practice.exercises[id].name, t.practice.exercises[id].summary, t.practice.exercises[id].tip]),
  ]
  it('no dash, arrow, mid-line dot or shouted word', () => {
    for (const x of everything) {
      expect(x).not.toMatch(/[—–·•→←⇒]/)
      // Degrees in Roman numerals are the only words all in capitals.
      expect(x.match(/\p{Lu}{3,}/gu)?.filter((w) => !/^[IV]+$/.test(w)) ?? [], x).toEqual([])
    }
  })
})

describe('chords spelled from the scale', () => {
  const tails: ChordTail[] = ['', 'm', '7', 'maj7', 'm7', 'm7♭5']
  it('have the same notes the chord sheet reader understands', () => {
    for (const k of ['C', 'G', 'D', 'A', 'E', 'F', 'B♭', 'E♭', 'F♯']) for (const x of tails) expect(spellChord(k, x).map(pitch), k + x).toEqual(chordTones(parseChordName(k + x)!))
  })
  it('the sevenths of the key only use notes of the key', () => {
    for (const k of ['C', 'G', 'E♭', 'A']) {
      const s = spellScale(k, 'major')
      s.forEach((n, i) => expect(s, `${k} ${n}${SEVENTHS[i]}`).toEqual(expect.arrayContaining(spellChord(n, SEVENTHS[i]))))
    }
    expect(dominantOf('C')).toBe('G7')
    expect(chordOffsets('7')).toEqual([0, 4, 7, 10])
  })
})

describe('new questions, checked another way', () => {
  const manyTimes = (id: string, k: string, f: (q: Question) => void) => {
    const r = rng(13)
    const make = THEORY.find((l) => l.id === id)!.questions[k]
    for (let i = 0; i < 200; i++) f(make(r))
  }
  const notes = (chord: string) => chordTones(parseChordName(chord)!)
  const answerOf = (q: Question) => (q.t === 'choice' ? q.options[q.answer] : '')
  const wrong = (q: Question) => (q.t === 'choice' ? q.options.filter((_, i) => i !== q.answer) : [])

  it('two options are never the same chord or the same note under another name', () => {
    const r = rng(17)
    for (const l of THEORY) for (const [k, make] of Object.entries(l.questions)) for (let i = 0; i < 80; i++) {
      const q = make(r)
      if (q.t !== 'choice' || !q.options.every((o) => parseChordName(o))) continue
      expect(new Set(q.options.map((o) => JSON.stringify(parseChordName(o)))).size, `${l.id}#${k} ${q.options}`).toBe(q.options.length)
    }
  })
  it('dominant: the right one has the tritone that closes on the tonic, the wrong ones do not', () => {
    const pull = (chord: string, tonic: number) => notes(chord).includes(mod12(tonic - 1)) && notes(chord).includes(mod12(tonic + 5)) && parseChordName(chord)!.quality === '7'
    manyTimes('t-tension', 'dominant', (q) => {
      const tonic = pitch(/toward (\S+)\?/.exec(q.question)![1])
      expect(pull(answerOf(q), tonic)).toBe(true)
      for (const e of wrong(q)) expect(pull(e, tonic), `${q.question} ${e}`).toBe(false)
    })
    manyTimes('t-tension', 'resolve', (q) => {
      const v = /does (\S+) want/.exec(q.question)![1]
      expect(pull(v, pitch(answerOf(q)))).toBe(true)
      for (const e of wrong(q)) expect(pull(v, pitch(e))).toBe(false)
    })
  })
  it('tritone: the two notes asked for are in the chord, 6 semitones apart', () => manyTimes('t-tension', 'tritone', (q) => {
    if (q.t !== 'keyboard') throw new Error('type')
    expect(mod12(q.target[1] - q.target[0])).toBe(6)
    for (const p of q.target) expect(notes(/inside (\S+)$/.exec(q.question)![1])).toContain(p)
  }))
  it('borrowed: only the right one is out of the major key and in the minor one', () => manyTimes('t-borrowed', 'borrowed', (q) => {
    const k = /for a song in (\S+) major/.exec(q.question)![1]
    const major = spellScale(k, 'major').map(pitch)
    const minor = spellScale(k, 'minor').map(pitch)
    expect(notes(answerOf(q)).every((n) => minor.includes(n))).toBe(true)
    expect(notes(answerOf(q)).every((n) => major.includes(n))).toBe(false)
    for (const e of wrong(q)) expect(notes(e).every((n) => major.includes(n)), e).toBe(true)
  }))
  it('note outside the key: there is only one', () => manyTimes('t-secondary', 'outside-note', (q) => {
    const [, chord, k] = /of (\S+) does not belong to (\S+) major/.exec(q.question)!
    const key = spellScale(k, 'major').map(pitch)
    expect(q.t === 'keyboard' && q.target).toEqual(notes(chord).filter((n) => !key.includes(n)))
    expect(q.t === 'keyboard' && q.target.length).toBe(1)
  }))
  it('family: the right one shares two notes with its main chord, the wrong ones are from another', () => manyTimes('t-progressions', 'family', (q) => {
    const k = /In (\S+) major/.exec(q.question)![1]
    const f = harmonicField(k)
    const owner = q.question.includes('home') ? [0, 5] : q.question.includes('away') ? [1, 3] : [4]
    expect(owner.map((i) => f[i])).toContain(answerOf(q))
    for (const e of wrong(q)) expect(owner.map((i) => f[i])).not.toContain(e)
  }))
  it('harmonic: the right one is a whole multiple and the wrong ones are not', () => manyTimes('t-harmonics', 'multiple', (q) => {
    const f = Number(/of (\d+) Hz/.exec(q.question)![1])
    expect(parseFloat(answerOf(q)) % f).toBe(0)
    for (const e of wrong(q)) expect(parseFloat(e) % f).not.toBe(0)
  }))
  it('repeating by ear: what plays is what is asked for', () => {
    manyTimes('t-hear-leaps', 'imitate', (q) => expect(q.t === 'keyboard' && q.listen!.map(([m]) => mod12(m))).toEqual(q.t === 'keyboard' && q.target))
    manyTimes('t-hear-chords', 'bass', (q) => expect(q.t === 'keyboard' && q.listen!.map(([m]) => mod12(m))).toEqual(q.t === 'keyboard' && q.target))
  })
  it('bar: the note values on offer always fill it exactly', () => {
    for (const id of ['t-triplets', 't-odd-meters']) manyTimes(id, 'complete', (q) => {
      if (q.t !== 'bar') throw new Error('type')
      expect(((q.target - q.filled.reduce((a, b) => a + b, 0)) * 4) % 1).toBe(0)
    })
  })
})

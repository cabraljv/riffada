import { beforeEach, describe, expect, it } from 'vitest'
import { Judge, ONSET_BACK } from '../src/audio/judge'
import { LESSONS, nextLesson, nextLessonAfter, STAGES } from '../src/data/curriculum'
import { EXERCISES } from '../src/data/exercises'
import { nextTheoryAfter, rng, THEMES, THEORY, type Question } from '../src/data/theory'
import { chordOffsets, dominantOf, harmonicField, mod12, pitch, SEVENTHS, spellChord, spellScale, type ChordTail } from '../src/music/scales'
import { riff, type Chart } from '../src/music/chart'
import { chordTones, parseChordName } from '../src/music/theory'
import { EMPTY } from '../src/state/progress'
import { useStore } from '../src/state/store'
import { listenTo, recordTape } from './guitarist'
import type { Save } from '../src/types/save'

/** Quanto o app espera uma nota atrasada, igual à tela de tocar. */
const WAIT = 0.42
/** Alguém toca o chart inteiro, sem errar, e o app avalia. */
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

describe('lições tocadas por um guitarrista limpo', () => {
  // Três palhetas pedem 85%. A folga até 90% cobre um acorde ou outro que o ouvido do app perde com as cordas soando por cima.
  for (const l of LESSONS) for (const s of l.steps) if (s.t === 'play') {
    it(`${l.title}: ${s.title}`, () => {
      const { right, partials } = playThrough(s.chart)
      expect(right).toBeGreaterThanOrEqual(0.9)
      // Quem toca certo não pode ouvir que uma corda falhou.
      expect(partials).toBeLessThanOrEqual(0.03)
    }, 60_000)
  }
  it('a nota de chegada do slide vale sem palhetada', () => {
    const c = riff('4:5:3*2 4:7:3s*2', { bpm: 72 })
    const j = new Judge(c.events, (i) => 0.5 + c.events[i].beat * (60 / 72), () => {})
    // A segunda nota soa, mas o detector de ataque não percebe nada.
    listenTo(recordTape(c.events.map((e) => ({ at: 0.5 + e.beat * (60 / 72), notes: e.notes })), 4), (f) => {
      if (f.onset && f.at < 1.5) j.onset(f.at - ONSET_BACK)
      j.hear(f.samples, f.rate, f.at)
      j.expire(f.at, WAIT)
    })
    expect(j.outcomes.map((o) => o?.v)).toEqual(['perfect', 'perfect'])
  })
})

describe('toda lição da turnê põe a pessoa para tocar', () => {
  // As duas de conversa vieram antes desta regra.
  const talk = ['meet-guitar', 'tune', 'fretboard-map', 'how-to-practice']
  it('tem ao menos um passo com a guitarra na mão', () => {
    for (const l of LESSONS) if (!talk.includes(l.id)) expect(l.steps.some((s) => s.t === 'play' || s.t === 'change' || s.t === 'chord'), l.id).toBe(true)
  })
  it('o show fecha cada palco', () => {
    for (const s of STAGES) expect(s.lessons.findIndex((l) => l.show), s.id).toBe(s.lessons.length - 1)
  })
})

/** O que já existia: ids e chaves estão no histórico das pessoas. Pode entrar coisa nova, nunca sair nem trocar. */
const TOUR = 'meet-guitar tune posture fretboard-map spider how-to-practice show-garage em e-major am downstrokes a-major d-major show-bar g c dm classic-strum one-minute show-club open-power movable-power palm-mute gallop legato show-theater barre movable-barre pentatonic bend show-arena alternate tapping own-riff show-festival'.split(' ')
const THEORY_LINES: Record<string, string> = {
  't-twelve': 'key enharmonic no-black-key letter', 't-octave': 'octave-hz up-octaves twelfth-root hear-higher hear-octave', 't-steps': 'up-semitones down-tones naturals hear-tone', 't-clock': 'sum mark orbit distance',
  't-intervals': 'name semitones play listen', 't-major': 'play recipe missing-note spelling', 't-minor': 'relative play recipe listen', 't-penta': 'major-clock minor-play dropped-notes recipe', 't-modes': 'steps rotate listen',
  't-fifths': 'accidentals fifth-above why-twelve sequence', 't-degrees': 'note-name play-fifth hear-cadence', 't-transpose': 'sequence capo semitones', 't-triads': 'build listen clock major-to-minor', 't-diatonic': 'degree which-key intruder types',
  't-note-values': 'complete how-many-fit dotted', 't-bpm': 'beat eighth bars',
}

describe('quem já estava na estrada', () => {
  const done = { status: 'done' as const, picks: 3, at: 1 }
  const old: Save = {
    ...EMPTY, started: true, fans: 5000,
    lessons: Object.fromEntries(TOUR.map((id) => [id, done])), theory: Object.fromEntries(Object.keys(THEORY_LINES).map((id) => [id, { picks: 3, at: 1 }])),
    trophies: { vest: 1, theory: 1, theory5: 1, first: 1, flawless: 1 },
  }
  beforeEach(() => useStore.getState().restore(old))

  it('nenhuma lição ou pergunta antiga sumiu, e a ordem entre elas é a mesma', () => {
    expect(LESSONS.map((l) => l.id).filter((id) => TOUR.includes(id))).toEqual(TOUR)
    expect(THEORY.map((l) => l.id).filter((id) => THEORY_LINES[id])).toEqual(Object.keys(THEORY_LINES))
    for (const l of THEORY) for (const k of (THEORY_LINES[l.id] ?? '').split(' ').filter(Boolean)) expect(Object.keys(l.questions), l.id).toContain(k)
  })
  it('os troféus de completar tudo ficam, mesmo com lições novas em aberto', () => {
    expect(LESSONS.length).toBeGreaterThan(TOUR.length)
    useStore.getState().finishLesson('spider', 1)
    useStore.getState().finishTheory('t-twelve', 1)
    expect(useStore.getState().trophies).toMatchObject({ vest: 1, theory: 1 })
    expect(useStore.getState().notices.filter((a) => a.type === 'trophy')).toEqual([])
  })
  it('as novas aparecem como próxima, da primeira à última, sem repetir as feitas', () => {
    const lessons = { ...old.lessons }
    const voiceLed: string[] = []
    for (let l = nextLesson(lessons); l; l = nextLessonAfter(l.id, lessons)) {
      lessons[l.id] = done
      voiceLed.push(l.id)
    }
    expect(voiceLed).toEqual(LESSONS.map((l) => l.id).filter((id) => !TOUR.includes(id)))
    expect(nextTheoryAfter('t-intervals', old.theory)?.id).toBe('t-harmonics')
    expect(nextLessonAfter('show-festival', {})?.id).toBe('meet-guitar')
  })
})

describe('text', () => {
  const spokenLines = (x: unknown): string[] => (typeof x === 'string' ? [x] : Array.isArray(x) ? x.flatMap(spokenLines) : x && typeof x === 'object' ? Object.values(x).flatMap(spokenLines) : [])
  const r = rng(21)
  const everything = [
    ...STAGES.flatMap((s) => [s.name, s.objective, ...s.lessons.flatMap((l) => [l.title, l.summary, ...l.steps.flatMap((p) => spokenLines('chart' in p ? [p.title, p.text] : p))])]),
    ...THEMES.flatMap((t) => [t.name, t.objective, ...t.lessons.flatMap((l) => [l.title, l.summary, ...spokenLines(l.cards), ...Object.values(l.questions).flatMap((f) => Array.from({ length: 20 }, () => spokenLines(f(r))).flat())])]),
    ...EXERCISES.flatMap((e) => [e.name, e.summary, e.tip]),
  ]
  it('sem travessão, seta, ponto no meio da linha nem palavra gritada', () => {
    for (const t of everything) {
      expect(t).not.toMatch(/[—–·•→←⇒]/)
      // Graus em algarismo romano são a única palavra toda em maiúsculas.
      expect(t.match(/\p{Lu}{3,}/gu)?.filter((w) => !/^[IV]+$/.test(w)) ?? [], t).toEqual([])
    }
  })
})

describe('acordes escritos a partir da escala', () => {
  const tails: ChordTail[] = ['', 'm', '7', 'maj7', 'm7', 'm7♭5']
  it('têm as mesmas notas que o leitor de cifras entende', () => {
    for (const k of ['C', 'G', 'D', 'A', 'E', 'F', 'B♭', 'E♭', 'F♯']) for (const x of tails) expect(spellChord(k, x).map(pitch), k + x).toEqual(chordTones(parseChordName(k + x)!))
  })
  it('sétimas do campo só usam notas do tom', () => {
    for (const k of ['C', 'G', 'E♭', 'A']) {
      const s = spellScale(k, 'major')
      s.forEach((n, i) => expect(s, `${k} ${n}${SEVENTHS[i]}`).toEqual(expect.arrayContaining(spellChord(n, SEVENTHS[i]))))
    }
    expect(dominantOf('C')).toBe('G7')
    expect(chordOffsets('7')).toEqual([0, 4, 7, 10])
  })
})

describe('perguntas novas, conferidas por outro caminho', () => {
  const manyTimes = (id: string, k: string, f: (q: Question) => void) => {
    const r = rng(13)
    const make = THEORY.find((l) => l.id === id)!.questions[k]
    for (let i = 0; i < 200; i++) f(make(r))
  }
  const notes = (chord: string) => chordTones(parseChordName(chord)!)
  const answerOf = (q: Question) => (q.t === 'choice' ? q.options[q.answer] : '')
  const wrong = (q: Question) => (q.t === 'choice' ? q.options.filter((_, i) => i !== q.answer) : [])

  it('duas opções nunca são o mesmo acorde ou a mesma nota com outro nome', () => {
    const r = rng(17)
    for (const l of THEORY) for (const [k, make] of Object.entries(l.questions)) for (let i = 0; i < 80; i++) {
      const q = make(r)
      if (q.t !== 'choice' || !q.options.every((o) => parseChordName(o))) continue
      expect(new Set(q.options.map((o) => JSON.stringify(parseChordName(o)))).size, `${l.id}#${k} ${q.options}`).toBe(q.options.length)
    }
  })
  it('dominante: a certa tem o trítono que se fecha na tônica, as erradas não', () => {
    const pull = (chord: string, t: number) => notes(chord).includes(mod12(t - 1)) && notes(chord).includes(mod12(t + 5)) && parseChordName(chord)!.quality === '7'
    manyTimes('t-tension', 'dominant', (q) => {
      const t = pitch(/para (\S+)\?/.exec(q.question)![1])
      expect(pull(answerOf(q), t)).toBe(true)
      for (const e of wrong(q)) expect(pull(e, t), `${q.question} ${e}`).toBe(false)
    })
    manyTimes('t-tension', 'resolve', (q) => {
      const v = q.question.split(' ')[0]
      expect(pull(v, pitch(answerOf(q)))).toBe(true)
      for (const e of wrong(q)) expect(pull(v, pitch(e))).toBe(false)
    })
  })
  it('trítono: as duas notas pedidas estão no acorde, a 6 semitons', () => manyTimes('t-tension', 'tritone', (q) => {
    if (q.t !== 'keyboard') throw new Error('type')
    expect(mod12(q.target[1] - q.target[0])).toBe(6)
    for (const p of q.target) expect(notes(/em (\S+)$/.exec(q.question)![1])).toContain(p)
  }))
  it('emprestado: só a certa está fora do tom maior e dentro do menor', () => manyTimes('t-borrowed', 'borrowed', (q) => {
    const k = /para uma música em (\S+) maior/.exec(q.question)![1]
    const major = spellScale(k, 'major').map(pitch)
    const minor = spellScale(k, 'minor').map(pitch)
    expect(notes(answerOf(q)).every((n) => minor.includes(n))).toBe(true)
    expect(notes(answerOf(q)).every((n) => major.includes(n))).toBe(false)
    for (const e of wrong(q)) expect(notes(e).every((n) => major.includes(n)), e).toBe(true)
  }))
  it('nota de fora: existe uma só', () => manyTimes('t-secondary', 'outside-note', (q) => {
    const [, chord, k] = /de (\S+) não pertence a (\S+) maior/.exec(q.question)!
    const key = spellScale(k, 'major').map(pitch)
    expect(q.t === 'keyboard' && q.target).toEqual(notes(chord).filter((n) => !key.includes(n)))
    expect(q.t === 'keyboard' && q.target.length).toBe(1)
  }))
  it('família: a certa divide duas notas com a representante, as erradas são de outra', () => manyTimes('t-progressions', 'family', (q) => {
    const k = /Em (\S+) maior/.exec(q.question)![1]
    const f = harmonicField(k)
    const owner = q.question.includes('casa') ? [0, 5] : q.question.includes('passeio') ? [1, 3] : [4]
    expect(owner.map((i) => f[i])).toContain(answerOf(q))
    for (const e of wrong(q)) expect(owner.map((i) => f[i])).not.toContain(e)
  }))
  it('harmônico: a certa é múltiplo inteiro e as erradas não', () => manyTimes('t-harmonics', 'multiple', (q) => {
    const f = Number(/de (\d+) Hz/.exec(q.question)![1])
    expect(parseFloat(answerOf(q)) % f).toBe(0)
    for (const e of wrong(q)) expect(parseFloat(e) % f).not.toBe(0)
  }))
  it('repetir de ouvido: o que toca é o que se pede', () => {
    manyTimes('t-hear-leaps', 'imitate', (q) => expect(q.t === 'keyboard' && q.listen!.map(([m]) => mod12(m))).toEqual(q.t === 'keyboard' && q.target))
    manyTimes('t-hear-chords', 'bass', (q) => expect(q.t === 'keyboard' && q.listen!.map(([m]) => mod12(m))).toEqual(q.t === 'keyboard' && q.target))
  })
  it('compasso: as figuras oferecidas sempre fecham a conta', () => {
    for (const id of ['t-triplets', 't-odd-meters']) manyTimes(id, 'complete', (q) => {
      if (q.t !== 'bar') throw new Error('type')
      expect(((q.target - q.filled.reduce((a, b) => a + b, 0)) * 4) % 1).toBe(0)
    })
  })
})

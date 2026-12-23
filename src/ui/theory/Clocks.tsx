import { useState } from 'react'
import { t } from '../../i18n'
import * as say from '../../i18n/say'
import { sequence, soundNotes, player, type Script } from '../../audio/theory-sounds'
import type { Demo } from '../../data/theory'
import { accidentals, chordOffsets, FIFTHS, FLATS, mod12, pitch, SCALES, scalePitches, SHARPS, spellChord, spellScale, type ChordTail, type ScaleId } from '../../music/scales'
import { Clock } from '../Clock'
import { Glyph } from '../Glyph'
import { Choices, toMarks, PlayButton, useTurn, useSnippet, type DemoProps } from './parts'
import { tone, playTrack, playNote, usePlayingId, useNowPlaying } from './playback'

type Of<T extends Demo['t']> = DemoProps<Extract<Demo, { t: T }>>
/** How to spell the root after turning: major prefers flats, minor prefers sharps where they are more common. */
const MINOR = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B']
const isMinor = (id: ScaleId) => mod12(scalePitches(0, id)[2]) === 3 || id === 'penta-minor' || id === 'blues'
/** A root between E and E flat, in the middle region of the guitar. */
const lowPitch = (p: number) => 52 + mod12(p - 4)
const run = (root: number, id: ScaleId) => {
  let m = root
  return [[m], ...SCALES[id].steps.map((s) => [(m += s)])]
}
/** The scale going up over a held root and fifth: that ground is what gives each mode its color. */
export function scaleOverRoot(id: string, tonic: number, scale: ScaleId, ground = true): Script {
  const m = lowPitch(tonic)
  const voice = tone.current
  const r = sequence(id, { name: '', clip: run(m, scale), step: 0.3 }, voice)
  // In Locrian the fifth is diminished: the ground is the root alone.
  const base = SCALES[scale].steps.length === 7 && scalePitches(0, scale)[4] !== 7 ? [m - 12] : [m - 12, m - 5]
  return ground ? { ...r, sounds: [{ at: 0, play: (at, tap) => soundNotes(base, voice, at, tap(voice), { dur: r.duration, vel: 0.5 }) }, ...r.sounds] } : r
}

export function ClockDemo({ d, id, snippets }: Of<'clock'>) {
  const { snippet, playing } = useSnippet(id, snippets)
  const loose = useNowPlaying()
  const drawing = playing && snippet?.draws
  const path = drawing ? snippet.clip.slice(0, playing.i + 1).map((g) => mod12(g[0])) : d.start ? d.notes : []
  return <Clock marks={drawing ? toMarks(path, path[0]) : toMarks(d.notes, d.notes[0])} path={path} closed={!drawing} draw={!drawing} lit={playing?.notes ?? loose?.notes} onSound={playNote} label={t.theoryUi.clock.marked} />
}

/** The ruler of the scale: its notes with the size of each step between them. */
export function Ruler({ root, id, lit = [], end }: { root: string; id: ScaleId; lit?: number[]; end?: boolean }) {
  const names = spellScale(root, id)
  const on = new Set(lit.map(mod12))
  return (
    <div className="steps" aria-label={t.theoryUi.clock.ruler(names, SCALES[id].steps)} role="img">
      {names.map((n, i) => (
        <span key={i} style={{ flexGrow: SCALES[id].steps[i] }}><b className={on.has(pitch(n)) && !(end && i === 0) ? 'on' : ''}>{n}</b><i className={SCALES[id].steps[i] === 1 ? 'short' : ''}>{SCALES[id].steps[i]}</i></span>
      ))}
      <span className="end"><b className={end ? 'on' : ''}>{names[0]}</b></span>
    </div>
  )
}

export function ScaleSteps({ d, id, snippets }: Of<'steps'>) {
  const x = t.theoryUi.clock
  const list = d.compare ?? [d.scale]
  const [which, setWhich] = useState<ScaleId>(d.scale)
  const [turn, turnBy] = useTurn()
  const { snippet, playing } = useSnippet(id, snippets)
  const mine = `${id}:steps`
  const climbing = usePlayingId(mine)
  // A snippet is in the key of the card: while it plays, the drawing goes back there.
  const g = playing ? turn - mod12(turn) : turn
  const scale = (playing && snippet?.scale) || which
  const p = mod12(pitch(d.tonic) + g)
  const root = mod12(g) === 0 ? d.tonic : (isMinor(scale) ? MINOR : FLATS)[p]
  const pcs = scalePitches(p, scale)
  const lit = (playing ?? climbing)?.notes ?? []
  const play = (e: ScaleId, tonicPitch: number) => player.play(scaleOverRoot(mine, tonicPitch, e, !!d.compare))
  const turnCard = (n: number) => { turnBy(n); play(which, p + n) }
  return (
    <>
      {d.compare && <Choices label={t.theoryUi.lab.scale} names={list.map((e) => t.music.scales[e].name)} current={list.indexOf(scale)} onChoose={(i) => { setWhich(list[i]); play(list[i], p) }} />}
      <Clock marks={toMarks(pcs, p)} path={pcs} turn={g} draw lit={lit} onSound={playNote} label={x.scale} />
      <Ruler root={root} id={scale} lit={lit} end={climbing?.i === pcs.length} />
      {d.mood && <p className="line">{t.music.scales[scale].mood}</p>}
      <div className="row center">
        <button type="button" className="round" onClick={() => turnCard(-1)} aria-label={x.turnBack}><Glyph name="minus" /></button>
        <PlayButton id={mine} act={() => (climbing ? player.stop() : play(which, p))}>{t.theoryUi.scaleOf(root, t.music.scales[scale].name)}</PlayButton>
        <button type="button" className="round" onClick={() => turnCard(1)} aria-label={x.turnForward}><Glyph name="plus" /></button>
      </div>
    </>
  )
}

/** Choose where to start and how far to go. The hand counts one by one and passes through 12. */
export function ClockSum({ d, id }: Of<'sum'>) {
  const x = t.theoryUi.sum
  const [from, setFrom] = useState(d.from)
  const [n, setN] = useState(d.advance)
  const mine = `${id}:sum`
  const playing = usePlayingId(mine)
  const arrival = mod12(from + n)
  const steps = playing && playing.i >= 0 ? Math.min(n, playing.i) : null
  const walk = (a: number, q: number) => player.play(sequence(mine, { name: '', clip: [...Array.from({ length: q + 1 }, (_, i) => [60 + a + i]), [], [60 + a], [60 + a + q], [60 + a, 60 + a + q]], step: 0.24 }, tone.current))
  return (
    <>
      <Clock marks={{ [arrival]: 'sel', [from]: 'given' }} lit={playing?.notes} onSound={playNote} onPick={(p) => { setFrom(p); walk(p, n) }} label={x.pick} />
      <p className="reading" aria-live="polite">
        <strong>{steps !== null && steps < n ? x.walking(from, steps, mod12(from + steps)) : x.total(from, n, arrival)}</strong>
        <span>{x.fromTo(SHARPS[from], SHARPS[arrival], t.music.intervals[n])}</span>
      </p>
      <label className="slip">{x.walk(n)}<input type="range" min={1} max={12} value={n} onChange={(e) => { setN(+e.target.value); playNote(60 + from + +e.target.value) }} /></label>
      <PlayButton id={mine} act={() => (playing ? player.stop() : walk(from, n))}>{x.go}</PlayButton>
    </>
  )
}

export function Intervals({ id }: DemoProps<unknown>) {
  const x = t.theoryUi.intervals
  const { intervals } = t.music
  const [n, setN] = useState(7)
  const mine = `${id}:interval`
  const playing = usePlayingId(mine)
  const play = (k: number) => { setN(k); player.play(sequence(mine, { name: '', clip: [[52], [52 + k], [52, 52 + k], []], step: 0.5 }, tone.current)) }
  // The count starts at E, the lowest string of the guitar.
  return (
    <div className="side-by-side">
      <Clock marks={{ 4: 'given', [mod12(4 + n)]: n === 12 ? 'given' : 'sel' }} path={n === 12 ? [] : [4, mod12(4 + n)]} closed={false} draw lit={playing?.notes} onSound={playNote} label={x.fromE} />
      <div className="intervals">
        <p className="reading"><strong>{intervals[n]}</strong><span>{x.character[n]}</span></p>
        <div className="intervals-list" role="group" aria-label={x.list}>
          {intervals.slice(1).map((name, i) => <button key={name} type="button" aria-pressed={n === i + 1} onClick={() => play(i + 1)}><b>{i + 1}</b><span>{name}</span></button>)}
        </div>
      </div>
    </div>
  )
}

const MODE_ID: ScaleId[] = ['major', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'minor', 'locrian']
/** The notes stay where they are. The home note moves, and the recipe goes around with it. */
export function HomeNote({ d, id }: Of<'home'>) {
  const x = t.theoryUi.home
  const [k, setK] = useState(0)
  const mine = `${id}:home`
  const playing = usePlayingId(mine)
  const notes = spellScale(d.tonic, d.scale)
  const pcs = notes.map(pitch)
  const degree = d.degrees[k]
  const { steps } = SCALES[d.scale]
  const seek = (i: number) => { setK(i); player.play(scaleOverRoot(mine, pcs[d.degrees[i]], MODE_ID[d.degrees[i]])) }
  const pair = d.degrees.length === 2
  return (
    <>
      <Choices label={x.label} names={d.degrees.map((g) => (pair ? x.on(notes[g]) : t.theoryUi.modeOf(notes[g], g)))} current={k} onChoose={seek} />
      <Clock marks={toMarks(pcs, pcs[degree])} path={pcs} draw lit={playing?.notes} onSound={playNote} label={x.clock(d.tonic, notes[degree])} />
      <div className="recipe" role="img" aria-label={t.theoryUi.clock.steps([...steps.slice(degree), ...steps.slice(0, degree)])}>
        {steps.map((p, i) => <span key={i} className={p === 1 ? 'short' : ''} style={{ transform: `translateX(${mod7(i - degree) * 100}%)` }}><b>{p}</b></span>)}
      </div>
      <p className="line">{pair ? (degree ? t.theoryUi.minor(notes[degree]) : t.theoryUi.major(notes[degree])) : t.theoryUi.modeOf(notes[degree], degree)}: {[...notes.slice(degree), ...notes.slice(0, degree)].join(' ')}</p>
      <div className="row center">
        <PlayButton id={mine} act={() => (playing ? player.stop() : seek(k))}>{x.hear}</PlayButton>
        <button type="button" className="btn" onClick={() => seek((k + 1) % d.degrees.length)}><Glyph name="rotate" size={20} /> {pair ? x.move : x.turn}</button>
      </div>
    </>
  )
}
const mod7 = (n: number) => ((n % 7) + 7) % 7

const inFifths = (p: number) => mod12(p * 7)
const KEY = Array.from({ length: 12 }, (_, p) => FIFTHS.slice(1).find((k) => pitch(k) === p)!)
export function Fifths({ id }: DemoProps<unknown>) {
  const x = t.theoryUi.fifths
  const [p, setP] = useState(0)
  const mine = `${id}:fifths`
  const playing = usePlayingId(mine)
  const key = KEY[p]
  const scale = spellScale(key, 'major')
  const n = accidentals(key)
  const seek = (to: number) => { setP(to); const m = lowPitch(to); player.play(sequence(mine, { name: '', clip: [[m - 12, m, m + 4, m + 7], [], ...run(m, 'major')], step: 0.24 }, tone.current)) }
  // In the order of the circle, the seven notes of the key are neighbors.
  const slice = Array.from({ length: 7 }, (_, i) => mod12(p + 7 * (i - 1)))
  return (
    <>
      <div className="fifths">
        <Clock order={inFifths} names={(pc) => KEY[pc]} marks={toMarks(slice, p)} path={slice} closed={false} draw lit={playing?.notes} onSound={() => {}} onPick={seek} label={x.clock} />
      </div>
      <p className="reading" aria-live="polite"><strong>{x.signature(key, n)}</strong><span className="accidentals">{scale.map((note) => <b key={note} className={note.length > 1 ? 'on' : ''}>{note}</b>)}</span></p>
      <div className="row center">
        <button type="button" className="btn btn-line" onClick={() => seek(mod12(p - 7))}>{x.left}</button>
        <button type="button" className="btn btn-line" onClick={() => (playing ? player.stop() : seek(p))} aria-label={t.theoryUi.hear(t.theoryUi.major(key))}><Glyph name={playing ? 'stop' : 'play'} size={18} /></button>
        <button type="button" className="btn btn-line" onClick={() => seek(mod12(p + 7))}>{x.right}</button>
      </div>
    </>
  )
}

/** A riff of three power chords, in the key the person turns to. */
const RIFF_ROOTS = [0, 5, 7]
const RIFF = [0, 5, 7, -1, 0, 5, 7, 5]
export function Transpose({ id }: DemoProps<unknown>) {
  const [turn, turnBy] = useTurn()
  const text = t.theoryUi.transpose
  const mine = `${id}:transpose`
  const playing = usePlayingId(mine)
  const s = mod12(turn)
  const play = (g: number) => {
    const r = lowPitch(g) - 12
    player.play(sequence(mine, { name: '', clip: RIFF.map((x) => (x < 0 ? [] : [r + x, r + x + 7, r + x + 12])), step: 0.44, voice: 'crunch', drums: 'rock' }, 'crunch'))
  }
  const turnCard = (n: number) => { turnBy(n); play(turn + n) }
  const pcs = RIFF_ROOTS.map((x) => mod12(x + s))
  const now = playing && playing.i >= 0 ? mod12(playing.notes[0]) : null
  return (
    <>
      <Clock marks={toMarks(pcs, pcs[0])} path={pcs} turn={turn} lit={now === null ? [] : [60 + now]} onSound={playNote} label={text.clock} />
      <div className="sum-tones" aria-live="polite">
        {RIFF_ROOTS.map((x) => <span key={x} className={now === mod12(x + s) ? 'on' : ''}><small>{FLATS[x]}</small><i>+{s}</i><strong>{FLATS[mod12(x + s)]}</strong></span>)}
      </div>
      <div className="row center">
        <button type="button" className="btn btn-line" onClick={() => turnCard(-1)}>{text.down}</button>
        <PlayButton id={mine} act={() => (playing ? player.stop() : play(turn))}>{text.play}</PlayButton>
        <button type="button" className="btn btn-line" onClick={() => turnCard(1)}>{text.up}</button>
      </div>
      <p className="muted">{s === 0 ? text.original : text.capo(s, pcs.map((p) => FLATS[p]).join(' '))}</p>
    </>
  )
}

/** Augmented raises the fifth: the letter is the same, one half step up. */
const spelling = (root: string, tail: ChordTail | '+') => {
  if (tail !== '+') return spellChord(root, tail)
  const [a, b, c] = spellChord(root, '')
  return [a, b, c.endsWith('♭') ? c.slice(0, -1) : `${c}♯`]
}
const distances = (tail: ChordTail | '+') => (tail === '+' ? [0, 4, 8] : chordOffsets(tail))
export function ThirdStack({ d, id }: Of<'stack'>) {
  const [k, setK] = useState(0)
  const [turn, turnBy] = useTurn()
  const text = t.theoryUi.stack
  const mine = `${id}:stack`
  const playing = usePlayingId(mine)
  const o = d.options[k]
  const root = FLATS[mod12(turn)]
  const pitches = distances(o.tail)
  const names = spelling(root, o.tail)
  const play = (i: number, g: number) => {
    const m = lowPitch(g) + (mod12(g - 4) > 7 ? 0 : 12)
    const c = distances(d.options[i].tail).map((x) => m + x)
    player.play(sequence(mine, { name: '', clip: [c, [], ...c.map((x) => [x]), c, []], step: 0.36 }, tone.current))
  }
  const turnCard = (n: number) => { turnBy(n); play(k, turn + n) }
  const pcs = pitches.map((x) => mod12(x + turn))
  const on = new Set((playing?.notes ?? []).map(mod12))
  return (
    <>
      <Choices label={text.chord} names={d.options.map((x) => x.name)} current={k} onChoose={(i) => { setK(i); play(i, turn) }} />
      <div className="side-by-side">
        <Clock marks={toMarks(pcs, pcs[0])} path={pcs} turn={turn} draw lit={playing && playing.notes.length === 1 ? playing.notes : []} onSound={playNote} label={`${o.name}: ${names.join(' ')}`} />
        <div className="stack" role="img" aria-label={text.label(names)}>
          {names.map((n, i) => (
            <div key={i} className={`stack-note ${on.has(pcs[i]) ? 'on' : ''}`} style={{ bottom: `${(pitches[i] / 12) * 100}%` }}>
              <b>{n}</b>
            </div>
          ))}
          {pitches.slice(1).map((a, i) => <span key={i} className={a - pitches[i] === 3 ? 'three' : 'four'} style={{ bottom: `${(pitches[i] / 12) * 100}%`, height: `${((a - pitches[i]) / 12) * 100}%` }}>{a - pitches[i]}</span>)}
        </div>
      </div>
      <p className="reading" aria-live="polite"><strong>{names.join(' ')}</strong><span>{o.line}</span></p>
      <div className="row center">
        <button type="button" className="round" onClick={() => turnCard(-1)} aria-label={t.theoryUi.clock.turnBack}><Glyph name="minus" /></button>
        <PlayButton id={mine} act={() => (playing ? player.stop() : play(k, turn))}>{text.hearIn(root)}</PlayButton>
        <button type="button" className="round" onClick={() => turnCard(1)} aria-label={t.theoryUi.clock.turnForward}><Glyph name="plus" /></button>
      </div>
    </>
  )
}

/** The chord symbol of each inversion, from the root at the bottom to the fifth. */
const FORMS = ['C', 'C/E', 'C/G']
const TRIAD = [{ n: 'C', m: 60 }, { n: 'E', m: 64 }, { n: 'G', m: 67 }]
/** Take the bottom note and put it on top. The triangle does not move. */
export function Inversion({ id }: DemoProps<unknown>) {
  const [k, setK] = useState(0)
  const text = t.theoryUi.inversion
  const mine = `${id}:inversion`
  const playing = usePlayingId(mine)
  const from = (i: number) => TRIAD.map((x, j) => x.m + (j < i ? 12 : 0)).sort((a, b) => a - b)
  const seek = (i: number) => { setK(i); const c = from(i); playTrack(mine, { name: '', clip: [c, [], ...c.map((x) => [x]), c, []], step: 0.36 }) }
  const change = (i: number) => { player.stop(); seek(i) }
  const on = new Set(playing?.notes ?? [])
  const bass = mod12(TRIAD[k].m)
  return (
    <>
      <Choices label={text.label} names={text.forms.map((x) => x.name)} current={k} onChoose={change} />
      <div className="side-by-side">
        <Clock marks={toMarks([0, 4, 7], bass)} path={[0, 4, 7]} lit={playing && playing.notes.length === 1 ? playing.notes : []} onSound={playNote} label={text.clock} />
        <div className="stack open" role="img" aria-label={text.upwards(from(k).map((m) => SHARPS[mod12(m)]))}>
          {TRIAD.map((x, j) => {
            const m = x.m + (j < k ? 12 : 0)
            return <div key={x.n} className={`stack-note ${on.has(m) ? 'on' : ''} ${j === k ? 'bass' : ''}`} style={{ bottom: `${((m - 60) / 17) * 100}%` }}><b>{x.n}</b>{j === k && <small>{text.bass}</small>}</div>
          })}
        </div>
      </div>
      <p className="reading" aria-live="polite"><strong>{say.chord(FORMS[k])}</strong><span>{text.forms[k].line}</span></p>
      <div className="row center">
        <PlayButton id={mine} act={() => seek(k)}>{t.common.listen}</PlayButton>
        <button type="button" className="btn" onClick={() => change((k + 1) % 3)}><Glyph name={k === 2 ? 'repeat' : 'up'} size={20} /> {k === 2 ? text.restart : text.lift}</button>
      </div>
    </>
  )
}

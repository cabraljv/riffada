import { Formula } from './Formula'
import { useEffect, useRef, useState } from 'react'
import { engine } from '../../audio/engine'
import { Metronome } from '../../audio/metronome'
import { drums, clap, soundNotes, player, type Script, type Sound } from '../../audio/theory-sounds'
import { NOTE_VALUES } from '../../data/theory'
import { frac } from '../../data/theory/helpers'
import { t } from '../../i18n'
import { NoteValue } from '../NoteValue'
import { Glyph } from '../Glyph'
import { Choices, PlayButton, type DemoProps } from './parts'
import { toggle, useNeedle, useMotion, usePlayingId, useNowPlaying } from './playback'

const BEAT = 0.6
const click = (n: number, dur = BEAT, bar = 4): Sound[] => Array.from({ length: n }, (_, i) => ({ at: i * dur, play: (at) => engine.click(at, i % bar === 0) }))

/** One bar per row, cut in half each time. Playing a row shows how many fit. */
export function NoteValues({ id }: DemoProps<unknown>) {
  const playing = useNowPlaying()
  const needle = useNeedleOf(NOTE_VALUES.map((_, i) => `${id}:value:${i}`), 4 * BEAT)
  return (
    <ul className="slices">
      {NOTE_VALUES.map((f, k) => {
        const mine = `${id}:value:${k}`
        const on = playing?.id === mine
        const n = 4 / f.beats
        const name = t.music.noteValues[f.id].one
        const beats = t.theoryUi.values.beats(frac(f.beats), f.beats)
        const act = (): Script => ({
          id: mine, loops: true, duration: 4 * BEAT, cues: Array.from({ length: n }, (_, i) => ({ at: i * f.beats * BEAT, notes: [] })),
          sounds: [...click(4), ...Array.from({ length: n }, (_, i): Sound => ({ at: i * f.beats * BEAT, play: (at, tap) => soundNotes([i ? 52 : 57], 'crunch', at, tap('crunch'), { dur: f.beats * BEAT * 0.9, vel: 0.7 }) }))],
        })
        return (
          <li key={f.id} className={on ? 'on' : ''}>
            <button type="button" onClick={() => toggle(mine, act)} aria-pressed={on} aria-label={t.theoryUi.values.hear(name, beats)}>
              <NoteValue beats={f.beats} size={46} /><span><strong>{name}</strong><small>{beats}</small></span><Glyph name={on ? 'stop' : 'play'} size={18} />
            </button>
            <div className="slice-line" aria-hidden>
              {Array.from({ length: n }, (_, i) => <i key={i} className={on && playing.i === i ? 'on' : ''} />)}
              {on && <span ref={needle} className="needle" />}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
function useNeedleOf(ids: string[], duration: number) {
  const current = useNowPlaying()?.id
  return useNeedle(current && ids.includes(current) ? current : '', duration) as React.RefObject<HTMLSpanElement>
}

const DOTTABLE = [2, 1, 0.5]
/** Turn on the dot and watch the half snap onto the end of the note. */
export function Dotted({ id }: DemoProps<unknown>) {
  const x = t.theoryUi.dotted
  const [k, setK] = useState(0)
  const [dot, setDot] = useState(true)
  const mine = `${id}:dot`
  const playing = usePlayingId(mine)
  const needle = useNeedle(mine, 4 * BEAT) as React.RefObject<HTMLSpanElement>
  const plain = DOTTABLE[k]
  const worth = dot ? plain * 1.5 : plain
  const hear = (i: number, p: boolean) => {
    const v = DOTTABLE[i] * (p ? 1.5 : 1)
    player.play({ id: mine, duration: 4 * BEAT, loops: true, cues: [{ at: 0, notes: [57] }, { at: v * BEAT, notes: [] }], sounds: [...click(4), { at: 0, play: (at, tap) => soundNotes([45, 52, 57], 'crunch', at, tap('crunch'), { dur: v * BEAT - 0.06, vel: 0.8 }) }] })
  }
  return (
    <div className="dotted">
      <Choices label={x.label} names={x.names} current={k} onChoose={(i) => { setK(i); hear(i, dot) }} />
      <div className="dotted-value"><NoteValue beats={plain} dot={dot} size={130} />
        <button type="button" className="btn" aria-pressed={dot} onClick={() => { setDot(!dot); hear(k, !dot) }}>{dot ? x.remove : x.add}</button>
      </div>
      <div className="dotted-ruler" role="img" aria-label={x.ruler(frac(plain), dot ? frac(plain / 2) : null)}>
        <span className={`dotted-bar ${playing?.i === 0 ? 'on' : ''}`} style={{ width: `${(plain / 4) * 100}%` }}>{frac(plain)}</span>
        <span className={`dotted-bar half ${dot ? 'placed' : ''} ${playing?.i === 0 ? 'on' : ''}`} style={{ left: `${(plain / 4) * 100}%`, width: `${(plain / 8) * 100}%` }}>{frac(plain / 2)}</span>
        {[1, 2, 3].map((n) => <i key={n} style={{ left: `${n * 25}%` }} />)}
        {playing && <span ref={needle} className="needle" />}
      </div>
      <p className="reading"><strong>{x.worth(dot ? `${frac(plain)} + ${frac(plain / 2)} = ${frac(worth)}` : frac(plain), worth)}</strong></p>
      <PlayButton id={mine} act={() => (playing ? player.stop() : hear(k, dot))}>{x.hear}</PlayButton>
    </div>
  )
}

/** How long each echo waits, in beats: in time and out of time. */
const DELAYS = [0.75, 0.62]
/** The bpm in your hand: the pendulum speeds up and the milliseconds shrink. */
export function Tempo({ id }: DemoProps<unknown>) {
  const x = t.theoryUi.tempo
  const [bpm, setBpm] = useState(120)
  const [on, setOn] = useState(false)
  const moves = useMotion()
  const stem = useRef<HTMLDivElement>(null)
  const light = useRef<HTMLDivElement>(null)
  const m = useRef<Metronome>(null)
  const side = useRef(1)
  m.current ??= new Metronome(bpm, 4, (b) => {
    if (b < 0) return
    side.current *= -1
    const dur = `${60 / m.current!.bpm}s`
    if (stem.current) Object.assign(stem.current.style, { transitionDuration: dur, transform: `rotate(${side.current * 24}deg)` })
    light.current?.querySelectorAll('i').forEach((el, i) => el.classList.toggle('on', i === b))
  })
  useEffect(() => { m.current!.bpm = bpm }, [bpm])
  useEffect(() => {
    if (!on) return
    const it = m.current!
    player.stop()
    it.start()
    return () => it.stop()
  }, [on])
  const playing = useNowPlaying()
  // Only one sound at a time: starting a snippet stops the metronome.
  useEffect(() => { if (playing) setOn(false) }, [playing])
  const beatMs = 60000 / bpm
  const echo = (k: number) => toggle(`${id}:echo:${k}`, () => {
    const b = 60 / bpm
    const sentence = [52, 55, 57, 59]
    return {
      id: `${id}:echo:${k}`, duration: b * 8, cues: [],
      sounds: [...drums('rock', b * 8, b), ...sentence.flatMap((n, i) => [0, 1, 2, 3].map((e): Sound => ({ at: (i * 2 + e * DELAYS[k]) * b, play: (at, tap) => soundNotes([n], 'clean', at, tap('clean'), { dur: b * 0.6, vel: 0.95 * 0.6 ** e }) })))],
    }
  })
  const lengths = [beatMs, beatMs / 2, beatMs / 4]
  return (
    <div className="tempo">
      <div className="tempo-top">
        <div className={`pendulum ${moves ? '' : 'still'}`} aria-hidden><div ref={stem}><i style={{ bottom: `${30 + ((220 - bpm) / 180) * 50}%` }} /></div></div>
        <div>
          <p className="reading"><strong><Formula tex={String.raw`\frac{${x.minute}}{${bpm}} = \dest{${Math.round(beatMs)}}\,\text{ ms}`} /></strong></p>
          <div ref={light} className="lights" aria-hidden>{[0, 1, 2, 3].map((i) => <i key={i} />)}</div>
        </div>
      </div>
      <label className="slip">{x.bpm(bpm)}<input type="range" min={40} max={220} step={5} value={bpm} onChange={(e) => setBpm(+e.target.value)} /></label>
      <ul className="lengths">{lengths.map((ms, i) => <li key={i}><span>{x.lengths[i]}</span><i style={{ transform: `scaleX(${ms / 1500})` }} /><b>{Math.round(ms)} ms</b></li>)}</ul>
      <div className="tracks">
        <button type="button" className="btn track" aria-pressed={on} onClick={() => setOn(!on)}><Glyph name={on ? 'stop' : 'play'} size={18} /> {x.metronome}</button>
        {DELAYS.map((d, k) => <PlayButton key={d} id={`${id}:echo:${k}`} act={() => echo(k)}>{x.echoes[k]}</PlayButton>)}
      </div>
      <p className="muted">{x.delay(Math.round(beatMs * 0.75))}</p>
    </div>
  )
}

const EIGHTHS = [0, 1, 2, 3, 4, 5, 6, 7]
/** In which eighth notes each part plays. The names are also the classes that color the rows. */
const LINES: ['hihat' | 'snare' | 'kick' | 'claps', readonly number[]][] = [['hihat', EIGHTHS], ['snare', [2, 6]], ['kick', [0, 4, 5]]]
/** Where the crowd claps: on 1 and 3, or on 2 and 4. */
const CROWD: readonly number[][] = [[0, 4], [2, 6]]
const EIGHTH = 0.26
/** The beat as a grid. You can hear the claps in both places and clap your own. */
export function Claps({ id }: DemoProps<unknown>) {
  const x = t.theoryUi.claps
  const [k, setK] = useState(1)
  const [myClaps, setMyClaps] = useState<number[]>([])
  const [line, setLine] = useState('')
  const mine = `${id}:claps`
  const playing = usePlayingId(mine)
  const needle = useNeedle(mine, 8 * EIGHTH) as React.RefObject<HTMLSpanElement>
  const hear = (i: number) => player.play({
    id: mine, loops: true, duration: 8 * EIGHTH, cues: EIGHTHS.map((n) => ({ at: n * EIGHTH, notes: [] })),
    sounds: [...drums('rock', 8 * EIGHTH, 2 * EIGHTH), ...(CROWD[i] ?? []).map((n): Sound => ({ at: n * EIGHTH, play: clap }))],
  })
  const clapNow = () => {
    if (!playing) return hear(k)
    clap(engine.now)
    const p = player.position()
    if (p === null || p < 0) return
    const n = Math.round(p / EIGHTH)
    const error = Math.abs(p - n * EIGHTH)
    const eighth = n % 8
    setMyClaps((c) => [...c, eighth].slice(-4))
    setLine(x.landed(eighth, error > 0.09))
  }
  return (
    <div className="pick-stroke">
      <Choices label={x.crowd} names={x.options} current={k} onChoose={(i) => { setK(i); setMyClaps([]); hear(i) }} />
      <div className="grid" role="img" aria-label={x.grid(k < 2 ? x.options[k] : null)}>
        <div className="grid-line count-line"><span />{x.count.map((c, n) => <b key={n} className={playing?.i === n ? 'on' : ''}>{c}</b>)}</div>
        {[...LINES, ['claps', CROWD[k] ?? []] as (typeof LINES)[number]].map(([part, at]) => (
          <div key={part} className={`grid-line ${part}`}><span>{x[part]}</span>{EIGHTHS.map((n) => <i key={n} className={`${at.includes(n) ? 'has' : ''} ${at.includes(n) && playing?.i === n ? 'on' : ''}`} />)}</div>
        ))}
        <div className="grid-line mine"><span>{x.you}</span>{EIGHTHS.map((n) => <i key={n} className={myClaps.includes(n) ? (n === 2 || n === 6 ? 'has right' : 'has') : ''} />)}</div>
        {playing && <div className="grid-needle"><span ref={needle} className="needle" /></div>}
      </div>
      <button type="button" className="btn btn-big clap" onPointerDown={(e) => { e.preventDefault(); clapNow() }} onClick={(e) => { if (e.detail === 0) clapNow() }}>{x.clap}</button>
      <p className="line" role="status">{line || (playing ? x.now : x.begin)}</p>
      <PlayButton id={mine} act={() => (playing ? player.stop() : hear(k))}>{x.hear}</PlayButton>
    </div>
  )
}

const FRACTIONS = [[4, 4], [3, 4], [5, 4], [6, 8], [7, 8]]
/** On top, how many. Below, which note value. The wheel goes around once per bar. */
export function TimeSignature({ id }: DemoProps<unknown>) {
  const x = t.theoryUi.signature
  const [[n, d], set] = useState([5, 4])
  const value = t.music.noteValues[d === 4 ? 'quarter' : 'eighth']
  const mine = `${id}:signature`
  const playing = usePlayingId(mine)
  const hear = (a: number, b: number) => {
    const p = b === 4 ? 0.46 : 0.23
    player.play({
      id: mine, loops: true, duration: a * p, cues: Array.from({ length: a }, (_, i) => ({ at: i * p, notes: [] })),
      sounds: Array.from({ length: a }, (_, i): Sound[] => [
        { at: i * p, play: (at) => engine.drum('waltz', i ? 4 : 0, at) },
        { at: i * p, play: (at, tap) => soundNotes(i ? [40] : [40, 47, 52], 'metal', at, tap('metal'), { dur: p * 0.9, vel: i ? 0.55 : 0.85, muted: i > 0 }) },
      ]).flat(),
    })
  }
  const seek = (a: number, b: number) => { set([a, b]); hear(a, b) }
  return (
    <div className="signature">
      <Choices label={x.label} names={FRACTIONS.map((f) => f.join('/'))} current={FRACTIONS.findIndex(([a, b]) => a === n && b === d)} onChoose={(i) => seek(FRACTIONS[i][0], FRACTIONS[i][1])} />
      <div className="bar-wheel" role="img" aria-label={x.circle(n, value.many)}>
        {Array.from({ length: n }, (_, i) => {
          const a = (i / n) * Math.PI * 2
          return <span key={`${n}-${i}`} className={`${i ? '' : 'one'} ${playing?.i === i ? 'on' : ''}`} style={{ left: `${50 + Math.sin(a) * 42}%`, top: `${50 - Math.cos(a) * 42}%` }}><NoteValue beats={d === 4 ? 1 : 0.5} size={34} /><small>{i + 1}</small></span>
        })}
        <div className="signature-number"><button type="button" onClick={() => seek(n === 9 ? 2 : n + 1, d)} aria-label={x.howMany(n)}>{n}</button><button type="button" onClick={() => seek(n, d === 4 ? 8 : 4)} aria-label={x.which(value.one)}>{d}</button></div>
      </div>
      <p className="reading"><strong>{n} {value.many}</strong><span>{x.hint}</span></p>
      <PlayButton id={mine} act={() => (playing ? player.stop() : hear(n, d))}>{x.hear}</PlayButton>
    </div>
  )
}

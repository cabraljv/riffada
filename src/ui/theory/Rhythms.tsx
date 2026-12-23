import { Formula } from './Formula'
import { useEffect, useRef, useState } from 'react'
import { engine } from '../../audio/engine'
import { Metronome } from '../../audio/metronome'
import { drums, clap, soundNotes, player, type Script, type Sound } from '../../audio/theory-sounds'
import { NOTE_VALUES } from '../../data/theory'
import { frac } from '../../data/theory/helpers'
import { NoteValue } from '../NoteValue'
import { Glyph } from '../Glyph'
import { Choices, PlayButton, type DemoProps } from './parts'
import { toggle, useNeedle, useMotion, usePlayingId, useNowPlaying } from './playback'

const BEAT = 0.6
const click = (n: number, dur = BEAT, bar = 4): Sound[] => Array.from({ length: n }, (_, i) => ({ at: i * dur, play: (at) => engine.click(at, i % bar === 0) }))

/** Um compasso por linha, cortado cada vez no meio. Tocar uma linha mostra quantas cabem. */
export function NoteValues({ id }: DemoProps<unknown>) {
  const playing = useNowPlaying()
  const needle = useNeedleOf(NOTE_VALUES.map((_, i) => `${id}:value:${i}`), 4 * BEAT)
  return (
    <ul className="slices">
      {NOTE_VALUES.map((f, k) => {
        const mine = `${id}:value:${k}`
        const on = playing?.id === mine
        const n = 4 / f.beats
        const act = (): Script => ({
          id: mine, loops: true, duration: 4 * BEAT, cues: Array.from({ length: n }, (_, i) => ({ at: i * f.beats * BEAT, notes: [] })),
          sounds: [...click(4), ...Array.from({ length: n }, (_, i): Sound => ({ at: i * f.beats * BEAT, play: (at, tap) => soundNotes([i ? 52 : 57], 'crunch', at, tap('crunch'), { dur: f.beats * BEAT * 0.9, vel: 0.7 }) }))],
        })
        return (
          <li key={f.name} className={on ? 'on' : ''}>
            <button type="button" onClick={() => toggle(mine, act)} aria-pressed={on} aria-label={`Ouvir ${f.name}, ${frac(f.beats)} ${f.beats > 1 ? 'tempos' : 'tempo'}`}>
              <NoteValue beats={f.beats} size={46} /><span><strong>{f.name}</strong><small>{frac(f.beats)} {f.beats > 1 ? 'tempos' : 'tempo'}</small></span><Glyph name={on ? 'stop' : 'play'} size={18} />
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
const NAMES = ['Mínima', 'Semínima', 'Colcheia']
/** Ligue o ponto e veja a metade encaixar no fim da nota. */
export function Dotted({ id }: DemoProps<unknown>) {
  const [k, setK] = useState(0)
  const [dot, setDot] = useState(true)
  const mine = `${id}:dot`
  const playing = usePlayingId(mine)
  const needle = useNeedle(mine, 4 * BEAT) as React.RefObject<HTMLSpanElement>
  const t = DOTTABLE[k]
  const worth = dot ? t * 1.5 : t
  const hear = (i: number, p: boolean) => {
    const v = DOTTABLE[i] * (p ? 1.5 : 1)
    player.play({ id: mine, duration: 4 * BEAT, loops: true, cues: [{ at: 0, notes: [57] }, { at: v * BEAT, notes: [] }], sounds: [...click(4), { at: 0, play: (at, tap) => soundNotes([45, 52, 57], 'crunch', at, tap('crunch'), { dur: v * BEAT - 0.06, vel: 0.8 }) }] })
  }
  return (
    <div className="dotted">
      <Choices label="Figura" names={NAMES} current={k} onChoose={(i) => { setK(i); hear(i, dot) }} />
      <div className="dotted-value"><NoteValue beats={t} dot={dot} size={130} />
        <button type="button" className="btn" aria-pressed={dot} onClick={() => { setDot(!dot); hear(k, !dot) }}>{dot ? 'Tirar o ponto' : 'Pôr o ponto'}</button>
      </div>
      <div className="dotted-ruler" role="img" aria-label={`${frac(t)}${dot ? ` mais ${frac(t / 2)}` : ''} de 4 tempos`}>
        <span className={`dotted-bar ${playing?.i === 0 ? 'on' : ''}`} style={{ width: `${(t / 4) * 100}%` }}>{frac(t)}</span>
        <span className={`dotted-bar half ${dot ? 'placed' : ''} ${playing?.i === 0 ? 'on' : ''}`} style={{ left: `${(t / 4) * 100}%`, width: `${(t / 8) * 100}%` }}>{frac(t / 2)}</span>
        {[1, 2, 3].map((x) => <i key={x} style={{ left: `${x * 25}%` }} />)}
        {playing && <span ref={needle} className="needle" />}
      </div>
      <p className="reading"><strong>{dot ? `${frac(t)} + ${frac(t / 2)} = ${frac(worth)}` : frac(t)} {worth > 1 ? 'tempos' : 'de tempo'}</strong></p>
      <PlayButton id={mine} act={() => (playing ? player.stop() : hear(k, dot))}>Ouvir no compasso</PlayButton>
    </div>
  )
}

const DELAYS = [{ name: 'Eco no tempo', delay: 0.75 }, { name: 'Eco fora do tempo', delay: 0.62 }]
/** O bpm na mão: o pêndulo acelera, e os milissegundos encolhem. */
export function Tempo({ id }: DemoProps<unknown>) {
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
  // Só um som por vez: chamar um trecho para o metrônomo.
  useEffect(() => { if (playing) setOn(false) }, [playing])
  const beatMs = 60000 / bpm
  const echo = (k: number) => toggle(`${id}:echo:${k}`, () => {
    const b = 60 / bpm
    const sentence = [52, 55, 57, 59]
    return {
      id: `${id}:echo:${k}`, duration: b * 8, cues: [],
      sounds: [...drums('rock', b * 8, b), ...sentence.flatMap((n, i) => [0, 1, 2, 3].map((e): Sound => ({ at: (i * 2 + e * DELAYS[k].delay) * b, play: (at, tap) => soundNotes([n], 'clean', at, tap('clean'), { dur: b * 0.6, vel: 0.95 * 0.6 ** e }) })))],
    }
  })
  const bars = [['Batida', beatMs], ['Colcheia', beatMs / 2], ['Semicolcheia', beatMs / 4]] as const
  return (
    <div className="tempo">
      <div className="tempo-top">
        <div className={`pendulum ${moves ? '' : 'still'}`} aria-hidden><div ref={stem}><i style={{ bottom: `${30 + ((220 - bpm) / 180) * 50}%` }} /></div></div>
        <div>
          <p className="reading"><strong><Formula tex={String.raw`\frac{60 000}{${bpm}} = \dest{${Math.round(beatMs)}}\,\text{ ms}`} /></strong></p>
          <div ref={light} className="lights" aria-hidden>{[0, 1, 2, 3].map((i) => <i key={i} />)}</div>
        </div>
      </div>
      <label className="slip">{bpm} batidas por minuto<input type="range" min={40} max={220} step={5} value={bpm} onChange={(e) => setBpm(+e.target.value)} /></label>
      <ul className="lengths">{bars.map(([name, ms]) => <li key={name}><span>{name}</span><i style={{ transform: `scaleX(${ms / 1500})` }} /><b>{Math.round(ms)} ms</b></li>)}</ul>
      <div className="tracks">
        <button type="button" className="btn track" aria-pressed={on} onClick={() => setOn(!on)}><Glyph name={on ? 'stop' : 'play'} size={18} /> Metrônomo</button>
        {DELAYS.map((d, k) => <PlayButton key={d.name} id={`${id}:echo:${k}`} act={() => echo(k)}>{d.name}</PlayButton>)}
      </div>
      <p className="muted">O eco no tempo repete a cada ¾ de batida: {Math.round(beatMs * 0.75)} ms. É só girar o botão do delay até esse número.</p>
    </div>
  )
}

const EIGHT = ['1', 'e', '2', 'e', '3', 'e', '4', 'e']
const LINES: [string, number[]][] = [['Chimbal', [0, 1, 2, 3, 4, 5, 6, 7]], ['Caixa', [2, 6]], ['Bumbo', [0, 4, 5]]]
const TOGETHER = [{ name: 'Palmas no 1 e no 3', at: [0, 4] }, { name: 'Palmas no 2 e no 4', at: [2, 6] }]
const EIGHTH = 0.26
/** A batida em grade. Dá para ouvir as palmas nos dois lugares e bater as suas. */
export function Claps({ id }: DemoProps<unknown>) {
  const [k, setK] = useState(1)
  const [myClaps, setMyClaps] = useState<number[]>([])
  const [line, setLine] = useState('')
  const mine = `${id}:claps`
  const playing = usePlayingId(mine)
  const needle = useNeedle(mine, 8 * EIGHTH) as React.RefObject<HTMLSpanElement>
  const hear = (i: number) => player.play({
    id: mine, loops: true, duration: 8 * EIGHTH, cues: EIGHT.map((_, n) => ({ at: n * EIGHTH, notes: [] })),
    sounds: [...drums('rock', 8 * EIGHTH, 2 * EIGHTH), ...(TOGETHER[i]?.at ?? []).map((n): Sound => ({ at: n * EIGHTH, play: clap }))],
  })
  const clapNow = () => {
    if (!playing) return hear(k)
    clap(engine.now)
    const p = player.position()
    if (p === null || p < 0) return
    const n = Math.round(p / EIGHTH)
    const error = Math.abs(p - n * EIGHTH)
    const eighth = n % 8
    setMyClaps((x) => [...x, eighth].slice(-4))
    const where = eighth % 2 ? `no "e" do ${(eighth + 1) / 2}` : `no ${eighth / 2 + 1}`
    setLine(`Sua palma caiu ${where}${error > 0.09 ? ', um pouco fora do tempo' : ''}. ${eighth === 2 || eighth === 6 ? 'É aí mesmo.' : 'Procure a caixa: 2 e 4.'}`)
  }
  return (
    <div className="pick-stroke">
      <Choices label="Palmas da plateia" names={[...TOGETHER.map((x) => x.name), 'Só eu']} current={k} onChoose={(i) => { setK(i); setMyClaps([]); hear(i) }} />
      <div className="grid" role="img" aria-label={`Bumbo no 1 e no 3, caixa no 2 e no 4${k < 2 ? `, ${TOGETHER[k].name.toLowerCase()}` : ''}`}>
        <div className="grid-line count-line"><span />{EIGHT.map((x, n) => <b key={n} className={playing?.i === n ? 'on' : ''}>{x}</b>)}</div>
        {[...LINES, ['Palmas', TOGETHER[k]?.at ?? []] as [string, number[]]].map(([name, at]) => (
          <div key={name} className={`grid-line ${name.toLowerCase()}`}><span>{name}</span>{EIGHT.map((_, n) => <i key={n} className={`${at.includes(n) ? 'has' : ''} ${at.includes(n) && playing?.i === n ? 'on' : ''}`} />)}</div>
        ))}
        <div className="grid-line mine"><span>Você</span>{EIGHT.map((_, n) => <i key={n} className={myClaps.includes(n) ? (n === 2 || n === 6 ? 'has right' : 'has') : ''} />)}</div>
        {playing && <div className="grid-needle"><span ref={needle} className="needle" /></div>}
      </div>
      <button type="button" className="btn btn-big clap" onPointerDown={(e) => { e.preventDefault(); clapNow() }} onClick={(e) => { if (e.detail === 0) clapNow() }}>Bater palma</button>
      <p className="line" role="status">{line || (playing ? 'Agora bata junto com a caixa.' : 'Chame a bateria e bata junto.')}</p>
      <PlayButton id={mine} act={() => (playing ? player.stop() : hear(k))}>Ouvir a batida</PlayButton>
    </div>
  )
}

const FRACTIONS = [[4, 4], [3, 4], [5, 4], [6, 8], [7, 8]]
/** Em cima, quantas. Embaixo, qual figura. A roda dá uma volta por compasso. */
export function TimeSignature({ id }: DemoProps<unknown>) {
  const [[n, d], set] = useState([5, 4])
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
      <Choices label="Compassos" names={FRACTIONS.map((f) => f.join('/'))} current={FRACTIONS.findIndex(([a, b]) => a === n && b === d)} onChoose={(i) => seek(FRACTIONS[i][0], FRACTIONS[i][1])} />
      <div className="bar-wheel" role="img" aria-label={`${n} ${d === 4 ? 'semínimas' : 'colcheias'} em volta do círculo`}>
        {Array.from({ length: n }, (_, i) => {
          const a = (i / n) * Math.PI * 2
          return <span key={`${n}-${i}`} className={`${i ? '' : 'one'} ${playing?.i === i ? 'on' : ''}`} style={{ left: `${50 + Math.sin(a) * 42}%`, top: `${50 - Math.cos(a) * 42}%` }}><NoteValue beats={d === 4 ? 1 : 0.5} size={34} /><small>{i + 1}</small></span>
        })}
        <div className="signature-number"><button type="button" onClick={() => seek(n === 9 ? 2 : n + 1, d)} aria-label={`Quantas: ${n}. Mudar`}>{n}</button><button type="button" onClick={() => seek(n, d === 4 ? 8 : 4)} aria-label={`Figura: ${d === 4 ? 'semínima' : 'colcheia'}. Mudar`}>{d}</button></div>
      </div>
      <p className="reading"><strong>{n} {d === 4 ? 'semínimas' : 'colcheias'}</strong><span>Toque nos números para mudar.</span></p>
      <PlayButton id={mine} act={() => (playing ? player.stop() : hear(n, d))}>Ouvir o compasso</PlayButton>
    </div>
  )
}

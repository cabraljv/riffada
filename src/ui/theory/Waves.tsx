import { Formula } from './Formula'
import { useRef, useState } from 'react'
import { analyser, soundNotes, player, type Script } from '../../audio/theory-sounds'
import { t } from '../../i18n'
import * as say from '../../i18n/say'
import { frequency, FLATS, mod12, SHARPS } from '../../music/scales'
import { Canvas, trace } from './Canvas'
import { Choices, PlayButton, useSnippet, type DemoProps } from './parts'
import { toggle, tone, playTrack, playNote, useMotion, usePlayingId } from './playback'

const now = () => performance.now() / 1000

/** Change the number of half steps and watch the frequency and the wave change. */
export function Wave({ id, snippets }: DemoProps<unknown>) {
  const text = t.theoryUi.wave
  const [n, setN] = useState(0)
  const moves = useMotion()
  const until = useRef(0)
  const { playing } = useSnippet(id, snippets)
  // While a snippet plays, the math follows the current note.
  const v = playing?.notes.length ? playing.notes[playing.notes.length - 1] - 69 : n
  const f = frequency(v)
  const change = (v: number) => {
    player.stop()
    setN(v)
    until.current = now() + 1.6
    playNote(69 + v, { dur: 0.7 })
  }
  const notes = playing?.notes.length ? playing.notes : [69 + n]
  return (
    <div className="wave">
      <Canvas className="wave-canvas" label={text.label(Math.round(f))} wake={`${n}-${playing?.i}`} draw={({ g, w, h, t, color }) => {
        const alive = moves && (!!playing || t < until.current)
        const shift = alive ? t * 0.9 : 0
        g.lineWidth = 2
        g.strokeStyle = color('chalk')
        g.globalAlpha = 0.45
        trace(g, w, h / 2, h * 0.36, (x) => Math.sin((x * 4 - shift) * Math.PI * 2))
        g.globalAlpha = 1
        g.lineWidth = 4
        notes.forEach((m, i) => {
          g.strokeStyle = color(i ? 'purple' : 'sulfur')
          trace(g, w, h / 2, h * 0.36, (x) => Math.sin((x * 4 * 2 ** ((m - 69) / 12) - shift) * Math.PI * 2))
        })
        return alive
      }} />
      <p><strong><Formula tex={String.raw`440 \times 2^{\frac{${v}}{12}} = \dest{${say.number(f, 1)}}\,\text{ Hz}`} />, {FLATS[mod12(9 + v)]}</strong></p>
      <label>{text.aboveA(n)}<input type="range" min={-12} max={12} value={n} onChange={(e) => change(+e.target.value)} /></label>
      <Choices label={text.shortcuts} names={text.marks} current={[-12, 0, 12].indexOf(n)} onChoose={(i) => change([-12, 0, 12][i])} />
    </div>
  )
}

const A = 57
/** Thirteen bars from A 220 to A 440: each one is the previous times the same number. */
export function SemitoneSteps({ id }: DemoProps<unknown>) {
  const text = t.theoryUi.semitones
  const mine = `${id}:steps`
  const playing = usePlayingId(mine)
  const [k, setK] = useState(0)
  const n = playing && playing.i >= 0 ? playing.i : k
  return (
    <div className="stairs-demo">
      <div className="stairs" role="group" aria-label={text.label}>
        <span className="stairs-double">{text.double}</span>
        {Array.from({ length: 13 }, (_, i) => (
          <button key={i} type="button" className={i === n ? 'on' : i < n ? 'gone' : ''} aria-label={text.note(SHARPS[mod12(9 + i)], say.number(220 * 2 ** (i / 12), 1))} onClick={() => { player.stop(); setK(i); playNote(A + i) }}>
            <i style={{ height: `${50 * 2 ** (i / 12)}%`, animationDelay: `${i * 40}ms` }} /><span>{SHARPS[mod12(9 + i)]}</span>
          </button>
        ))}
      </div>
      <p className="reading" aria-live="off"><strong><Formula tex={String.raw`220 \times ${say.number(1.0595, 4)}^{${n}} = \dest{${say.number(220 * 2 ** (n / 12), 1)}}\,\text{ Hz}`} /></strong><span>{n === 12 ? text.end : n === 0 ? text.start : text.times(say.number(2 ** (n / 12), 3))}</span></p>
      <PlayButton id={mine} act={() => { setK(12); playTrack(mine, { name: '', clip: Array.from({ length: 13 }, (_, i) => [A + i]), step: 0.26 }) }}>{text.climb}</PlayButton>
    </div>
  )
}

/** Half steps of each pair in `t.theoryUi.waveFit.pairs`. */
const PAIRS = [12, 7, 4, 6, 1]
const CYCLES = 8
/** Both waves on the same ruler. The light turns on where the two start over together. */
export function WaveFit({ id }: DemoProps<unknown>) {
  const text = t.theoryUi.waveFit
  const [k, setK] = useState(1)
  const moves = useMotion()
  const mine = `${id}:fit`
  const on = usePlayingId(mine) !== null
  const p = text.pairs[k]
  const ratio = 2 ** (PAIRS[k] / 12)
  const hear = (i: number): Script => {
    const voice = tone.current
    const pair = [45, 45 + PAIRS[i]]
    return { id: mine, duration: 3, cues: [{ at: 0, notes: pair }], sounds: [{ at: 0, play: (at, tap) => soundNotes(pair, voice, at, tap(voice), { dur: 2.6, shared: true }) }] }
  }
  return (
    <div className="fit">
      <Choices label={text.label} names={text.pairs.map((x) => x.name)} current={k} onChoose={(i) => { setK(i); player.play(hear(i)) }} />
      <Canvas label={`${p.name}: ${p.ratio}. ${p.line}`} wake={`${k}-${on}`} draw={({ g, w, h, t, color }) => {
        const advance = on && moves ? Math.max(0, player.position() ?? 0) * 0.7 : 0
        const [m1, m2, a] = [h * 0.27, h * 0.78, h * 0.2]
        // Points where the high one has also completed a whole cycle.
        for (let v = 0; v < CYCLES + 4; v++) {
          const x = ((v - advance) / CYCLES) * w
          const leftover = Math.abs(v * ratio - Math.round(v * ratio))
          if (x < 0 || x > w || leftover > 0.045) continue
          g.fillStyle = color('green')
          g.globalAlpha = 0.28
          g.fillRect(x - 5, 0, 10, h)
          g.globalAlpha = 1
          g.beginPath()
          g.arc(x, m1, 7, 0, 7)
          g.fill()
        }
        const [f1, f2] = [(x: number) => Math.sin((x * CYCLES + advance) * Math.PI * 2), (x: number) => Math.sin((x * CYCLES + advance) * ratio * Math.PI * 2)]
        g.lineWidth = 3.5
        g.strokeStyle = color('purple')
        trace(g, w, m1, a, f1)
        g.strokeStyle = color('sulfur')
        trace(g, w, m1, a, f2)
        g.strokeStyle = color('bone')
        g.lineWidth = 3
        const jitter = on && moves ? 1 + Math.sin(t * 40) * 0.03 : 1
        trace(g, w, m2, a * 0.5 * jitter, (x) => f1(x) + f2(x))
        return on && moves
      }} />
      <ul className="legend"><li className="purple">{text.low}</li><li className="sulfur">{text.high}</li><li className="bone">{text.both}</li><li className="green">{text.together}</li></ul>
      <p className="reading"><strong>{p.name}: {p.ratio}</strong><span>{p.line}</span></p>
      <PlayButton id={mine} act={() => toggle(mine, () => hear(k))}>{text.hear}</PlayButton>
    </div>
  )
}

/** The notes of each pair in `t.theoryUi.distortion.pairs`. */
const DYADS = [[57, 64], [57, 61]]
const CEILING = 760
/** The spectrum coming out of the amp, live. */
export function Distortion({ id }: DemoProps<unknown>) {
  const text = t.theoryUi.distortion
  const [k, setK] = useState(0)
  const [dirty, setDirty] = useState(true)
  const moves = useMotion()
  const data = useRef<Uint8Array<ArrayBuffer>>(null)
  const mine = `${id}:distortion`
  const on = usePlayingId(mine) !== null
  const [f1, f2] = DYADS[k].map((m) => 440 * 2 ** ((m - 69) / 12))
  const diff = f2 - f1
  const hear = (i: number, s: boolean) => {
    const voice = s ? 'metal' : 'clean'
    player.play({ id: mine, duration: 3.4, cues: [{ at: 0, notes: DYADS[i] }], sounds: [0, 1.6].map((at) => ({ at, play: (at, tap) => soundNotes(DYADS[i], voice, at, tap(voice), { dur: 1.5, vel: 0.95, shared: true }) })) })
  }
  return (
    <div className="fit">
      <div className="row center">
        <Choices label={text.notes} names={text.pairs.map((x) => x.name)} current={k} onChoose={(i) => { setK(i); hear(i, dirty) }} />
        <Choices label={text.sound} names={[text.clean, text.dirty]} current={+dirty} onChoose={(i) => { setDirty(!!i); hear(k, !!i) }} />
      </div>
      <Canvas label={text.label(Math.round(f1), Math.round(f2), dirty ? Math.round(diff) : null)} wake={`${k}-${dirty}-${on}`} draw={({ g, w, h, color }) => {
        const x = (f: number) => (f / CEILING) * w
        const ground = h - 34
        const a = analyser()
        g.fillStyle = color('jeans-3')
        g.fillRect(0, ground, w, 2)
        if (on && a && moves) {
          const d = (data.current ??= new Uint8Array(a.frequencyBinCount))
          a.getByteFrequencyData(d)
          const step = a.context.sampleRate / a.fftSize
          const n = Math.floor(CEILING / step)
          for (let i = 3; i < n; i++) {
            const v = Math.max(0, d[i] / 255 - 0.45) / 0.55
            g.fillStyle = Math.abs(i * step - diff) < 9 ? color('blood') : color('sulfur')
            g.fillRect(x(i * step), ground - v * (ground - 40), Math.max(2, x(step) - 1), v * (ground - 40))
          }
        } else {
          for (const [f, c, v] of [[f1, 'sulfur', 0.7], [f2, 'sulfur', 0.7], ...(dirty ? [[diff, 'blood', 0.5]] : [])] as [number, string, number][]) {
            g.fillStyle = color(c)
            g.fillRect(x(f) - 5, ground - v * (ground - 40), 10, v * (ground - 40))
          }
        }
        g.font = `700 ${w < 420 ? 12 : 15}px ${getComputedStyle(g.canvas).fontFamily}`
        g.textAlign = 'center'
        for (const [f, c] of [[f1, 'bone'], [f2, 'bone'], ...(dirty ? [[diff, 'blood']] : [])] as [number, string][]) {
          g.fillStyle = color(c)
          // The third and the root sit close together: their labels move a little apart.
          g.fillText(`${Math.round(f)} Hz`, x(f) + (f === f2 && f2 - f1 < 80 ? 18 : f === f1 && f2 - f1 < 80 ? -18 : 0), h - 12)
        }
        return on && moves
      }} />
      <p className="reading"><strong><Formula tex={String.raw`${Math.round(f2)} - ${Math.round(f1)} = \dest{${Math.round(diff)}}\,\text{ Hz}`} /></strong><span>{dirty ? text.pairs[k].line : text.cleanLine}</span></p>
      <PlayButton id={mine} act={() => (on ? player.stop() : hear(k, dirty))}>{t.common.listen}</PlayButton>
    </div>
  )
}

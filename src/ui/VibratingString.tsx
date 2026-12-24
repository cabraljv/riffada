import { Formula } from './theory/Formula'
import { useRef, useState } from 'react'
import { t } from '../i18n'
import { mod12, SHARPS } from '../music/scales'
import { Canvas, trace } from './theory/Canvas'
import { PlayButton } from './theory/parts'
import { playTrack, playNote, useMotion, usePlayingId } from './theory/playback'

const BASE = 110
const A = 45
const height = (k: number) => A + 12 * Math.log2(k)

/** A string held at both ends, vibrating in equal pieces. Each division is a harmonic. */
export function VibratingString({ id }: { id: string }) {
  const x = t.theoryUi.string
  const [chosen, setK] = useState(1)
  const mine = `${id}:string`
  const playing = usePlayingId(mine)
  const moves = useMotion()
  const struckAt = useRef(-9)
  const k = playing && playing.i >= 0 ? playing.i + 1 : chosen
  const before = useRef(k)
  if (before.current !== k) {
    before.current = k
    struckAt.current = performance.now() / 1000
  }
  const pluck = (n: number) => {
    setK(n)
    struckAt.current = performance.now() / 1000
    playNote(height(n), { dur: 1.6 })
  }
  return (
    <div className="wave">
      <Canvas className="live-string" label={x.label(k)} wake={`${k}-${chosen}-${playing?.i}`} draw={({ g, w, h, t: now, color }) => {
        const age = now - struckAt.current
        const alive = moves && age < 2.2
        // At rest, it shows the outline of the motion; plucked, it swings inside it and dies away.
        const strength = alive ? Math.exp(-age * 1.3) : 0
        const [x0, l, m, a] = [14, w - 28, h / 2, (h * 0.4) / Math.sqrt(k)]
        const f = (u: number) => Math.sin(u * Math.PI * k)
        g.lineWidth = 2
        g.strokeStyle = color('chalk')
        g.globalAlpha = 0.4
        trace(g, l, m, a, f, x0)
        trace(g, l, m, -a, f, x0)
        g.globalAlpha = 1
        g.lineWidth = 5
        g.strokeStyle = color('sulfur')
        trace(g, l, m, alive ? a * strength * Math.cos(age * 55) : a, f, x0)
        for (let i = 0; i <= k; i++) {
          g.fillStyle = i === 0 || i === k ? color('bone') : color('blood')
          g.beginPath()
          g.arc(x0 + (i * l) / k, m, i === 0 || i === k ? 9 : 6, 0, 7)
          g.fill()
        }
        return alive
      }} />
      <p><strong><Formula tex={String.raw`${BASE} \times ${k} = \dest{${BASE * k}}\,\text{ Hz}`} />, {SHARPS[mod12(Math.round(height(k)))]}</strong></p>
      <div className="harmonics" role="group" aria-label={x.harmonics}>
        {[1, 2, 3, 4, 5, 6].map((n) => <button key={n} type="button" className="pill" aria-pressed={n === k} aria-label={x.harmonic(n)} onClick={() => pluck(n)}>{x.ordinal(n)}</button>)}
      </div>
      <p className="muted">{x.hint}</p>
      <PlayButton id={mine} act={() => { setK(6); playTrack(mine, { name: '', clip: [1, 2, 3, 4, 5, 6].map((n) => [height(n)]), step: 0.7 }) }}>{x.climb}</PlayButton>
    </div>
  )
}

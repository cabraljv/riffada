import { Formula } from './theory/Formula'
import { useRef, useState } from 'react'
import { mod12, SHARPS } from '../music/scales'
import { Canvas, trace } from './theory/Canvas'
import { PlayButton } from './theory/parts'
import { playTrack, playNote, useMotion, usePlayingId } from './theory/playback'

const BASE = 110
const A = 45
const height = (k: number) => A + 12 * Math.log2(k)

/** Uma corda presa nas pontas, vibrando em pedaços iguais. Cada divisão é um harmônico. */
export function VibratingString({ id }: { id: string }) {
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
  const pull = (n: number) => {
    setK(n)
    struckAt.current = performance.now() / 1000
    playNote(height(n), { dur: 1.6 })
  }
  return (
    <div className="wave">
      <Canvas className="live-string" label={`Corda vibrando em ${k} ${k === 1 ? 'pedaço' : 'pedaços'}`} wake={`${k}-${chosen}-${playing?.i}`} draw={({ g, w, h, t, color }) => {
        const age = t - struckAt.current
        const alive = moves && age < 2.2
        // Parada, mostra o contorno do movimento; tocada, balança dentro dele e vai morrendo.
        const strength = alive ? Math.exp(-age * 1.3) : 0
        const [x0, l, m, a] = [14, w - 28, h / 2, (h * 0.4) / Math.sqrt(k)]
        const f = (x: number) => Math.sin(x * Math.PI * k)
        g.lineWidth = 2
        g.strokeStyle = color('giz')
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
      <div className="harmonics" role="group" aria-label="Harmônicos">
        {[1, 2, 3, 4, 5, 6].map((n) => <button key={n} type="button" className="pill" aria-pressed={n === k} aria-label={`${n}º harmônico`} onClick={() => pull(n)}>{n}º</button>)}
      </div>
      <p className="muted">Nos pontos vermelhos a corda não se mexe. Na guitarra, encoste de leve no primeiro deles e esse harmônico aparece sozinho.</p>
      <PlayButton id={mine} act={() => { setK(6); playTrack(mine, { name: '', clip: [1, 2, 3, 4, 5, 6].map((n) => [height(n)]), step: 0.7 }) }}>Subir do 1º ao 6º</PlayButton>
    </div>
  )
}

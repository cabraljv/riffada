import { useState } from 'react'
import { engine } from '../audio/engine'
import { mod12, SHARPS } from '../music/escalas'

const BASE = 110
const LA = 45

/** Uma corda presa nas pontas, vibrando em pedaços iguais. Cada divisão é um harmônico. */
export function Corda() {
  const [k, setK] = useState(1)
  const midi = LA + 12 * Math.log2(k)
  const line = (side: number) => Array.from({ length: 181 }, (_, i) => `${i ? 'L' : 'M'}${i * 2} ${(50 + side * Math.sin((i / 180) * Math.PI * k) * (38 / Math.sqrt(k))).toFixed(1)}`).join('')
  return (
    <div className="wave">
      <svg viewBox="-6 0 372 100" role="img" aria-label={`Corda vibrando em ${k} ${k === 1 ? 'pedaço' : 'pedaços'}`}>
        <path d={line(-1)} className="base" />
        <path d={line(1)} />
        {Array.from({ length: k + 1 }, (_, i) => <circle key={i} cx={(i * 360) / k} cy="50" r="5" />)}
      </svg>
      <p><strong>{BASE} × {k} = {BASE * k} Hz, {SHARPS[mod12(Math.round(midi))]}</strong></p>
      <div className="harmonics" role="group" aria-label="Harmônicos">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <button key={n} type="button" className="pill" aria-pressed={n === k} aria-label={`${n}º harmônico`} onClick={() => { setK(n); engine.key(LA + 12 * Math.log2(n)) }}>{n}º</button>
        ))}
      </div>
    </div>
  )
}

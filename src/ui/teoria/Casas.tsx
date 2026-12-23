import { useRef, useState } from 'react'
import { INTERVALS, mod12, SHARPS } from '../../music/escalas'
import { useTrecho, type DemoProps } from './partes'
import { tocaNota } from './toque'

const [SOL, MI] = [55, 40]
const TRASTES = 13
/** Arraste e conte: cada casa é um semitom. Os riffs do cartão mostram a corda Mi grave. */
export function Casas({ id, trechos }: DemoProps<unknown>) {
  const [[de, ate], set] = useState<[number, number]>([5, 7])
  const { toque } = useTrecho(id, trechos)
  const ultimo = useRef(7)
  const pisa = (f: number, nova = false) => {
    if (f === ultimo.current && !nova) return
    set(([, b]) => [b, f])
    ultimo.current = f
    tocaNota(SOL + f, { dur: 1.1 })
  }
  const n = Math.abs(ate - de)
  const base = toque ? MI : SOL
  const soando = toque?.notas[0] !== undefined ? toque.notas[0] - MI : null
  return (
    <div className="casas">
      <div className="casas-braco" role="group" aria-label={`Corda ${toque ? 'Mi grave' : 'Sol'}, da solta à casa 12`}>
        <i key={`${de}-${ate}-${toque?.i}`} className="casas-corda" />
        {!toque && n > 0 && <span className="casas-vao" style={{ left: `${((Math.min(de, ate) + 0.5) / TRASTES) * 100}%`, width: `${(n / TRASTES) * 100}%` }} />}
        {Array.from({ length: TRASTES }, (_, f) => (
          <button key={f} type="button" className={`${toque ? '' : f === ate ? 'aqui' : f === de ? 'antes' : ''} ${soando === f ? 'on' : ''} ${f ? '' : 'solta'}`} aria-label={`${f ? `Casa ${f}` : 'Corda solta'}, ${SHARPS[mod12(base + f)]}`}
            onPointerDown={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); pisa(f, true) }}
            onPointerEnter={(e) => { if (e.buttons === 1) pisa(f) }}
            onClick={(e) => { if (e.detail === 0) pisa(f, true) }}>
            <b>{SHARPS[mod12(base + f)]}</b><small>{f || 'solta'}</small>
          </button>
        ))}
      </div>
      <p className="leitura" aria-live="polite">
        {toque
          ? <><strong>Corda Mi grave</strong><span>{soando ? `Casa ${soando}: ${soando === 1 ? 'um semitom' : 'um tom'} acima da solta.` : 'Solta.'}</span></>
          : <><strong>{n === 0 ? 'A mesma casa' : `${n} ${n === 1 ? 'casa' : 'casas'} = ${n} ${n === 1 ? 'semitom' : 'semitons'}`}</strong><span>De {SHARPS[mod12(SOL + de)]} a {SHARPS[mod12(SOL + ate)]}{n === 2 ? ': um tom.' : n === 1 ? ': a menor distância.' : n ? `: ${INTERVALS[n]}.` : '.'}</span></>}
      </p>
      <p className="muted">Clique em duas casas, ou arraste o dedo pela corda.</p>
    </div>
  )
}

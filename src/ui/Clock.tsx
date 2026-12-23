import { useRef } from 'react'
import { engine } from '../audio/engine'
import { FLATS, mod12, SHARPS, spoken } from '../music/escalas'
import type { Mark } from './Piano'

const at = (p: number, r: number) => [Math.sin((p / 12) * Math.PI * 2) * r, -Math.cos((p / 12) * Math.PI * 2) * r] as const
const linha = (ps: number[]) => ps.map((p) => at(p, 100).map((x) => x.toFixed(2)).join(' ')).join('L')
type Props = {
  marks?: Partial<Record<number, Mark>>
  /** Notas ligadas por linhas, na ordem dada. */
  path?: number[]
  closed?: boolean
  /** Quantos semitons o desenho já girou desde que nasceu. Pode passar de 12: ele roda, não pula. */
  giro?: number
  /** Notas soando agora. Uma só leva o ponteiro; várias desenham o acorde. */
  aceso?: number[]
  /** Risca o caminho aos poucos quando ele muda. */
  desenha?: boolean
  /** Ordem das casas em volta do círculo. Sem isso, de semitom em semitom. */
  ordem?: (p: number) => number
  /** O que escrever em cada casa, no lugar do nome. */
  nomes?: (p: number) => string
  onPick?: (p: number) => void
  onSom?: (midi: number) => void
  disabled?: boolean
  label: string
}

/** As doze notas em círculo, com o número de cada uma. Uma escala vira um polígono. */
export function Clock({ marks = {}, path = [], closed = true, giro = 0, aceso = [], desenha, ordem = (p) => p, nomes, onPick, onSom, disabled, label }: Props) {
  // O polígono é desenhado na posição de origem e girado depois, para o giro ser um giro de verdade.
  const d = path.length > 1 ? `M${linha(path.map((p) => ordem(mod12(p - giro))))}${closed ? 'Z' : ''}` : ''
  const soa = [...new Set(aceso.map((m) => mod12(Math.round(m))))]
  const angulo = useRef(0)
  if (soa.length === 1) {
    // Pelo caminho mais curto, sem voltar o relógio inteiro ao passar do 11 para o 0.
    const alvo = ordem(soa[0]) * 30
    angulo.current += ((((alvo - angulo.current + 180) % 360) + 360) % 360) - 180
  }
  const acorde = soa.length > 1 ? [...soa].sort((a, b) => ordem(a) - ordem(b)) : []
  return (
    <div className="clock" role="group" aria-label={label}>
      <svg viewBox="-160 -160 320 320" aria-hidden>
        <circle r="100" className="clock-ring" />
        {d && (
          <g className="clock-giro" style={{ transform: `rotate(${giro * 30}deg)` }}>
            <path key={desenha ? d : ''} d={d} pathLength={1} className={`${closed ? 'clock-shape' : 'clock-line'} ${desenha ? 'risca' : ''}`} />
          </g>
        )}
        {acorde.length > 0 && <path key={acorde.join()} d={`M${linha(acorde.map(ordem))}Z`} className="clock-acorde" />}
        <g className={`clock-ponteiro ${soa.length === 1 ? 'on' : ''}`} style={{ transform: `rotate(${angulo.current}deg)` }}><path d="M0 14V-84" /><path d="M-8 -78L0 -97L8 -78Z" /></g>
        {soa.map((p) => { const [x, y] = at(ordem(p), 100); return <circle key={p} cx={x} cy={y} r="8" className="clock-soa" /> })}
        {Array.from({ length: 12 }, (_, p) => { const [x, y] = at(ordem(p), 72); return <text key={p} x={x} y={y + 5} className={soa.includes(p) ? 'on' : ''}>{p}</text> })}
      </svg>
      {Array.from({ length: 12 }, (_, p) => {
        const [x, y] = at(ordem(p), 126)
        return (
          <button key={p} type="button" disabled={disabled} className={`${marks[p] ?? ''} ${soa.includes(p) ? 'soa' : ''}`} aria-pressed={marks[p] === 'sel'} aria-label={`${spoken(SHARPS[p])}, número ${p}`}
            style={{ left: `${50 + x / 3.2}%`, top: `${50 + y / 3.2}%` }} onClick={() => { onSom ? onSom(60 + p) : engine.key(60 + p); onPick?.(p) }}>
            {nomes ? nomes(p) : <>{SHARPS[p]}{SHARPS[p] !== FLATS[p] && <small>{FLATS[p]}</small>}</>}
          </button>
        )
      })}
    </div>
  )
}

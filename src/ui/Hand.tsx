import { FINGER_COLORS } from '../three/guitar-scene'
import { useStore } from '../state/store'

const FINGERS = [
  { n: 1, nome: 'indicador', x: 92, y: 52, r: -8 },
  { n: 2, nome: 'médio', x: 126, y: 34, r: 0 },
  { n: 3, nome: 'anelar', x: 160, y: 48, r: 7 },
  { n: 4, nome: 'mínimo', x: 191, y: 82, r: 16 },
]
/** Mão que aperta as cordas, vista pela palma, com o número de cada dedo. */
export function Hand() {
  const left = useStore((s) => s.canhoto)
  return (
    <figure className="hand">
      <svg viewBox="0 0 270 290" role="img" aria-label="Indicador é 1, médio é 2, anelar é 3, mínimo é 4">
        <g transform={left ? 'matrix(-1 0 0 1 270 0)' : undefined}>
          <path className="hand-skin" d="M72 170c-14-18-34-40-46-46-14-7-24 8-15 20 18 24 38 62 58 86 14 17 30 30 60 30h22c34 0 56-22 58-58l2-52c0-16-20-24-46-24H92c-14 0-20 14-20 44z" />
          {FINGERS.map((f) => (
            <g key={f.n} transform={`rotate(${f.r} ${f.x} 170)`}>
              <rect className="hand-skin" x={f.x - 15} y={f.y} width="30" height={180 - f.y} rx="15" />
              <circle cx={f.x} cy={f.y + 16} r="17" fill={FINGER_COLORS[f.n]} />
            </g>
          ))}
        </g>
        {FINGERS.map((f) => {
          const a = (f.r * Math.PI) / 180
          const dy = f.y + 16 - 170
          const x = f.x - dy * Math.sin(a)
          return <text key={f.n} x={left ? 270 - x : x} y={170 + dy * Math.cos(a) + 7} className="hand-num">{f.n}</text>
        })}
      </svg>
      <figcaption>
        {FINGERS.map((f) => (
          <span key={f.n}><i style={{ background: FINGER_COLORS[f.n] }}>{f.n}</i> {f.nome}</span>
        ))}
      </figcaption>
    </figure>
  )
}

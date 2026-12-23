import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { nextGoal, withUnit, JUDGE_TEXT, summary, type Measure } from '../../music/history'
import type { JudgedBy } from '../../types/mode'
import type { Attempt } from '../../types/save'
import { useWidth } from '../hooks'

const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'ten']
const dayText = (t: number) => {
  const d = new Date(t)
  return d.toDateString() === new Date().toDateString() ? 'today' : `${d.getDate()} ${MONTHS[d.getMonth()]}`
}
const valueText = (t: Attempt, m: Measure) => (t.v > 0 ? withUnit(t.v, m.unit) : 'sem volta limpa')
const detailText = (t: Attempt) => [JUDGE_TEXT[t.judgedBy], t.hits && `${t.hits[0]} de ${t.hits[1]} ${t.judgedBy === 'tap' ? 'batidas' : 'certas'}`, t.detail && ('bpm' in t.detail ? `${t.detail.bpm} bpm` : `${t.detail.chords} acordes`)].filter(Boolean).join(', ')

/** A forma diz como foi avaliado, para não depender da cor. */
function MarkShape({ judgedBy, x, y, zero, strong }: { judgedBy: JudgedBy; x: number; y: number; zero?: boolean; strong?: boolean }) {
  const c = strong ? 'evo-p strong' : 'evo-p'
  if (zero) return <path className={`${c} empty-mark`} d={`M${x - 4} ${y - 4}l8 8M${x + 4} ${y - 4}l-8 8`} />
  if (judgedBy === 'mic') return <circle className={c} cx={x} cy={y} r={5} />
  if (judgedBy === 'tap') return <circle className={`${c} hollow`} cx={x} cy={y} r={4.6} />
  if (judgedBy === 'screen') return <rect className={c} x={x - 4.5} y={y - 4.5} width={9} height={9} rx={1.5} />
  return <path className={`${c} hollow`} d={`M${x} ${y - 6}l6 6-6 6-6-6z`} />
}

/** Marcas pessoais e a linha do tempo de um exercício. Liga só o que foi avaliado do mesmo jeito. */
export function Evolution({ list, measure, judgedBy }: { list: Attempt[]; measure: Measure; judgedBy?: JudgedBy }) {
  const box = useRef<HTMLDivElement>(null)
  const W = useWidth(box)
  const [sel, setSel] = useState<number | null>(null)
  const r = summary(list, judgedBy)
  const next = nextGoal(measure, list, r.judgedBy)
  const at = Math.min(sel ?? list.length - 1, list.length - 1)
  const H = 176
  const L = 40
  const R = 14
  const T = 16
  const B = 28
  const vals = [...list.filter((t) => t.v > 0).map((t) => t.v), next.v]
  const step = measure.unit === 'min' ? 5 : 10
  const lo = Math.max(0, Math.floor((Math.min(...vals) - step / 2) / step) * step)
  // Número par de passos, para o risco do meio cair num valor redondo.
  const hi = lo + Math.max(1, Math.ceil((Math.max(...vals) + step / 4 - lo) / (step * 2))) * step * 2
  const X = (i: number) => (list.length === 1 ? (L + W - R) / 2 : L + 10 + (i * (W - L - R - 20)) / (list.length - 1))
  const Y = (v: number) => T + (H - T - B) * (1 - (Math.max(lo, v) - lo) / (hi - lo))
  const own = list.map((t, i) => ({ t, i })).filter(({ t }) => t.judgedBy === r.judgedBy && t.v > 0)
  const judges = (Object.keys(JUDGE_TEXT) as JudgedBy[]).filter((j) => list.some((t) => t.judgedBy === j))
  const pick = (e: PointerEvent<SVGSVGElement>) => {
    const x = e.clientX - e.currentTarget.getBoundingClientRect().left
    let near = 0
    list.forEach((_, i) => Math.abs(X(i) - x) < Math.abs(X(near) - x) && (near = i))
    setSel(near)
  }
  const keys = (e: KeyboardEvent) => {
    const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
    if (!d) return
    e.preventDefault()
    setSel(Math.min(list.length - 1, Math.max(0, at + d)))
  }
  const now = list[at]
  return (
    <section className="evo" aria-label="Sua evolução">
      <dl className="evo-facts">
        {r.best && <div><dt>Melhor</dt><dd>{r.best.v}{measure.unit === 'pct' ? '%' : ''}</dd></div>}
        {r.last && <div><dt>Última</dt><dd>{r.last.v}{measure.unit === 'pct' ? '%' : ''}</dd></div>}
        <div className="evo-next"><dt>Próximo alvo</dt><dd>{next.v}{measure.unit === 'pct' ? '%' : ''}<small>{measure.unit === 'bpm' ? 'bpm' : measure.unit === 'min' ? 'por minuto' : ''}</small></dd></div>
      </dl>
      {r.total > 0 && <p className="muted evo-how">Avaliação: {JUDGE_TEXT[r.judgedBy]}.</p>}
      <div ref={box} className="evo-box">
        {list.length === 0 ? <p className="evo-empty">Cada tentativa vira um ponto aqui. Repita outro dia e veja a linha subir.</p> : W > 0 && (
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} tabIndex={0} role="img" onPointerMove={pick} onPointerDown={pick} onKeyDown={keys}
            aria-label={`${list.length} ${list.length === 1 ? 'attempt' : 'tentativas'}. ${next.text} Use as setas para ver cada uma.`}>
            {[lo, (lo + hi) / 2, hi].map((v) => (
              <g key={v}>
                <line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} className="evo-grid" />
                <text x={L - 8} y={Y(v) + 4} className="evo-tick" textAnchor="end">{Math.round(v)}</text>
              </g>
            ))}
            <line x1={L} x2={W - R} y1={Y(next.v)} y2={Y(next.v)} className="evo-goal" />
            <text x={W - R} y={Y(next.v) - 6} className="evo-tick target" textAnchor="end">alvo {next.v}</text>
            <polyline points={own.map(({ t, i }) => `${X(i)},${Y(t.v)}`).join(' ')} className="evo-line" />
            {sel !== null && <line x1={X(at)} x2={X(at)} y1={T} y2={H - B} className="evo-cross" />}
            {list.map((t, i) => <MarkShape key={i} judgedBy={t.judgedBy} x={X(i)} y={t.v > 0 ? Y(t.v) : H - B} zero={t.v <= 0} strong={t.judgedBy === r.judgedBy} />)}
            <text x={list.length === 1 ? X(0) : L} y={H - 8} className="evo-tick" textAnchor={list.length === 1 ? 'middle' : 'start'}>{dayText(list[0].at)}</text>
            {list.length > 1 && dayText(list[0].at) !== dayText(list[list.length - 1].at) && <text x={W - R} y={H - 8} className="evo-tick" textAnchor="end">{dayText(list[list.length - 1].at)}</text>}
          </svg>
        )}
      </div>
      {now && <p className="evo-now"><strong>{valueText(now, measure)}</strong> {dayText(now.at)}, {detailText(now)}</p>}
      {judges.length > 1 && (
        <ul className="evo-legend">
          {judges.map((j) => <li key={j}><svg width={16} height={16} aria-hidden><MarkShape judgedBy={j} x={8} y={8} strong={j === r.judgedBy} /></svg>{JUDGE_TEXT[j]}</li>)}
        </ul>
      )}
      {list.length > 1 && (
        <details className="evo-all">
          <summary>Ver as {list.length} tentativas</summary>
          <table>
            <thead><tr><th scope="col">Dia</th><th scope="col">Resultado</th><th scope="col">Como</th></tr></thead>
            <tbody>{[...list].reverse().map((t, i) => <tr key={i}><td>{dayText(t.at)}</td><td>{valueText(t, measure)}</td><td>{detailText(t)}</td></tr>)}</tbody>
          </table>
        </details>
      )}
    </section>
  )
}

/** Risquinho para a lista: só a direção, sem eixos. */
export function Sparkline({ list }: { list: Attempt[] }) {
  const own = summary(list).judgedBy
  const v = list.filter((t) => t.judgedBy === own && t.v > 0).slice(-12).map((t) => t.v)
  if (v.length < 2) return null
  const lo = Math.min(...v)
  const span = Math.max(...v) - lo || 1
  const p = v.map((x, i) => [4 + (i * 64) / (v.length - 1), 24 - ((x - lo) / span) * 18])
  const [ex, ey] = p[p.length - 1]
  return (
    <svg className="sparkline" width={74} height={30} aria-hidden>
      <polyline points={p.map((x) => x.join(',')).join(' ')} />
      <circle cx={ex} cy={ey} r={3.5} />
    </svg>
  )
}

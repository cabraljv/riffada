import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { alvo, comUnidade, JUIZ, resumo, type Medida } from '../../music/evolucao'
import type { Juiz } from '../../tipos/modo'
import type { Tentativa } from '../../tipos/salvo'
import { useWidth } from '../hooks'

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
const dia = (t: number) => {
  const d = new Date(t)
  return d.toDateString() === new Date().toDateString() ? 'hoje' : `${d.getDate()} ${MESES[d.getMonth()]}`
}
const valor = (t: Tentativa, m: Medida) => (t.v > 0 ? comUnidade(t.v, m.unidade) : 'sem volta limpa')
const detalhe = (t: Tentativa) => [JUIZ[t.juiz], t.de && `${t.de[0]} de ${t.de[1]} ${t.juiz === 'toque' ? 'batidas' : 'certas'}`, t.obs].filter(Boolean).join(', ')

/** A forma diz como foi avaliado, para não depender da cor. */
function Marca({ juiz, x, y, zero, forte }: { juiz: Juiz; x: number; y: number; zero?: boolean; forte?: boolean }) {
  const c = forte ? 'evo-p forte' : 'evo-p'
  if (zero) return <path className={`${c} vazio`} d={`M${x - 4} ${y - 4}l8 8M${x + 4} ${y - 4}l-8 8`} />
  if (juiz === 'mic') return <circle className={c} cx={x} cy={y} r={5} />
  if (juiz === 'toque') return <circle className={`${c} oco`} cx={x} cy={y} r={4.6} />
  if (juiz === 'tela') return <rect className={c} x={x - 4.5} y={y - 4.5} width={9} height={9} rx={1.5} />
  return <path className={`${c} oco`} d={`M${x} ${y - 6}l6 6-6 6-6-6z`} />
}

/** Marcas pessoais e a linha do tempo de um exercício. Liga só o que foi avaliado do mesmo jeito. */
export function Evolucao({ list, medida, juiz }: { list: Tentativa[]; medida: Medida; juiz?: Juiz }) {
  const box = useRef<HTMLDivElement>(null)
  const W = useWidth(box)
  const [sel, setSel] = useState<number | null>(null)
  const r = resumo(list, juiz)
  const prox = alvo(medida, list, r.juiz)
  const at = Math.min(sel ?? list.length - 1, list.length - 1)
  const H = 176
  const L = 40
  const R = 14
  const T = 16
  const B = 28
  const vals = [...list.filter((t) => t.v > 0).map((t) => t.v), prox.v]
  const step = medida.unidade === 'min' ? 5 : 10
  const lo = Math.max(0, Math.floor((Math.min(...vals) - step / 2) / step) * step)
  // Número par de passos, para o risco do meio cair num valor redondo.
  const hi = lo + Math.max(1, Math.ceil((Math.max(...vals) + step / 4 - lo) / (step * 2))) * step * 2
  const X = (i: number) => (list.length === 1 ? (L + W - R) / 2 : L + 10 + (i * (W - L - R - 20)) / (list.length - 1))
  const Y = (v: number) => T + (H - T - B) * (1 - (Math.max(lo, v) - lo) / (hi - lo))
  const own = list.map((t, i) => ({ t, i })).filter(({ t }) => t.juiz === r.juiz && t.v > 0)
  const juizes = (Object.keys(JUIZ) as Juiz[]).filter((j) => list.some((t) => t.juiz === j))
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
        {r.melhor && <div><dt>Melhor</dt><dd>{r.melhor.v}{medida.unidade === 'pct' ? '%' : ''}</dd></div>}
        {r.ultima && <div><dt>Última</dt><dd>{r.ultima.v}{medida.unidade === 'pct' ? '%' : ''}</dd></div>}
        <div className="evo-next"><dt>Próximo alvo</dt><dd>{prox.v}{medida.unidade === 'pct' ? '%' : ''}<small>{medida.unidade === 'bpm' ? 'bpm' : medida.unidade === 'min' ? 'por minuto' : ''}</small></dd></div>
      </dl>
      {r.total > 0 && <p className="muted evo-how">Avaliação: {JUIZ[r.juiz]}.</p>}
      <div ref={box} className="evo-box">
        {list.length === 0 ? <p className="evo-empty">Cada tentativa vira um ponto aqui. Repita outro dia e veja a linha subir.</p> : W > 0 && (
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} tabIndex={0} role="img" onPointerMove={pick} onPointerDown={pick} onKeyDown={keys}
            aria-label={`${list.length} ${list.length === 1 ? 'tentativa' : 'tentativas'}. ${prox.texto} Use as setas para ver cada uma.`}>
            {[lo, (lo + hi) / 2, hi].map((v) => (
              <g key={v}>
                <line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} className="evo-grid" />
                <text x={L - 8} y={Y(v) + 4} className="evo-tick" textAnchor="end">{Math.round(v)}</text>
              </g>
            ))}
            <line x1={L} x2={W - R} y1={Y(prox.v)} y2={Y(prox.v)} className="evo-goal" />
            <text x={W - R} y={Y(prox.v) - 6} className="evo-tick alvo" textAnchor="end">alvo {prox.v}</text>
            <polyline points={own.map(({ t, i }) => `${X(i)},${Y(t.v)}`).join(' ')} className="evo-line" />
            {sel !== null && <line x1={X(at)} x2={X(at)} y1={T} y2={H - B} className="evo-cross" />}
            {list.map((t, i) => <Marca key={i} juiz={t.juiz} x={X(i)} y={t.v > 0 ? Y(t.v) : H - B} zero={t.v <= 0} forte={t.juiz === r.juiz} />)}
            <text x={list.length === 1 ? X(0) : L} y={H - 8} className="evo-tick" textAnchor={list.length === 1 ? 'middle' : 'start'}>{dia(list[0].em)}</text>
            {list.length > 1 && dia(list[0].em) !== dia(list[list.length - 1].em) && <text x={W - R} y={H - 8} className="evo-tick" textAnchor="end">{dia(list[list.length - 1].em)}</text>}
          </svg>
        )}
      </div>
      {now && <p className="evo-now"><strong>{valor(now, medida)}</strong> {dia(now.em)}, {detalhe(now)}</p>}
      {juizes.length > 1 && (
        <ul className="evo-legend">
          {juizes.map((j) => <li key={j}><svg width={16} height={16} aria-hidden><Marca juiz={j} x={8} y={8} forte={j === r.juiz} /></svg>{JUIZ[j]}</li>)}
        </ul>
      )}
      {list.length > 1 && (
        <details className="evo-all">
          <summary>Ver as {list.length} tentativas</summary>
          <table>
            <thead><tr><th scope="col">Dia</th><th scope="col">Resultado</th><th scope="col">Como</th></tr></thead>
            <tbody>{[...list].reverse().map((t, i) => <tr key={i}><td>{dia(t.em)}</td><td>{valor(t, medida)}</td><td>{detalhe(t)}</td></tr>)}</tbody>
          </table>
        </details>
      )}
    </section>
  )
}

/** Risquinho para a lista: só a direção, sem eixos. */
export function Faisca({ list }: { list: Tentativa[] }) {
  const own = resumo(list).juiz
  const v = list.filter((t) => t.juiz === own && t.v > 0).slice(-12).map((t) => t.v)
  if (v.length < 2) return null
  const lo = Math.min(...v)
  const span = Math.max(...v) - lo || 1
  const p = v.map((x, i) => [4 + (i * 64) / (v.length - 1), 24 - ((x - lo) / span) * 18])
  const [ex, ey] = p[p.length - 1]
  return (
    <svg className="faisca" width={74} height={30} aria-hidden>
      <polyline points={p.map((x) => x.join(',')).join(' ')} />
      <circle cx={ex} cy={ey} r={3.5} />
    </svg>
  )
}

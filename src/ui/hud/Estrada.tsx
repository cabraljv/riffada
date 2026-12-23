import { useEffect, useRef, useState, type ReactNode } from 'react'
import { explain, type Outcome, type Verdict } from '../../audio/judge'
import { FINGER_COLORS } from '../../three/fingers'
import { Dedos } from '../Dedos'
import { Glyph } from '../Glyph'
import { Guitar3D } from '../Guitar3D'
import { useLatest, useMedia } from '../hooks'
import { Icon } from '../Icon'
import { BotaoTelaCheia } from '../telaCheia'
import { Linha } from './Linha'
import { multiplier, type HudState } from './types'

const V_COLOR: Record<Verdict, string> = { otimo: '#2cc5a5', bom: '#ffc629', erro: '#f0453a' }
const LANES = ['E', 'A', 'D', 'G', 'B', 'e']
const AHEAD = 7

/** Pista em perspectiva: cada corda é uma faixa e as notas vêm na direção de quem toca. */
function Highway({ s }: { s: HudState }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const live = useLatest(s)
  const { frame, outcome, chart } = s
  useEffect(() => {
    const canvas = ref.current!
    const g = canvas.getContext('2d')!
    const seen = new Map<number, { v: Verdict; at: number }>()
    let beat = 0
    /** Na contagem de entrada, o que vem antes da largada não é para tocar. */
    let largada = 0
    let W = 0
    let H = 0
    const draw = () => {
      if (!W) return
      const now = performance.now()
      const hit = H * 0.8
      const top = H * 0.03
      // No computador a pista cresce com a tela; a altura é que segura, para a perspectiva não achatar.
      const lane = Math.min(W * (W < 600 ? 0.113 : 0.125), Math.max(92, H * 0.2))
      const cx = W / 2
      // Escala 1 na linha de toque, diminuindo com a distância.
      const at = (ahead: number) => {
        const k = 1 / (1 + Math.max(-0.7, ahead) * 0.42)
        return { k, y: top + (hit - top) * k }
      }
      const X = (l: number, k: number) => cx + (l - 2.5) * lane * k
      g.clearRect(0, 0, W, H)
      const far = at(AHEAD)
      const near = at(-0.42)
      const quad = (l0: number, l1: number, a: typeof far, b: typeof far) => {
        g.beginPath()
        g.moveTo(X(l0, a.k), a.y)
        g.lineTo(X(l1, a.k), a.y)
        g.lineTo(X(l1, b.k), b.y)
        g.lineTo(X(l0, b.k), b.y)
        g.closePath()
      }
      const road = g.createLinearGradient(0, far.y, 0, near.y)
      road.addColorStop(0, 'rgb(43 50 80 / 0)')
      road.addColorStop(0.35, 'rgb(43 50 80 / 0.85)')
      road.addColorStop(1, '#12162a')
      quad(-0.7, 5.7, far, near)
      g.fillStyle = road
      g.fill()
      const { meter, events, beats } = chart
      const first = Math.ceil(beat)
      for (let b = first; b < beat + AHEAD; b++) {
        if (b < 0 || b > beats) continue
        const p = at(b - beat)
        g.strokeStyle = b % meter === 0 ? 'rgb(239 231 210 / 0.75)' : 'rgb(180 187 208 / 0.22)'
        g.lineWidth = (b % meter === 0 ? 3 : 1.5) * p.k
        g.globalAlpha = Math.min(1, (AHEAD - (b - beat)) / 2)
        g.beginPath()
        g.moveTo(X(-0.7, p.k), p.y)
        g.lineTo(X(5.7, p.k), p.y)
        g.stroke()
      }
      g.globalAlpha = 1
      for (let l = 0; l < 6; l++) {
        g.strokeStyle = l < 3 ? 'rgb(201 180 140 / 0.75)' : 'rgb(223 227 234 / 0.65)'
        g.lineWidth = 3.2 - l * 0.36
        g.beginPath()
        g.moveTo(X(l, far.k), far.y)
        g.lineTo(X(l, near.k), near.y)
        g.stroke()
      }
      // Trilhos de costura nas laterais.
      g.strokeStyle = '#d9a441'
      g.setLineDash([10, 7])
      g.lineDashOffset = -beat * 40
      g.lineWidth = 3
      for (const l of [-0.7, 5.7]) {
        g.beginPath()
        g.moveTo(X(l, far.k), far.y)
        g.lineTo(X(l, near.k), near.y)
        g.stroke()
      }
      g.setLineDash([])

      const target = at(0)
      for (let l = 0; l < 6; l++) {
        g.lineWidth = 4
        g.strokeStyle = 'rgb(239 231 210 / 0.9)'
        g.fillStyle = 'rgb(18 22 42 / 0.85)'
        g.beginPath()
        g.ellipse(X(l, 1), target.y, lane * 0.36, lane * 0.2, 0, 0, 7)
        g.fill()
        g.stroke()
        g.fillStyle = 'rgb(180 187 208 / 0.9)'
        g.font = `700 ${lane * 0.24}px "Sofia Sans Variable", sans-serif`
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        g.fillText(LANES[l], X(l, near.k), Math.min(H - 12, near.y - 4))
      }

      for (let i = events.length - 1; i >= 0; i--) {
        const e = events[i]
        const ahead = e.beat - beat
        if (ahead > AHEAD || ahead < -0.5 || e.beat < largada - 1e-6) continue
        const v = seen.get(i)
        const p = at(v && v.v !== 'erro' ? Math.max(0, ahead) : ahead)
        const fadeIn = Math.min(1, (AHEAD - ahead) / 1.6)
        const flash = v ? Math.min(1, (now - v.at) / 380) : 0
        g.globalAlpha = Math.max(0, fadeIn * (v ? (v.v === 'erro' ? 0.28 : 1 - flash) : 1))
        const full = !e.chord || i === 0 || events[i - 1].chord !== e.chord || e.beat % meter === 0
        const ls = e.notes.map((n) => n.string)
        const lo = Math.min(...ls)
        const hi = Math.max(...ls)
        const r = lane * 0.4 * p.k * (v && v.v !== 'erro' ? 1 + flash * 0.7 : 1)
        if (e.notes.length > 1) {
          g.fillStyle = v ? V_COLOR[v.v] : e.stroke === 'u' ? 'rgb(155 107 255 / 0.85)' : 'rgb(239 231 210 / 0.85)'
          const h = lane * (full ? 0.13 : 0.2) * p.k
          g.beginPath()
          g.roundRect(X(lo, p.k) - r * 0.9, p.y - h / 2, X(hi, p.k) - X(lo, p.k) + r * 1.8, h, h / 2)
          g.fill()
        }
        if (full) for (const n of e.notes) {
          const x = X(n.string, p.k)
          const color = v ? V_COLOR[v.v] : FINGER_COLORS[n.finger]
          g.fillStyle = 'rgb(0 0 0 / 0.45)'
          g.beginPath()
          g.ellipse(x, p.y + r * 0.26, r, r * 0.6, 0, 0, 7)
          g.fill()
          g.fillStyle = color
          g.beginPath()
          g.ellipse(x, p.y - r * 0.08, r, r * 0.6, 0, 0, 7)
          g.fill()
          g.strokeStyle = 'rgb(255 255 255 / 0.5)'
          g.lineWidth = 2 * p.k
          g.beginPath()
          g.ellipse(x, p.y - r * 0.14, r * 0.8, r * 0.44, 0, 3.4, 6)
          g.stroke()
          g.fillStyle = '#161a29'
          g.font = `800 ${r * 0.86}px "Sofia Sans Variable", sans-serif`
          g.fillText(String(n.fret), x, p.y - r * 0.02)
        }
        if (full && e.chord) {
          g.fillStyle = '#efe7d2'
          g.textAlign = 'right'
          g.font = `650 ${lane * 0.62 * p.k}px "Grenze Gotisch Variable", serif`
          g.fillText(e.chord, X(-0.95, p.k), p.y)
          g.textAlign = 'center'
        }
      }
      g.globalAlpha = 1
      if (live.current.playing && [...seen.values()].some((v) => now - v.at < 400)) requestAnimationFrame(draw)
    }
    const ro = new ResizeObserver(() => {
      const box = canvas.parentElement!
      const d = Math.min(devicePixelRatio, 2)
      W = box.clientWidth
      H = box.clientHeight
      canvas.width = W * d
      canvas.height = H * d
      g.setTransform(d, 0, 0, d, 0, 0)
      draw()
    })
    ro.observe(canvas.parentElement!)
    const offFrame = frame.on((b, de) => {
      beat = b
      largada = de
      draw()
    })
    const offOutcome = outcome.on((i, o) => (o === null ? seen.clear() : seen.set(i, { v: o.v, at: performance.now() })))
    void document.fonts?.ready.then(draw)
    return () => {
      ro.disconnect()
      offFrame()
      offOutcome()
    }
  }, [chart, frame, outcome, live])
  return <canvas ref={ref} role="img" aria-label="Pista com as próximas notas" />
}

/** O que aconteceu com a última nota, em duas linhas. */
function Feedback({ s }: { s: HudState }) {
  const [last, setLast] = useState<{ i: number; o: Outcome } | null>(null)
  const { outcome, chart } = s
  useEffect(() => outcome.on((i, o) => setLast(o ? { i, o } : null)), [outcome])
  const event = last && chart.events[last.i]
  if (!last || !event) return null
  const { titulo, texto } = explain(last.o, event, s.c.mode === 'toque')
  return <div className={`feedback ${last.o.v}`} aria-live="off"><strong key={last.i}>{titulo}</strong><span>{texto}</span></div>
}

const Pill = ({ on, set, off, children }: { on: boolean; set: (v: boolean) => void; off?: boolean; children: ReactNode }) => (
  <button className="pill" aria-pressed={on} disabled={off} onClick={() => set(!on)}>{children}</button>
)

/**
 * Tela de tocar: a guitarra em cima, a pista de seis cordas vindo na direção de quem toca,
 * o público de um lado, o multiplicador do outro e os controles embaixo.
 */
export function Estrada({ s, input, canGuide, linha }: { s: HudState; input: ReactNode; canGuide: boolean; /** Mostra a linha do tempo; `de` é o primeiro compasso. */ linha?: { de: number } }) {
  const { c, tally, playing } = s
  const x = multiplier(tally.combo)
  const scored = c.mode !== 'livre'
  const wide = useMedia('(min-width: 1000px)')
  const pills = (
    <>
      <Pill on={c.click} set={c.setClick}>Metrônomo</Pill>
      <Pill on={c.drums} set={c.setDrums}>Bateria</Pill>
      <Pill on={c.guide && canGuide} set={c.setGuide} off={!canGuide}>Guitarra-guia</Pill>
      <Pill on={c.loop && !scored} set={c.setLoop} off={playing || scored}>Repetir</Pill>
    </>
  )
  return (
    <div className="estrada">
      <div className="estrada-guitar">
        <Guitar3D ref={s.guitar} marks={s.marks} frets={s.frets} hold views={!playing} label="Guitarra mostrando onde apertar" />
      </div>
      <div className="estrada-lane">
        <Highway s={s} />
        {s.count > 0 && <strong key={s.count} className="count-in" aria-hidden>{s.count}</strong>}
      </div>
      <Dedos marks={s.marks} />
      {scored && (
        <>
          <div className="estrada-crowd" aria-hidden>
            <Icon name="chifres" size={76} />
            <div className="crowd-bar"><i style={{ transform: `scaleY(${s.crowd})`, background: s.crowd > 0.66 ? 'var(--verde)' : s.crowd > 0.33 ? 'var(--enxofre)' : 'var(--sangue)' }} /></div>
            <span>Público</span>
          </div>
          <div className="estrada-combo" aria-hidden>
            <strong key={x} className={`x${x}`}>{x}x</strong>
            <div className="combo-dots">{Array.from({ length: 10 }, (_, i) => <i key={i} className={x === 4 || i < tally.combo % 10 ? 'on' : ''} />)}</div>
            <span>{tally.combo} seguidas</span>
            <Feedback s={s} />
          </div>
        </>
      )}
      <div className="estrada-bar">
        {linha && <Linha s={s} de={linha.de} />}
        <button className="play" onClick={c.toggle} aria-label={playing ? 'Parar' : 'Tocar'}><Glyph name={playing ? 'parar' : 'tocar'} size={26} /></button>
        <div className="stepper" role="group" aria-label="Velocidade">
          <button onClick={() => c.step(-1)} disabled={c.slowest} aria-label="Mais devagar"><Glyph name="menos" /></button>
          <span><strong>{Math.round(c.speed * 100)}%</strong><small>{Math.round(s.chart.bpm * c.speed)} bpm</small></span>
          <button onClick={() => c.step(1)} disabled={c.fastest} aria-label="Mais rápido"><Glyph name="mais" /></button>
        </div>
        {wide ? <div className="pills">{pills}</div> : <details className="estrada-more"><summary>Ajustes</summary><div className="pills">{pills}</div></details>}
        <div className="estrada-input">{input}</div>
        <BotaoTelaCheia />
      </div>
    </div>
  )
}

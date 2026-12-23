import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { segundosEm } from '../../music/relogio'
import type { HudState } from './types'

const relogio = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
/** Acima disto os nomes dos acordes se atropelam; o balão continua dizendo qual é. */
const CABEM = 24

/**
 * Linha do tempo da música: um bloco por compasso. Clicar, arrastar ou usar as setas leva para o começo do compasso,
 * que é de onde dá para entrar tocando. `de` é o número do primeiro compasso, quando só um trecho está sendo treinado.
 */
export function Linha({ s, de = 0 }: { s: HudState; de?: number }) {
  const { chart, frame, respostas, vai, c } = s
  const trilho = useRef<HTMLDivElement>(null)
  const agulha = useRef<HTMLElement>(null)
  const total = Math.max(1, Math.ceil(chart.beats / chart.meter))
  const [aqui, setAqui] = useState(0)
  /** Compasso sob o ponteiro. `segura` é o arraste em andamento: a música só pula quando solta. */
  const [mira, setMira] = useState<{ n: number; segura: boolean } | null>(null)
  const seg = (tempos: number) => (segundosEm(chart, tempos) - segundosEm(chart, 0)) / c.speed

  const acordes = useMemo(() => Array.from({ length: total }, (_, n) => {
    const dentro = chart.events.filter((e) => e.chord && Math.floor(e.beat / chart.meter) === n).map((e) => e.chord!)
    return [...new Set(dentro)].join(' ')
  }), [chart, total])
  /** Com gravação, há compassos em que a cifra não chega e só a banda toca. */
  const cheios = useMemo(() => new Set(chart.events.map((e) => Math.floor(e.beat / chart.meter))), [chart])
  const notas = useMemo(() => {
    const out = Array.from({ length: total }, () => ({ certas: 0, erradas: 0 }))
    respostas.forEach((o, i) => {
      const b = o && out[Math.floor(chart.events[i]?.beat / chart.meter)]
      if (b) b[o.v === 'erro' ? 'erradas' : 'certas']++
    })
    return out
  }, [respostas, chart, total])

  useEffect(() => frame.on((beat, largada) => {
    const b = Math.min(chart.beats, Math.max(0, beat, largada))
    agulha.current?.style.setProperty('left', `${(b / (total * chart.meter)) * 100}%`)
    setAqui(Math.min(total - 1, Math.floor(b / chart.meter + 1e-6)))
  }), [frame, chart, total])

  const em = (e: PointerEvent) => {
    const r = trilho.current!.getBoundingClientRect()
    return Math.min(total - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * total)))
  }
  const pula = (n: number) => vai(Math.min(total - 1, Math.max(0, n)) * chart.meter)
  const nome = (n: number) => `Compasso ${de + n + 1}${acordes[n] ? `, ${acordes[n]}` : ''}`
  return (
    <div className="linha">
      <span className="linha-tempo">{relogio(seg(aqui * chart.meter))}</span>
      <div
        ref={trilho} className={`linha-trilho ${total > CABEM ? 'muitos' : ''}`} role="slider" tabIndex={0} aria-label="Linha do tempo da música"
        aria-valuemin={1} aria-valuemax={total} aria-valuenow={aqui + 1} aria-valuetext={`${nome(aqui)}, de ${de + total}`}
        onPointerDown={(e) => {
          if (e.button) return
          e.currentTarget.setPointerCapture?.(e.pointerId)
          setMira({ n: em(e), segura: true })
        }}
        onPointerMove={(e) => setMira((m) => ({ n: em(e), segura: !!m?.segura }))}
        onPointerUp={(e) => {
          if (!mira?.segura) return
          pula(em(e))
          setMira(e.pointerType === 'mouse' ? { n: em(e), segura: false } : null)
        }}
        onPointerCancel={() => setMira(null)}
        onPointerLeave={() => setMira((m) => (m?.segura ? m : null))}
        onKeyDown={(e) => {
          const n = { ArrowLeft: aqui - 1, ArrowDown: aqui - 1, ArrowRight: aqui + 1, ArrowUp: aqui + 1, PageDown: aqui - 4, PageUp: aqui + 4, Home: 0, End: total - 1 }[e.key]
          if (n === undefined) return
          e.preventDefault()
          pula(n)
        }}
      >
        {notas.map((b, n) => (
          <i key={n} className={`${chart.marcas && !cheios.has(n) ? 'vazio' : ''} ${n === aqui ? 'aqui' : ''} ${b.erradas ? 'errou' : b.certas ? 'certo' : ''} ${mira?.n === n ? 'mira' : ''}`}>
            {total <= CABEM && acordes[n] !== acordes[n - 1] && acordes[n]}
          </i>
        ))}
        <b ref={agulha} className="linha-agulha" />
        {mira && <span className="linha-balao" style={{ left: `${((mira.n + 0.5) / total) * 100}%` }}>{nome(mira.n)}</span>}
      </div>
      <span className="linha-tempo">{relogio(seg(chart.beats))}</span>
    </div>
  )
}

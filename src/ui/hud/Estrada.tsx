import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { explain, type Outcome } from '../../audio/judge'
import { useStore } from '../../state/store'
import { Dedos } from '../Dedos'
import { Glyph } from '../Glyph'
import { Guitar3D } from '../Guitar3D'
import { useMedia } from '../hooks'
import { Icon } from '../Icon'
import { BotaoTelaCheia } from '../telaCheia'
import { BotaoPista } from './AjustesPista'
import { Linha } from './Linha'
import { Pista } from './pista/Pista'
import { BotaoVolumes } from './Volumes'
import { FOGO, multiplier, type HudState } from './types'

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
 * Tela de tocar: a guitarra em cima, a pista de seis cordas no meio,
 * o público de um lado, o multiplicador do outro e os controles embaixo.
 */
export function Estrada({ s, input, canGuide, linha, gravacao }: { s: HudState; input: ReactNode; canGuide: boolean; /** Mostra a linha do tempo; `de` é o primeiro compasso. */ linha?: { de: number }; /** Liga e desliga a gravação da música. */ gravacao?: { on: boolean; set: (v: boolean) => void } }) {
  const { c, tally, playing } = s
  const x = multiplier(tally.combo)
  const scored = c.mode !== 'livre'
  const { sentido, efeitos } = useStore((x) => x.pista)
  const fogo = efeitos && playing && tally.cheias >= FOGO
  const wide = useMedia('(min-width: 1000px)')
  const pills = (
    <>
      {gravacao && <Pill on={gravacao.on} set={gravacao.set} off={playing}>Gravação</Pill>}
      <Pill on={c.click} set={c.setClick}>Metrônomo</Pill>
      <Pill on={c.drums} set={c.setDrums}>Bateria</Pill>
      <Pill on={c.guide && canGuide} set={c.setGuide} off={!canGuide}>Guitarra-guia</Pill>
      <Pill on={c.loop && !scored} set={c.setLoop} off={playing || scored}>Repetir</Pill>
    </>
  )
  return (
    <div className={`estrada ${sentido === 'horizontal' ? 'deitada' : ''} ${fogo ? 'em-chamas' : ''}`}>
      <div className="estrada-guitar">
        <Guitar3D ref={s.guitar} marks={s.marks} frets={s.frets} hold views={!playing} label="Guitarra mostrando onde apertar" />
      </div>
      <div className="estrada-lane">
        <Pista s={s} />
        {s.preparando && <strong className="preparando" role="status">Preparando a gravação...</strong>}
        {s.count > 0 && <strong key={s.count} className="count-in" aria-hidden>{s.count}</strong>}
      </div>
      <div className="estrada-placar">
        <Dedos marks={s.marks} />
        {scored && (
          <>
            <div className="estrada-crowd" aria-hidden>
              <Icon name="chifres" size={76} />
              <div className="crowd-bar"><i style={{ '--animo': s.crowd, background: s.crowd > 0.66 ? 'var(--verde)' : s.crowd > 0.33 ? 'var(--enxofre)' : 'var(--sangue)' } as CSSProperties} /></div>
              <span>Público</span>
            </div>
            <div className="estrada-combo" aria-hidden>
              <strong key={x} className={`x${x}`}>{x}x</strong>
              <div className="combo-dots">{Array.from({ length: 10 }, (_, i) => <i key={i} className={x === 4 || i < tally.combo % 10 ? 'on' : ''} />)}</div>
              <span>{fogo ? 'Pegando fogo!' : `${tally.combo} seguidas`}</span>
              <Feedback s={s} />
            </div>
          </>
        )}
      </div>
      <div className="estrada-bar">
        {linha && <Linha s={s} de={linha.de} />}
        <button className="play" onClick={c.toggle} aria-label={playing ? 'Parar' : 'Tocar'}><Glyph name={playing ? 'parar' : 'tocar'} size={26} /></button>
        <div className="stepper" role="group" aria-label="Velocidade">
          <button onClick={() => c.step(-1)} disabled={c.slowest} aria-label="Mais devagar"><Glyph name="menos" /></button>
          <span><strong>{Math.round(c.speed * 100)}%</strong><small>{Math.round(s.chart.bpm * c.speed)} bpm</small></span>
          <button onClick={() => c.step(1)} disabled={c.fastest} aria-label="Mais rápido"><Glyph name="mais" /></button>
        </div>
        {wide ? <div className="pills">{pills}</div> : <details className="estrada-more"><summary>Ajustes</summary><div className="pills">{pills}</div></details>}
        <BotaoVolumes gravacao={gravacao?.on} guia={c.guide && canGuide} bateria={c.drums} clique={c.click} />
        <BotaoPista />
        <div className="estrada-input">{input}</div>
        <BotaoTelaCheia />
      </div>
    </div>
  )
}

import { useMemo, useState, type ReactNode } from 'react'
import { sliceChart, type Chart } from '../music/chart'
import { log } from '../log/log'
import { useStore } from '../state/store'
import { AmpButton } from './Amp'
import { Glyph } from './Glyph'
import type { Recording } from '../audio/recording'
import { Stage } from './hud/Stage'
import type { Mode } from '../types/mode'
import { InputButton } from './InputPicker'
import { usePlayer } from './usePlayer'

const FEEL = [
  { score: 0.4, name: 'Travei bastante' },
  { score: 0.7, name: 'Quase lá' },
  { score: 1, name: 'Saiu limpo' },
]
const MODES: [Mode, string][] = [['free', 'Só tocar'], ['tap', 'Bater no ritmo'], ['mic', 'Ouvir minha guitarra']]
/** A gravação e o botão que a liga e desliga. Desligada, `som` não vem e o chart é o da banda do app. */
export type WithRecording = { sound?: Recording; on: boolean; set: (v: boolean) => void }
type Props = { chart: Chart; onDone: (score: number, how: { mode: Mode; bpm: number; hits?: [number, number] }) => void; onEvent?: (index: number) => void; /** Linha do tempo para ir a qualquer ponto. */ timeline?: boolean; recording?: WithRecording; children?: ReactNode }

/** Toca um chart na Estrada, avalia e, no fim, oferece treinar só o trecho que falhou. */
export function Player({ chart: full, onDone, onEvent, timeline, recording, children }: Props) {
  const [piece, setPiece] = useState<{ from: number; to: number; of: Chart } | null>(null)
  const part = piece?.of === full ? piece : null
  const chart = useMemo(() => (part ? sliceChart(full, part.from, part.to) : full), [full, part])
  const cable = useStore((s) => s.cable)
  const { hud, last, result, error, tap, start, setMode, setSpeed, stop } = usePlayer(chart, { ...(part ? { section: [part.from, part.to] } : { onEvent }), recording: recording?.sound })
  const { tally, playing, c } = hud
  const input = <>{c.mode === 'mic' && <InputButton listening={playing} />}<AmpButton /></>
  const again = <button className="link" onClick={() => void start()}><Glyph name="repeat" size={18} /> Tocar outra vez</button>
  const spot = result?.spot
  const done = (score: number) => onDone(score, { mode: c.mode, bpm: Math.round(chart.bpm * c.speed), ...(result?.score == null ? {} : { hits: [tally.perfect + tally.good, tally.perfect + tally.good + tally.miss] as [number, number] }) })
  const bars = (f: number, t: number) => `os compassos ${f + 1} e ${t}`
  return (
    <div className={`player ${playing ? 'playing' : ''}`}>
      {!playing && !result && (
        <div className="segmented" role="radiogroup" aria-label="Como avaliar">
          {MODES.map(([m, name]) => <button key={m} data-precisa={m === 'mic' ? 'device' : undefined} role="radio" aria-checked={c.mode === m} onClick={() => setMode(m)}>{name}</button>)}
        </div>
      )}
      {part && <p className="piece">Treinando só {bars(part.from, part.to)}. <button className="link" onClick={() => setPiece(null)}>Voltar para a música inteira</button></p>}
      <Stage s={hud} input={input} canGuide={c.mode !== 'mic' || cable} timeline={timeline ? { from: part?.from ?? 0 } : undefined} recording={recording} />
      {playing && c.mode === 'tap' && <button className="tap-pad" onPointerDown={tap}>Bata aqui no ritmo<span className="only-mouse">, ou use a barra de espaço</span></button>}
      {result && (
        <div className="player-result" role="status">
          {result.silent ? (
            <>
              <h3>Não ouvi nada</h3>
              <p>{c.mode === 'mic' ? 'Nenhum som da guitarra chegou, então esta vez não conta. Confira o cabo, o volume e a entrada escolhida.' : 'Nenhuma batida chegou, então esta vez não conta.'}</p>
              <div className="row">{c.mode === 'mic' && <InputButton listening={false} />}<button className="btn" onClick={() => void start()}>Tentar de novo</button></div>
            </>
          ) : result.score === null ? (
            <>
              <h3>Como foi?</h3>
              <p>Responda com sinceridade. Isso decide o que volta para a revisão.</p>
              <div className="row">
                {FEEL.map((f) => <button key={f.name} className="btn btn-line" onClick={() => { log.add({ type: 'self-rating', tid: last, target: 'play', score: f.score }); done(f.score) }}>{f.name}</button>)}
              </div>
              {again}
            </>
          ) : (
            <>
              <h3>{result.score >= 0.85 ? 'Demolidor' : result.score >= 0.55 ? 'Está ganhando corpo' : 'Baixe a velocidade e tente de novo'}</h3>
              <p>{Math.round(result.score * 100)}% no alvo: {tally.perfect} em cheio, {tally.good - tally.partial} quase no tempo, {tally.partial > 0 && `${tally.partial} com uma corda falhando, `}{tally.miss} {tally.miss === 1 ? 'errada' : 'erradas'}. Maior sequência: {tally.best}.{!!result.skipped && ` Você pulou ${result.skipped} ${result.skipped === 1 ? 'nota, que ficou' : 'notas, que ficaram'} fora da conta.`}</p>
              <div className="row">
                {part ? <button className="btn" onClick={() => setPiece(null)}>Voltar para a música inteira</button> : <button className="btn" onClick={() => done(result.score!)}>Continuar</button>}
                {!part && spot && (
                  <button className="btn btn-line" onClick={() => { setSpeed(0.6); setPiece({ ...spot, of: full }) }}>Treinar {bars(spot.from, spot.to)}, devagar</button>
                )}
              </div>
              {!part && spot && <p className="muted">Foi ali que você mais errou: {spot.misses} notas.</p>}
              {again}
            </>
          )}
        </div>
      )}
      {playing && c.loop && c.mode === 'free' && <button className="btn btn-line self-center player-stop" onClick={stop}>Terminei</button>}
      {error && <p className="error" role="alert">{error}</p>}
      {children}
    </div>
  )
}

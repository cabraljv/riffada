import { useMemo, useState, type ReactNode } from 'react'
import { sliceChart, type Chart } from '../music/chart'
import { log } from '../log/log'
import { useStore } from '../state/store'
import { BotaoAmpli } from './Ampli'
import { Glyph } from './Glyph'
import type { Gravacao } from '../audio/gravacao'
import { Estrada } from './hud/Estrada'
import type { Mode } from '../tipos/modo'
import { InputButton } from './InputPicker'
import { usePlayer } from './usePlayer'

const FEEL = [
  { nota: 0.4, nome: 'Travei bastante' },
  { nota: 0.7, nome: 'Quase lá' },
  { nota: 1, nome: 'Saiu limpo' },
]
const MODES: [Mode, string][] = [['livre', 'Só tocar'], ['toque', 'Bater no ritmo'], ['mic', 'Ouvir minha guitarra']]
/** A gravação e o botão que a liga e desliga. Desligada, `som` não vem e o chart é o da banda do app. */
export type ComGravacao = { som?: Gravacao; on: boolean; set: (v: boolean) => void }
type Props = { chart: Chart; onDone: (score: number, como: { mode: Mode; bpm: number; de?: [number, number] }) => void; onEvent?: (index: number) => void; /** Linha do tempo para ir a qualquer ponto. */ linha?: boolean; gravacao?: ComGravacao; children?: ReactNode }

/** Toca um chart na Estrada, avalia e, no fim, oferece treinar só o trecho que falhou. */
export function Player({ chart: full, onDone, onEvent, linha, gravacao, children }: Props) {
  const [piece, setPiece] = useState<{ from: number; to: number; of: Chart } | null>(null)
  const part = piece?.of === full ? piece : null
  const chart = useMemo(() => (part ? sliceChart(full, part.from, part.to) : full), [full, part])
  const cable = useStore((s) => s.cabo)
  const { hud, last, result, error, tap, start, setMode, setSpeed, stop } = usePlayer(chart, { ...(part ? { trecho: [part.from, part.to] } : { onEvent }), gravacao: gravacao?.som })
  const { tally, playing, c } = hud
  const input = <>{c.mode === 'mic' && <InputButton listening={playing} />}<BotaoAmpli /></>
  const again = <button className="link" onClick={() => void start()}><Glyph name="repetir" size={18} /> Tocar outra vez</button>
  const spot = result?.spot
  const done = (score: number) => onDone(score, { mode: c.mode, bpm: Math.round(chart.bpm * c.speed), ...(result?.score == null ? {} : { de: [tally.otimo + tally.bom, tally.otimo + tally.bom + tally.erro] as [number, number] }) })
  const bars = (f: number, t: number) => `os compassos ${f + 1} e ${t}`
  return (
    <div className={`player ${playing ? 'tocando' : ''}`}>
      {!playing && !result && (
        <div className="segmented" role="radiogroup" aria-label="Como avaliar">
          {MODES.map(([m, nome]) => <button key={m} data-precisa={m === 'mic' ? 'aparelho' : undefined} role="radio" aria-checked={c.mode === m} onClick={() => setMode(m)}>{nome}</button>)}
        </div>
      )}
      {part && <p className="piece">Treinando só {bars(part.from, part.to)}. <button className="link" onClick={() => setPiece(null)}>Voltar para a música inteira</button></p>}
      <Estrada s={hud} input={input} canGuide={c.mode !== 'mic' || cable} linha={linha ? { de: part?.from ?? 0 } : undefined} gravacao={gravacao} />
      {playing && c.mode === 'toque' && <button className="tap-pad" onPointerDown={tap}>Bata aqui no ritmo<span className="only-mouse">, ou use a barra de espaço</span></button>}
      {result && (
        <div className="player-result" role="status">
          {result.mudo ? (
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
                {FEEL.map((f) => <button key={f.nome} className="btn btn-line" onClick={() => { log.ev({ tipo: 'autoavaliacao', tid: last, alvo: 'tocar', nota: f.nota }); done(f.nota) }}>{f.nome}</button>)}
              </div>
              {again}
            </>
          ) : (
            <>
              <h3>{result.score >= 0.85 ? 'Demolidor' : result.score >= 0.55 ? 'Está ganhando corpo' : 'Baixe a velocidade e tente de novo'}</h3>
              <p>{Math.round(result.score * 100)}% no alvo: {tally.otimo} em cheio, {tally.bom - tally.parcial} quase no tempo, {tally.parcial > 0 && `${tally.parcial} com uma corda falhando, `}{tally.erro} {tally.erro === 1 ? 'errada' : 'erradas'}. Maior sequência: {tally.melhor}.{!!result.puladas && ` Você pulou ${result.puladas} ${result.puladas === 1 ? 'nota, que ficou' : 'notas, que ficaram'} fora da conta.`}</p>
              <div className="row">
                {part ? <button className="btn" onClick={() => setPiece(null)}>Voltar para a música inteira</button> : <button className="btn" onClick={() => done(result.score!)}>Continuar</button>}
                {!part && spot && (
                  <button className="btn btn-line" onClick={() => { setSpeed(0.6); setPiece({ ...spot, of: full }) }}>Treinar {bars(spot.from, spot.to)}, devagar</button>
                )}
              </div>
              {!part && spot && <p className="muted">Foi ali que você mais errou: {spot.erros} notas.</p>}
              {again}
            </>
          )}
        </div>
      )}
      {playing && c.loop && c.mode === 'livre' && <button className="btn btn-line self-center player-parar" onClick={stop}>Terminei</button>}
      {error && <p className="error" role="alert">{error}</p>}
      {children}
    </div>
  )
}

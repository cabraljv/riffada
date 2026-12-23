import { useEffect, useState, type RefObject } from 'react'
import { OuvidoDeAcorde } from '../audio/batida'
import { explain } from '../audio/judge'
import { taxaDe, type ChartEvent, type Note } from '../music/chart'
import { LIBRARY } from '../music/chords'
import { log } from '../log/log'
import { Glyph } from './Glyph'
import { InputButton } from './InputPicker'
import { useEscuta, useOuvir } from './treino/rodada'

const TODOS = LIBRARY.flatMap((g) => g.acordes)
type Dito = { n: number; v: 'otimo' | 'bom' | 'erro'; titulo: string; texto: string }

/**
 * Ouve a guitarra enquanto o acorde está na tela e diz como cada batida saiu. `calado` é até quando ignorar o som do
 * próprio app. `onSoou` diz se saiu limpo e se valeu como o acorde pedido, mesmo com uma corda falhando.
 * `semitons` é quanto a guitarra soa fora da afinação padrão (outra afinação, capotraste).
 */
export function OuveAcorde({ nome, notas, calado, onSoou, semitons = 0 }: { nome: string; notas: Pick<Note, 'string' | 'fret' | 'finger'>[]; calado: RefObject<number>; onSoou: (limpo: boolean, valeu: boolean, /** Corda que falhou, 0 = 6ª. */ falhou?: number) => void; semitons?: number }) {
  const [ouvir, setOuvir] = useOuvir()
  const [ear] = useState(() => new OuvidoDeAcorde())
  const [dito, setDito] = useState<Dito | null>(null)
  const [error, setError] = useState('')
  const ouvindo = useEscuta(ouvir && !error, (quadro) => {
    const f = semitons ? { ...quadro, rate: quadro.rate * taxaDe(semitons) } : quadro
    if (f.at < calado.current) return ear.reset()
    const b = ear.ouve(f, nome, notas, TODOS)
    if (!b) return
    if (!b.certa) {
      log.ev({ tipo: 'acorde', acorde: nome, como: 'ouvido', ok: false, soou: b.soou, ms: 0 })
      setDito((d) => ({ n: (d?.n ?? 0) + 1, v: 'erro', titulo: `Parece ${b.soou}`, texto: `Confira os dedos do ${nome}.` }))
      return
    }
    const d = b.deslize
    log.ev({ tipo: 'acorde', acorde: nome, como: 'ouvido', ok: true, ms: 0 })
    setDito((x) => ({ n: (x?.n ?? 0) + 1, ...(d ? { v: 'bom', ...explain({ v: 'bom', motivo: 'parcial', deslize: d }, { beat: 0, chord: nome, notes: notas } as unknown as ChartEvent) } : { v: 'otimo', titulo: `${nome} limpo`, texto: 'Todas as cordas soaram.' }) }))
    onSoou(!d, b.valeu, d ? 6 - d.corda : undefined)
  }, setError)
  useEffect(() => {
    ear.reset()
    setDito(null)
  }, [nome, notas, ear])

  if (!ouvir) return <button data-precisa="aparelho" className="btn btn-line" onClick={() => setOuvir(true)}><Glyph name="mic" /> Ouvir minha guitarra</button>
  return (
    <div className="ouve" data-precisa="aparelho">
      <div className={`ouve-dito ${dito?.v ?? ''}`} aria-live="polite">
        <strong key={dito?.n}>{error ? 'Não estou ouvindo' : dito ? dito.titulo : ouvindo ? `Toque o ${nome}` : 'Abrindo a entrada'}</strong>
        <span>{error || (dito ? dito.texto : 'Bata todas as cordas do acorde na sua guitarra.')}</span>
      </div>
      <div className="row">
        {error && <button className="pill" onClick={() => setError('')}>Tentar de novo</button>}
        <InputButton listening={ouvindo} trocavel />
        <button className="link" onClick={() => setOuvir(false)}>Parar de ouvir</button>
      </div>
    </div>
  )
}

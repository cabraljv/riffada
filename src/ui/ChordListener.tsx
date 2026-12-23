import { useEffect, useState, type RefObject } from 'react'
import { StrumEar } from '../audio/strum-ear'
import { explain } from '../audio/judge'
import { rateFor, type ChartEvent, type Note } from '../music/chart'
import { LIBRARY } from '../music/chords'
import { log } from '../log/log'
import { Glyph } from './Glyph'
import { InputButton } from './InputPicker'
import { useListen, useListenPref } from './useListen'

const ALL = LIBRARY.flatMap((g) => g.chords)
type Verdict = { n: number; v: 'perfect' | 'good' | 'miss'; title: string; text: string }

/**
 * Ouve a guitarra enquanto o acorde está na tela e diz como cada batida saiu. `calado` é até quando ignorar o som do
 * próprio app. `onSoou` diz se saiu limpo e se valeu como o acorde pedido, mesmo com uma corda falhando.
 * `semitons` é quanto a guitarra soa fora da afinação padrão (outra afinação, capotraste).
 */
export function ChordListener({ name, notes, mutedUntil, onHeard, semitones = 0 }: { name: string; notes: Pick<Note, 'string' | 'fret' | 'finger'>[]; mutedUntil: RefObject<number>; onHeard: (clean: boolean, counted: boolean, /** Corda que falhou, 0 = 6ª. */ failed?: number) => void; semitones?: number }) {
  const [listen, setListen] = useListenPref()
  const [ear] = useState(() => new StrumEar())
  const [said, setSaid] = useState<Verdict | null>(null)
  const [error, setError] = useState('')
  const listening = useListen(listen && !error, (raw) => {
    const f = semitones ? { ...raw, rate: raw.rate * rateFor(semitones) } : raw
    if (f.at < mutedUntil.current) return ear.reset()
    const b = ear.hear(f, name, notes, ALL)
    if (!b) return
    if (!b.right) {
      log.add({ type: 'chord', chord: name, how: 'heard', ok: false, heard: b.heardAs, ms: 0 })
      setSaid((d) => ({ n: (d?.n ?? 0) + 1, v: 'miss', title: `Parece ${b.heardAs}`, text: `Confira os dedos do ${name}.` }))
      return
    }
    const d = b.slip
    log.add({ type: 'chord', chord: name, how: 'heard', ok: true, ms: 0 })
    setSaid((x) => ({ n: (x?.n ?? 0) + 1, ...(d ? { v: 'good', ...explain({ v: 'good', reason: 'partial', slip: d }, { beat: 0, chord: name, notes: notes } as unknown as ChartEvent) } : { v: 'perfect', title: `${name} limpo`, text: 'Todas as cordas soaram.' }) }))
    onHeard(!d, b.counted, d ? 6 - d.string : undefined)
  }, setError)
  useEffect(() => {
    ear.reset()
    setSaid(null)
  }, [name, notes, ear])

  if (!listen) return <button data-precisa="device" className="btn btn-line" onClick={() => setListen(true)}><Glyph name="mic" /> Ouvir minha guitarra</button>
  return (
    <div className="listener" data-precisa="device">
      <div className={`listener-said ${said?.v ?? ''}`} aria-live="polite">
        <strong key={said?.n}>{error ? 'Não estou ouvindo' : said ? said.title : listening ? `Toque o ${name}` : 'Abrindo a entrada'}</strong>
        <span>{error || (said ? said.text : 'Bata todas as cordas do acorde na sua guitarra.')}</span>
      </div>
      <div className="row">
        {error && <button className="pill" onClick={() => setError('')}>Tentar de novo</button>}
        <InputButton listening={listening} switchable />
        <button className="link" onClick={() => setListen(false)}>Parar de ouvir</button>
      </div>
    </div>
  )
}

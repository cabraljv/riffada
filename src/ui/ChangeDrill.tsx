import { useEffect, useMemo, useRef, useState } from 'react'
import { ChordEar } from '../audio/chord-ear'
import { engine } from '../audio/engine'
import { drillKey } from '../data/exercises'
import { chordNotes } from '../music/chart'
import { log } from '../log/log'
import { useStore } from '../state/store'
import { ChordDiagram } from './ChordDiagram'
import { FingerList } from './FingerList'
import { Glyph } from './Glyph'
import { chordMarks, fretRange, Guitar3D, type GuitarHandle } from './Guitar3D'
import { useLatest } from './hooks'
import { InputButton } from './InputPicker'
import { useRoundClock } from './practice/round'
import { useListen, useListenPref } from './useListen'

export const changeKey = (a: string, b: string) => [a, b].sort().join(' / ')

/** Um minuto trocando entre dois acordes. Conta no toque ou sozinho, pelo microfone. */
export function ChangeDrill({ pair, seconds = 60, goal, tip, onDone }: { pair: [string, string]; seconds?: number; goal: number; tip: string; onDone: (score: number) => void }) {
  const [a, b] = pair
  const key = changeKey(a, b)
  const best = useStore((s) => s.changes[key] ?? 0)
  const record = useStore((s) => s.recordChange)
  const practiced = useStore((s) => s.practiced)
  const saveAttempt = useStore((s) => s.logAttempt)
  const [state, setState] = useState<'ready' | 'running' | 'end'>('ready')
  const [count, setCount] = useState(0)
  const [useMic, setUseMic] = useListenPref()
  const [ear] = useState(() => new ChordEar())
  const [prize, setPrize] = useState<{ isRecord: boolean; fans: number } | null>(null)
  const [error, setError] = useState('')
  const guitar = useRef<GuitarHandle>(null)
  const times = useRef<number[]>([])
  const now = count % 2 === 0 ? a : b
  const other = now === a ? b : a
  const marks = useMemo(() => ({ ...chordMarks(now), next: chordNotes(other).filter((n) => n.fret > 0) }), [now, other])
  const frets = useMemo(() => {
    const r = fretRange([...chordNotes(a), ...chordNotes(b)])
    return (r[1] <= 4 ? [1, 4] : r) as [number, number]
  }, [a, b])

  const listening = useListen(state === 'running' && useMic, (f) => {
    if (ear.feed(f, ref.current.now, [])?.ok) ref.current.change()
  }, (msg) => {
    setError(msg)
    setState('ready')
  })
  // O minuto só corre com a entrada aberta: a pergunta de permissão não come o tempo.
  const running = state === 'running' && (!useMic || listening)

  const change = () => {
    if (!running) return
    guitar.current?.strum(chordNotes(now), !useMic)
    times.current.push(Math.round(performance.now()))
    setCount((c) => c + 1)
  }
  const ref = useLatest({ change, now, count })

  const finish = () => {
    const n = ref.current.count
    setState('end')
    const clean = n >= goal * 0.7
    practiced(a, clean)
    practiced(b, clean)
    const t = times.current
    log.add({ type: 'change', from: a, to: b, how: useMic ? 'heard' : 'tap', changes: n, seconds: seconds, gaps: t.slice(1).map((x, k) => x - t[k]) })
    if (n > 0) saveAttempt(drillKey('changes', key), { v: Math.round((n * 60) / seconds), judgedBy: useMic ? 'mic' : 'free' }, false)
    setPrize(record(key, n))
  }
  const left = useRoundClock(running, seconds, finish, () => {
    setError('O minuto parou porque você saiu da tela.')
    setState('ready')
  })

  // Um clique por segundo dá o pulso; ouvindo a guitarra ele atrapalharia.
  useEffect(() => {
    if (!running || useMic) return
    let click = Math.ceil(engine.now)
    const id = setInterval(() => {
      while (click < engine.now + 0.2) engine.click(click++, false)
    }, 100)
    return () => clearInterval(id)
  }, [running, useMic])

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat || state !== 'running') return
      e.preventDefault()
      ref.current.change()
    }
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space' && state === 'running') e.preventDefault()
    }
    addEventListener('keydown', down)
    addEventListener('keyup', up)
    return () => {
      removeEventListener('keydown', down)
      removeEventListener('keyup', up)
    }
  }, [state, ref])

  const begin = () => {
    engine.start()
    setError('')
    times.current = []
    setCount(0)
    ear.reset()
    setPrize(null)
    setState('running')
  }

  return (
    <div className="lesson-split">
      <div className="lesson-stage">
        <Guitar3D ref={guitar} marks={marks} frets={frets} hold label={`Troca entre ${a} e ${b}. Agora: ${now}`} />
      </div>
      <div className="lesson-side drill">
        <h2>{a} e {b}</h2>
        <div className="drill-pair">
          {[a, b].map((c) => <div key={c} className={state === 'running' && now === c ? 'now' : ''}><ChordDiagram name={c} width={104} /><strong>{c}</strong></div>)}
        </div>
        {state !== 'end' && <FingerList marks={marks} open={false} />}
        {state === 'end' && prize ? (
          <div className="player-result" role="status">
            <h3>{count} trocas em {seconds} segundos</h3>
            <p>{prize.isRecord ? 'Novo recorde seu.' : `Seu recorde é ${best}.`} {count >= goal ? 'Meta batida.' : `A meta é ${goal}, e ela pode esperar.`} Você ganhou {prize.fans} fãs.</p>
            <div className="row">
              <button className="btn btn-line" onClick={begin}><Glyph name="repeat" /> De novo</button>
              <button className="btn" onClick={() => onDone(Math.min(1, 0.4 + (0.6 * count) / goal))}>Continuar</button>
            </div>
          </div>
        ) : state === 'running' ? (
          <>
            <div className="drill-score"><strong>{count}</strong><span>{running ? `${Math.ceil(left)} s` : 'Abrindo a entrada'}</span></div>
            <div className="meter"><i style={{ transform: `scaleX(${left / seconds})` }} /></div>
            {useMic ? <p className="hint">Toque o {now}. O app conta sozinho quando reconhece.</p> : <button className="tap-pad" onPointerDown={change} onKeyDown={(e) => { if (e.key === 'Enter') change() }}>Troquei para {other}</button>}
          </>
        ) : (
          <>
            <p className="tip">{tip}</p>
            <p>Bata um acorde, troque, bata o outro. A cada troca limpa, toque no botão ou na barra de espaço. Meta: {goal} trocas.{best > 0 && ` Seu recorde: ${best}.`}</p>
            <label data-precisa="device" className="switch"><input type="checkbox" checked={useMic} onChange={(e) => setUseMic(e.target.checked)} /> Contar ouvindo a guitarra</label>
            {useMic && <InputButton listening={false} />}
            <button className="btn" onClick={begin}>Começar o minuto</button>
          </>
        )}
        {error && <p className="error" role="alert">{error}</p>}
      </div>
    </div>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import { CHORD_OK, chordMatch, chroma } from '../audio/detect'
import { engine } from '../audio/engine'
import { mic, micError } from '../audio/mic'
import { chordNotes } from '../music/chart'
import { log } from '../log/log'
import { useStore } from '../state/store'
import { ChordDiagram } from './ChordDiagram'
import { Glyph } from './Glyph'
import { chordMarks, fretRange, Guitar3D, type GuitarHandle } from './Guitar3D'
import { useLatest } from './hooks'

export const changeKey = (a: string, b: string) => [a, b].sort().join(' / ')

/** Um minuto trocando entre dois acordes. Conta no toque ou sozinho, pelo microfone. */
export function ChangeDrill({ pair, seconds = 60, goal, tip, onDone }: { pair: [string, string]; seconds?: number; goal: number; tip: string; onDone: (score: number) => void }) {
  const [a, b] = pair
  const key = changeKey(a, b)
  const best = useStore((s) => s.trocas[key] ?? 0)
  const record = useStore((s) => s.recordChange)
  const practiced = useStore((s) => s.practiced)
  const [state, setState] = useState<'pronto' | 'valendo' | 'fim'>('pronto')
  const [left, setLeft] = useState(seconds)
  const [count, setCount] = useState(0)
  const [useMic, setUseMic] = useState(false)
  const [prize, setPrize] = useState<{ recorde: boolean; fas: number } | null>(null)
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

  const change = () => {
    if (state !== 'valendo') return
    guitar.current?.strum(chordNotes(now), !useMic)
    times.current.push(Math.round(performance.now()))
    setCount((c) => c + 1)
  }
  const ref = useLatest({ change, now, count })

  const finish = () => {
    const n = ref.current.count
    setState('fim')
    const clean = n >= goal * 0.7
    practiced(a, clean)
    practiced(b, clean)
    const t = times.current
    log.ev({ tipo: 'troca', de: a, para: b, como: useMic ? 'ouvido' : 'toque', trocas: n, segundos: seconds, intervalos: t.slice(1).map((x, k) => x - t[k]) })
    setPrize(record(key, n))
  }
  const end = useLatest(finish)

  useEffect(() => {
    if (state !== 'valendo') return
    const t0 = performance.now()
    let click = Math.ceil(engine.now)
    const id = setInterval(() => {
      const rest = seconds - (performance.now() - t0) / 1000
      setLeft(Math.max(0, rest))
      while (!useMic && click < engine.now + 0.2) engine.click(click++, false)
      if (rest <= 0) end.current()
    }, 100)
    return () => clearInterval(id)
  }, [state, seconds, end, useMic])

  useEffect(() => {
    if (state !== 'valendo' || !useMic) return
    let stop: (() => void) | null = null
    let gone = false
    let good = 0
    let last = 0
    mic.listen((f) => {
      if (f.at - last < 0.05) return
      last = f.at
      good = f.level > 0.008 && chordMatch(chroma(f.samples, f.rate), ref.current.now) >= CHORD_OK ? good + 1 : 0
      if (good === 2) ref.current.change()
    }).then((s) => (gone ? s() : (stop = s)), (e) => {
      setError(micError(e))
      setUseMic(false)
      setState('pronto')
    })
    return () => {
      gone = true
      stop?.()
    }
  }, [state, useMic, ref])

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat || state !== 'valendo') return
      e.preventDefault()
      ref.current.change()
    }
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space' && state === 'valendo') e.preventDefault()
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
    setLeft(seconds)
    setPrize(null)
    setState('valendo')
  }

  return (
    <div className="lesson-split">
      <div className="lesson-stage">
        <Guitar3D ref={guitar} marks={marks} frets={frets} hold label={`Troca entre ${a} e ${b}. Agora: ${now}`} />
      </div>
      <div className="lesson-side drill">
        <h2>{a} e {b}</h2>
        <div className="drill-pair">
          {[a, b].map((c) => <div key={c} className={state === 'valendo' && now === c ? 'now' : ''}><ChordDiagram name={c} width={104} /><strong>{c}</strong></div>)}
        </div>
        {state === 'fim' && prize ? (
          <div className="player-result" role="status">
            <h3>{count} trocas em {seconds} segundos</h3>
            <p>{prize.recorde ? 'Novo recorde seu.' : `Seu recorde é ${best}.`} {count >= goal ? 'Meta batida.' : `A meta desta lição é ${goal}, mas ela pode esperar.`} Você ganhou {prize.fas} fãs.</p>
            <div className="row">
              <button className="btn btn-line" onClick={begin}><Glyph name="repetir" /> De novo</button>
              <button className="btn" onClick={() => onDone(Math.min(1, 0.4 + (0.6 * count) / goal))}>Continuar</button>
            </div>
          </div>
        ) : state === 'valendo' ? (
          <>
            <div className="drill-score"><strong>{count}</strong><span>{Math.ceil(left)} s</span></div>
            <div className="meter"><i style={{ transform: `scaleX(${left / seconds})` }} /></div>
            {useMic ? <p className="hint">Toque o {now}. O app conta sozinho quando reconhece.</p> : <button className="tap-pad" onPointerDown={change} onKeyDown={(e) => { if (e.key === 'Enter') change() }}>Troquei para {other}</button>}
          </>
        ) : (
          <>
            <p className="tip">{tip}</p>
            <p>Bata um acorde, troque, bata o outro. A cada troca limpa, toque no botão ou na barra de espaço. Meta: {goal} trocas.{best > 0 && ` Seu recorde: ${best}.`}</p>
            <label data-precisa="aparelho" className="switch"><input type="checkbox" checked={useMic} onChange={(e) => setUseMic(e.target.checked)} /> Contar ouvindo a guitarra</label>
            <button className="btn" onClick={begin}>Começar o minuto</button>
          </>
        )}
        {error && <p className="error" role="alert">{error}</p>}
      </div>
    </div>
  )
}

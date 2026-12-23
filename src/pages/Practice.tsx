import { useEffect, useMemo, useRef, useState } from 'react'
import { engine } from '../audio/engine'
import { riff } from '../music/chart'
import { LIBRARY } from '../music/chords'
import { grooveChart, pairForToday, setlist } from '../music/setlist'
import { go, href } from '../router'
import { dayKey, rustyChords } from '../state/progress'
import { getSave, useStore } from '../state/store'
import { ChangeDrill } from '../ui/ChangeDrill'
import { Glyph } from '../ui/Glyph'
import { touchActivity, usePracticeClock } from '../ui/hooks'
import { Icon } from '../ui/Icon'
import { Player } from '../ui/Player'
import { Tuner } from '../ui/Tuner'

export function Practice() {
  const save = useStore()
  const list = useMemo(() => setlist(getSave()), [save.chords, save.trocas]) // eslint-disable-line react-hooks/exhaustive-deps
  const today = dayKey()
  const done = save.setlist.dia === today ? save.setlist.feitos : []
  const rusty = rustyChords(save.chords)
  const minutes = Math.floor((save.dias[today] ?? 0) / 60)
  const next = list.find((i) => !done.includes(i.id))
  return (
    <div className="page">
      <header className="page-head">
        <h1>Setlist de hoje</h1>
        <p>{minutes === 0 ? `Sua meta é de ${save.meta} minutos. Comece pela primeira da lista.` : minutes >= save.meta ? `${minutes} minutos tocados. Meta do dia batida.` : `${minutes} de ${save.meta} minutos tocados.`}</p>
        <div className="meter meter-big"><i style={{ transform: `scaleX(${Math.min(1, minutes / save.meta)})` }} /></div>
      </header>
      <ol className="setlist">
        {list.map((i) => {
          const ok = done.includes(i.id)
          return (
            <li key={i.id} className={ok ? 'done' : i === next ? 'next' : ''}>
              <a href={href(...i.rota)}>
                <Icon name={i.icon} size={68} loop={i === next} />
                <span><strong>{i.titulo}</strong><small>{i.texto}</small></span>
                <em>{ok ? <Glyph name="certo" /> : `${i.minutos} min`}</em>
              </a>
            </li>
          )
        })}
      </ol>
      {rusty.length > 0 && (
        <section className="rusty">
          <Icon name="ferrugem" size={72} />
          <div>
            <h2>Enferrujando</h2>
            <p>Faz tempo que você não toca {rusty.length > 1 ? 'estes acordes' : 'este acorde'}. Uma passada rápida resolve.</p>
            <div className="chips">{rusty.slice(0, 8).map((c) => <a key={c} href={href('acordes', c)}>{c}</a>)}</div>
          </div>
        </section>
      )}
      <h2>Ferramentas</h2>
      <div className="tools">
        <a href={href('treino', 'afinador')}><Icon name="afinador" size={96} /><strong>Afinador</strong></a>
        <a href={href('treino', 'metronomo')}><Icon name="metronomo" size={96} /><strong>Metrônomo</strong></a>
        <a href={href('treino', 'trocas')}><Icon name="ampulheta" size={96} /><strong>Troca de acordes</strong></a>
        <a href={href('treino', 'batida')}><Icon name="bateria" size={96} /><strong>Batida com a banda</strong></a>
      </div>
    </div>
  )
}

function Metronome() {
  const [bpm, setBpm] = useState(80)
  const [beats, setBeats] = useState(4)
  const [on, setOn] = useState(false)
  const [beat, setBeat] = useState(-1)
  const taps = useRef<number[]>([])
  const rate = useRef({ bpm, beats })
  rate.current = { bpm, beats }
  useEffect(() => {
    if (!on) return
    engine.start()
    let next = engine.now + 0.1
    let n = 0
    const timers = new Set<number>()
    const id = setInterval(() => {
      touchActivity()
      while (next < engine.now + 0.15) {
        const b = n % rate.current.beats
        engine.click(next, b === 0)
        const t = window.setTimeout(() => { setBeat(b); timers.delete(t) }, Math.max(0, (next - engine.now) * 1000))
        timers.add(t)
        next += 60 / rate.current.bpm
        n++
      }
    }, 25)
    return () => {
      clearInterval(id)
      timers.forEach(clearTimeout)
      setBeat(-1)
    }
  }, [on])
  const tap = () => {
    const now = performance.now()
    taps.current = [...taps.current.filter((t) => now - t < 3000), now].slice(-6)
    const t = taps.current
    if (t.length >= 3) setBpm(Math.round(Math.min(220, Math.max(40, 60000 / ((t[t.length - 1] - t[0]) / (t.length - 1))))))
  }
  return (
    <div className="metronome">
      <div className="beats">{Array.from({ length: beats }, (_, i) => <i key={i} className={i === beat ? 'on' : ''} />)}</div>
      <p className="metronome-bpm"><strong>{bpm}</strong> batidas por minuto</p>
      <input type="range" min={40} max={220} value={bpm} onChange={(e) => setBpm(+e.target.value)} aria-label="Batidas por minuto" />
      <div className="row">
        <button className="btn btn-line" onClick={() => setBpm(Math.max(40, bpm - 5))}>Menos 5</button>
        <button className="btn" onClick={() => setOn(!on)}><Glyph name={on ? 'parar' : 'tocar'} /> {on ? 'Parar' : 'Tocar'}</button>
        <button className="btn btn-line" onClick={() => setBpm(Math.min(220, bpm + 5))}>Mais 5</button>
      </div>
      <div className="row">
        <div className="segmented" role="radiogroup" aria-label="Tempos por compasso">
          {[2, 3, 4, 6].map((n) => <button key={n} role="radio" aria-checked={beats === n} onClick={() => setBeats(n)}>{n} tempos</button>)}
        </div>
        <button className="link" onClick={tap}>Bater o andamento</button>
      </div>
    </div>
  )
}

const SPIDER = riff('6:1*1 6:2*1 6:3*1 6:4*1 5:1*1 5:2*1 5:3*1 5:4*1 4:1*1 4:2*1 4:3*1 4:4*1 3:1*1 3:2*1 3:3*1 3:4*1 2:1*1 2:2*1 2:3*1 2:4*1 1:1*1 1:2*1 1:3*1 1:4*1 1:4*1 1:3*1 1:2*1 1:1*1 2:4*1 2:3*1 2:2*1 2:1*1 3:4*1 3:3*1 3:2*1 3:1*1 4:4*1 4:3*1 4:2*1 4:1*1 5:4*1 5:3*1 5:2*1 5:1*1 6:4*1 6:3*1 6:2*1 6:1*1', { bpm: 90, drums: 'lento', tone: 'limpo' })

export function PracticeTool({ tool, args }: { tool: string; args: string[] }) {
  usePracticeClock()
  const check = useStore((s) => s.checkSetlist)
  const chords = useStore((s) => s.chords)
  const finishSong = useStore((s) => s.finishSong)
  const [pair, setPair] = useState<[string, string]>(() => (args.length === 2 ? [args[0], args[1]] : pairForToday(getSave())))
  const groove = useMemo(() => grooveChart(Object.keys(getSave().chords)), [])
  const [round, setRound] = useState(0)
  const all = LIBRARY.flatMap((g) => g.acordes)
  const back = (item: string) => {
    check(item)
    go('treino')
  }
  const names: Record<string, string> = { afinador: 'Afinador', metronomo: 'Metrônomo', trocas: 'Troca de acordes', aranha: 'Aranha', batida: 'Batida com a banda' }
  return (
    <div className="page page-tool">
      <header className="tool-head">
        <a className="round" href={href('treino')} aria-label="Voltar para o treino"><Glyph name="voltar" /></a>
        <h1>{names[tool] ?? 'Treino'}</h1>
      </header>
      {tool === 'afinador' && <div className="lesson-single"><Tuner onAllTuned={() => check('afinar')} /><button className="btn btn-line" onClick={() => back('afinar')}>Já está afinada</button></div>}
      {tool === 'metronomo' && <Metronome />}
      {tool === 'aranha' && <Player chart={SPIDER} onDone={() => back('aranha')} />}
      {tool === 'batida' && <Player chart={groove} onDone={(s) => { finishSong(s); back('batida') }} />}
      {tool === 'trocas' && (
        <>
          <div className="pair-pick">
            {[0, 1].map((k) => (
              <label key={k}>{k === 0 ? 'De' : 'Para'}
                <select value={pair[k]} onChange={(e) => { setPair((p) => (k === 0 ? [e.target.value, p[1]] : [p[0], e.target.value])); setRound((r) => r + 1) }}>
                  {[...new Set([...Object.keys(chords), ...pair, ...all])].map((c) => <option key={c} disabled={c === pair[1 - k]}>{c}</option>)}
                </select>
              </label>
            ))}
          </div>
          <ChangeDrill key={round} pair={pair} goal={30} tip="Solte a pressão, mova os dedos juntos e pouse. Limpo primeiro, rápido depois." onDone={() => back('troca')} />
        </>
      )}
      {!names[tool] && <a className="btn" href={href('treino')}>Voltar para o treino</a>}
    </div>
  )
}

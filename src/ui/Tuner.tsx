import { useEffect, useRef, useState } from 'react'
import { detectPitch } from '../audio/detect'
import { engine } from '../audio/engine'
import { mic, micError } from '../audio/mic'
import { freqToMidi, STRING_NAMES, STRING_SPOKEN, stringNumber, TUNING } from '../music/theory'
import { log } from '../log/log'
import { tempoVisivel } from '../log/tempo'
import { Glyph } from './Glyph'

/** Afinador: ouve pelo microfone ou toca a nota de referência. */
export function Tuner({ onAllTuned }: { onAllTuned?: () => void }) {
  const [on, setOn] = useState(false)
  const [error, setError] = useState('')
  const [read, setRead] = useState<{ string: number; cents: number } | null>(null)
  const [ok, setOk] = useState<boolean[]>(Array(6).fill(false))
  const hold = useRef({ string: -1, since: 0 })
  const smooth = useRef<number[]>([])

  useEffect(() => {
    if (!on) return
    let stop: (() => void) | null = null
    let gone = false
    const t0 = tempoVisivel()
    let silent = 0
    let last = 0
    mic.listen((f) => {
      if (f.at - last < 0.05) return
      last = f.at
      const p = detectPitch(f.samples, f.rate)
      if (!p || p.clarity < 0.85) {
        if (++silent > 25) setRead(null)
        smooth.current = []
        return
      }
      silent = 0
      const midi = freqToMidi(p.freq)
      let string = 0
      TUNING.forEach((t, i) => {
        if (Math.abs(t - midi) < Math.abs(TUNING[string] - midi)) string = i
      })
      if (Math.abs(TUNING[string] - midi) > 4) return
      if (hold.current.string !== string) {
        hold.current = { string, since: f.at }
        smooth.current = []
      }
      smooth.current = [...smooth.current.slice(-6), (midi - TUNING[string]) * 100]
      const cents = [...smooth.current].sort((a, b) => a - b)[Math.floor(smooth.current.length / 2)]
      setRead({ string, cents })
      if (Math.abs(cents) > 6) hold.current.since = f.at
      else if (f.at - hold.current.since > 0.5) setOk((o) => (o[string] ? o : o.map((x, i) => x || i === string)))
    }).then((s) => (gone ? s() : (stop = s)), (e) => {
      setError(micError(e))
      setOn(false)
    })
    return () => {
      gone = true
      stop?.()
      log.ev({ tipo: 'ferramenta', nome: 'afinador', ms: tempoVisivel() - t0 })
    }
  }, [on])

  const all = ok.every(Boolean)
  useEffect(() => {
    if (all) onAllTuned?.()
  }, [all]) // eslint-disable-line react-hooks/exhaustive-deps

  const cents = read ? Math.round(read.cents) : 0
  const tuned = read && Math.abs(cents) <= 6
  return (
    <div className={`tuner ${tuned ? 'tuned' : ''}`}>
      <svg viewBox="0 0 320 170" className="tuner-dial" aria-hidden>
        {Array.from({ length: 21 }, (_, i) => {
          const a = ((i - 10) * 6.5 * Math.PI) / 180
          const r = i === 10 ? 118 : i % 5 === 0 ? 126 : 132
          return <line key={i} x1={160 + Math.sin(a) * r} y1={160 - Math.cos(a) * r} x2={160 + Math.sin(a) * 144} y2={160 - Math.cos(a) * 144} className={i === 10 ? 'mid' : ''} />
        })}
        <g style={{ transform: `rotate(${Math.max(-50, Math.min(50, cents)) * 1.3}deg)`, transformOrigin: '160px 160px' }} className={read ? 'needle' : 'needle off'}>
          <path d="M156 160L160 34l4 126z" />
        </g>
        <circle cx="160" cy="160" r="9" className="hub" />
      </svg>
      <p className="tuner-note" aria-live="polite">
        {read ? (
          <>
            <strong>{STRING_NAMES[read.string].toUpperCase()}</strong>
            <span>{tuned ? 'Afinada' : cents < 0 ? 'Baixa, aperte a tarraxa' : 'Alta, solte a tarraxa'}</span>
          </>
        ) : (
          <span>{all ? 'As seis cordas estão afinadas.' : on ? 'Toque uma corda solta por vez' : 'Ligue a escuta ou toque uma nota de referência'}</span>
        )}
      </p>
      <div className="tuner-strings">
        {TUNING.map((_, i) => (
          <button key={i} className={`${ok[i] ? 'ok' : ''} ${read?.string === i ? 'now' : ''}`} onClick={() => engine.pluck(i, 0, { tone: 'limpo', vel: 0.8 })} aria-label={`Ouvir a ${stringNumber(i)}ª corda, ${STRING_SPOKEN[i]}${ok[i] ? ', afinada' : ''}`}>
            {ok[i] ? <Glyph name="certo" size={20} /> : STRING_NAMES[i].toUpperCase()}
            <small>{stringNumber(i)}ª</small>
          </button>
        ))}
      </div>
      <button data-precisa="aparelho" className={`btn ${on ? 'btn-line' : ''}`} onClick={() => { setError(''); setOn(!on) }}>
        <Glyph name={on ? 'parar' : 'mic'} /> {on ? 'Parar de ouvir' : 'Ouvir a guitarra'}
      </button>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  )
}

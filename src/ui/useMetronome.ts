import { useEffect, useRef, useState } from 'react'
import { Metronome } from '../audio/metronome'
import { log } from '../log/log'
import { tempoVisivel } from '../log/tempo'
import { touchActivity } from './hooks'

export function useMetronome(bpm: number, beats: number) {
  const [on, setOn] = useState(false)
  const [beat, setBeat] = useState(-1)
  const m = useRef<Metronome>(null)
  m.current ??= new Metronome(bpm, beats, (b) => {
    setBeat(b)
    if (b >= 0) touchActivity()
  })
  useEffect(() => {
    Object.assign(m.current!, { bpm, beats })
  }, [bpm, beats])
  useEffect(() => {
    const it = m.current!
    if (!on) return
    const t0 = tempoVisivel()
    it.start()
    return () => {
      it.stop()
      log.ev({ tipo: 'ferramenta', nome: 'metronomo', ms: tempoVisivel() - t0, dados: { bpm: it.bpm, tempos: it.beats } })
    }
  }, [on])
  return { on, toggle: () => setOn(!on), beat }
}

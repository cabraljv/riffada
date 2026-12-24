import { useEffect, useRef, useState } from 'react'
import { Metronome } from '../audio/metronome'
import { log } from '../log/log'
import { visibleTime } from '../log/visible-time'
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
    const t0 = visibleTime()
    it.start()
    return () => {
      it.stop()
      log.add({ type: 'tool', name: 'metronome', ms: visibleTime() - t0, data: { bpm: it.bpm, beats: it.beats } })
    }
  }, [on])
  return { on, toggle: () => setOn(!on), beat }
}

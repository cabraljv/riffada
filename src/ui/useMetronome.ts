import { useEffect, useRef, useState } from 'react'
import { Metronome } from '../audio/metronome'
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
    if (on) it.start()
    return () => it.stop()
  }, [on])
  return { on, toggle: () => setOn(!on), beat }
}

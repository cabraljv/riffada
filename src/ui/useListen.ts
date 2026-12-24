import { useEffect, useState } from 'react'
import { mic, micProblem, type MicFrame } from '../audio/mic'
import type { AudioInput } from '../types/sound'
import * as content from './content'
import { touchActivity, useLatest } from './hooks'
import { useJudging } from './useJudging'

type Options = {
  /** Listens to this device; with no `id`, the default one. Changing it reopens. */
  input?: AudioInput
  /** Changing this number tries to open again, after an error. */
  attempt?: number
}

/**
 * How a component listens to the guitar. Opens the input while `on` and returns whether it is listening yet. `onError`
 * gets a sentence ready to show, both when the input does not open and when the cable comes out midway.
 */
export function useListen(on: boolean, onFrame: (f: MicFrame) => void, onError: (msg: string) => void, { input, attempt = 0 }: Options = {}): boolean {
  const [ready, setReady] = useState(false)
  const live = useLatest({ onFrame, onError })
  useEffect(() => {
    if (!on) return
    let stop: (() => void) | null = null
    let gone = false
    const handleFrame = (f: MicFrame) => {
      if (f.onset) touchActivity()
      if (!gone) live.current.onFrame(f)
    }
    const lost = () => {
      if (gone) return
      setReady(false)
      live.current.onError(content.problem({ t: 'disconnected' }))
    }
    void (async () => {
      try {
        if (input) await mic.select(input.id ? input : null)
        // The person may have left the screen while the browser was asking for permission.
        if (gone) return
        const s = await mic.listen(handleFrame, lost)
        if (gone) return s()
        stop = s
        setReady(true)
      } catch (e) {
        if (!gone) live.current.onError(content.problem(micProblem(e)))
      }
    })()
    return () => {
      gone = true
      stop?.()
      setReady(false)
    }
  }, [on, input, attempt, live])
  return on && ready
}

/** Whether to listen to the guitar in the exercises and chords. It is the choice for practice, separate from the one for songs. */
export function useListenPref(): [boolean, (v: boolean) => void] {
  const [mode, setMode] = useJudging('practice')
  return [mode === 'mic', (v) => setMode(v ? 'mic' : 'free')]
}

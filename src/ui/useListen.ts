import { useEffect, useState } from 'react'
import { mic, micProblem, type MicFrame } from '../audio/mic'
import { useStore } from '../state/store'
import type { AudioInput } from '../types/sound'
import * as content from './content'
import { touchActivity, useLatest } from './hooks'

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

/** The preference for listening to the guitar, the same as in the rest of the app. */
export function useListenPref(): [boolean, (v: boolean) => void] {
  const mode = useStore((s) => s.judging)
  const set = useStore((s) => s.set)
  return [mode === 'mic', (v) => set({ judging: v ? 'mic' : 'free' })]
}

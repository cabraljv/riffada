import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { bandScript, playNow, sequence, player, type Script, type Touch } from '../../audio/theory-sounds'
import type { Band, Track, Voice } from '../../music/snippet'
import { useLatest, useReducedMotion } from '../hooks'

/** What is sounding now. It changes per note, not per frame. */
export const useNowPlaying = () => useSyncExternalStore(player.subscribe, () => player.state)
export const usePlayingId = (id: string) => {
  const e = useNowPlaying()
  return e?.id === id ? e : null
}

/** The tone holds for the whole lesson and stays chosen until the app closes. */
let voice: Voice = 'clean'
const listeners = new Set<() => void>()
export const tone = {
  get current() {
    return voice
  },
  change(v: Voice) {
    voice = v
    listeners.forEach((f) => f())
  },
}
export const useDemoTone = () => useSyncExternalStore((f) => { listeners.add(f); return () => void listeners.delete(f) }, () => voice)

export const playNote = (m: number, o?: Touch) => playNow([m], voice, o)
export const playChord = (ms: number[], o?: Touch) => playNow(ms, voice, { dur: 1.2, ...o })
/** Plays it, or stops it if this is what is already playing. */
export const toggle = (id: string, act: () => Script) => (player.state?.id === id ? player.stop() : player.play(act()))
export const playTrack = (id: string, f: Track) => toggle(id, () => sequence(id, f, voice))
export const playBand = (id: string, chords: number[][], o?: Band) => toggle(id, () => bandScript(id, chords, o))

/** Calls `f` on every frame while `on`. Nothing goes through React. */
export function useFrames(on: boolean, f: (seconds: number) => void) {
  const now = useLatest(f)
  useEffect(() => {
    if (!on) return
    let raf = requestAnimationFrame(function advance(t) {
      now.current(t / 1000)
      raf = requestAnimationFrame(advance)
    })
    return () => cancelAnimationFrame(raf)
  }, [on, now])
}

/** A needle that runs from 0 to 100% of the width of its parent along with the sound. */
export function useNeedle(id: string, duration: number) {
  const ref = useRef<HTMLElement>(null)
  const on = usePlayingId(id) !== null
  useFrames(on, () => {
    const p = player.position()
    if (ref.current && p !== null) ref.current.style.transform = `translateX(${Math.min(1, Math.max(0, p / duration)) * 100}%)`
  })
  return ref
}

/** Holds for a moment what the person has just played, so the screen responds to the touch. */
export function usePulse(ms = 420) {
  const [v, set] = useState<number[]>([])
  const t = useRef(0)
  useEffect(() => () => clearTimeout(t.current), [])
  const hits = useCallback((notes: number[]) => {
    clearTimeout(t.current)
    set(notes)
    t.current = window.setTimeout(() => set([]), ms)
  }, [ms])
  return [v, hits] as const
}

/** Continuous motion only for those who want it. */
export const useMotion = () => !useReducedMotion()

import { useEffect, useRef, useState, type RefObject } from 'react'
import { useStore } from '../state/store'

export function useMedia(query: string) {
  const [on, set] = useState(() => matchMedia(query).matches)
  useEffect(() => {
    const m = matchMedia(query)
    const f = () => set(m.matches)
    f()
    m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }, [query])
  return on
}
export const useReducedMotion = () => useMedia('(prefers-reduced-motion: reduce)')

export function useWidth(ref: RefObject<HTMLElement | null>) {
  const [w, set] = useState(0)
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => set(Math.round(e.contentRect.width)))
    ro.observe(ref.current!)
    return () => ro.disconnect()
  }, [ref])
  return w
}

let lastActivity = 0
export const touchActivity = () => (lastActivity = Date.now())
for (const e of ['pointerdown', 'keydown']) addEventListener(e, touchActivity, { passive: true })

/** Counts practice time while the page is open and the person is active. */
export function usePracticeClock() {
  const add = useStore((s) => s.addSeconds)
  useEffect(() => {
    const STEP = 5
    const id = setInterval(() => {
      if (document.visibilityState === 'visible' && Date.now() - lastActivity < 90_000) add(STEP)
    }, STEP * 1000)
    return () => clearInterval(id)
  }, [add])
}

/** Keeps the newest version of a value without running effects again. */
export function useLatest<T>(value: T) {
  const ref = useRef(value)
  useEffect(() => {
    ref.current = value
  })
  return ref
}

/** The screen must not go dark while both hands are on the guitar. */
export function useWakeLock(on: boolean) {
  useEffect(() => {
    if (!on || !navigator.wakeLock) return
    let lock: WakeLockSentinel | null = null
    let gone = false
    navigator.wakeLock.request('screen').then((l) => (gone ? void l.release() : (lock = l)), () => {})
    return () => {
      gone = true
      void lock?.release()
    }
  }, [on])
}

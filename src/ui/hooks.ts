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

/** Conta o tempo de treino enquanto a página está aberta e a pessoa está ativa. */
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

/** Guarda a versão mais nova de uma função sem refazer efeitos. */
export function useLatest<T>(value: T) {
  const ref = useRef(value)
  useEffect(() => {
    ref.current = value
  })
  return ref
}

/** A tela não pode apagar com as duas mãos na guitarra. */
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

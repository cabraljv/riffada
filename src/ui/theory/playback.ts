import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { bandScript, playNow, streak, player, type Script, type Touch } from '../../audio/theory-sounds'
import type { Band, Track, Voice } from '../../music/snippet'
import { useLatest, useReducedMotion } from '../hooks'

/** O que está soando agora. Muda por nota, não por quadro. */
export const useNowPlaying = () => useSyncExternalStore(player.subscribe, () => player.state)
export const usePlayingId = (id: string) => {
  const e = useNowPlaying()
  return e?.id === id ? e : null
}

/** O timbre vale para a lição toda e fica escolhido até fechar o app. */
let voice: Voice = 'clean'
const queue = new Set<() => void>()
export const tone = {
  get current() {
    return voice
  },
  change(v: Voice) {
    voice = v
    queue.forEach((f) => f())
  },
}
export const useDemoTone = () => useSyncExternalStore((f) => { queue.add(f); return () => void queue.delete(f) }, () => voice)

export const playNote = (m: number, o?: Touch) => playNow([m], voice, o)
export const playChord = (ms: number[], o?: Touch) => playNow(ms, voice, { dur: 1.2, ...o })
/** Toca ou, se já é este que está tocando, para. */
export const toggle = (id: string, act: () => Script) => (player.state?.id === id ? player.stop() : player.play(act()))
export const playTrack = (id: string, f: Track) => toggle(id, () => streak(id, f, voice))
export const playBand = (id: string, chords: number[][], o?: Band) => toggle(id, () => bandScript(id, chords, o))

/** Chama `f` a cada quadro enquanto `on`. Nada passa pelo React. */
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

/** Agulha que corre de 0 a 100% da largura do pai junto com o som. */
export function useNeedle(id: string, duration: number) {
  const ref = useRef<HTMLElement>(null)
  const on = usePlayingId(id) !== null
  useFrames(on, () => {
    const p = player.position()
    if (ref.current && p !== null) ref.current.style.transform = `translateX(${Math.min(1, Math.max(0, p / duration)) * 100}%)`
  })
  return ref
}

/** Guarda por um instante o que a pessoa acabou de tocar, para a tela responder ao toque. */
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

/** Movimento contínuo só para quem quer. */
export const useMotion = () => !useReducedMotion()

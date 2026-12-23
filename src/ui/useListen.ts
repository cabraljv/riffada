import { useEffect, useState } from 'react'
import { DISCONNECTED, mic, micError, type MicFrame } from '../audio/mic'
import { useStore } from '../state/store'
import type { AudioInput } from '../types/sound'
import { touchActivity, useLatest } from './hooks'

type Options = {
  /** Passa a ouvir este aparelho; sem `id`, o padrão. Trocar reabre. */
  input?: AudioInput
  /** Mudar este número tenta abrir de novo, depois de um erro. */
  attempt?: number
}

/**
 * O jeito de um componente ouvir a guitarra. Abre a entrada enquanto `on` e devolve se já está ouvindo. `onErro` recebe
 * uma frase pronta para mostrar, tanto se a entrada não abrir quanto se o cabo sair no meio.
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
      live.current.onError(DISCONNECTED)
    }
    void (async () => {
      try {
        if (input) await mic.select(input.id ? input : null)
        // A pessoa pode ter saído da tela enquanto o navegador pedia permissão.
        if (gone) return
        const s = await mic.listen(handleFrame, lost)
        if (gone) return s()
        stop = s
        setReady(true)
      } catch (e) {
        if (!gone) live.current.onError(micError(e))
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

/** Preferência de ouvir a guitarra, a mesma do resto do app. */
export function useListenPref(): [boolean, (v: boolean) => void] {
  const mode = useStore((s) => s.judging)
  const set = useStore((s) => s.set)
  return [mode === 'mic', (v) => set({ judging: v ? 'mic' : 'free' })]
}

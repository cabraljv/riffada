import { useEffect, useState } from 'react'
import { DESCONECTADA, mic, micError, type MicFrame } from '../audio/mic'
import { useStore } from '../state/store'
import type { AudioInput } from '../tipos/som'
import { touchActivity, useLatest } from './hooks'

type Opcoes = {
  /** Passa a ouvir este aparelho; sem `id`, o padrão. Trocar reabre. */
  entrada?: AudioInput
  /** Mudar este número tenta abrir de novo, depois de um erro. */
  vez?: number
}

/**
 * O jeito de um componente ouvir a guitarra. Abre a entrada enquanto `on` e devolve se já está ouvindo. `onErro` recebe
 * uma frase pronta para mostrar, tanto se a entrada não abrir quanto se o cabo sair no meio.
 */
export function useEscuta(on: boolean, onFrame: (f: MicFrame) => void, onErro: (msg: string) => void, { entrada, vez = 0 }: Opcoes = {}): boolean {
  const [ready, setReady] = useState(false)
  const live = useLatest({ onFrame, onErro })
  useEffect(() => {
    if (!on) return
    let stop: (() => void) | null = null
    let gone = false
    const quadro = (f: MicFrame) => {
      if (f.onset) touchActivity()
      if (!gone) live.current.onFrame(f)
    }
    const perdeu = () => {
      if (gone) return
      setReady(false)
      live.current.onErro(DESCONECTADA)
    }
    void (async () => {
      try {
        if (entrada) await mic.select(entrada.id ? entrada : null)
        // A pessoa pode ter saído da tela enquanto o navegador pedia permissão.
        if (gone) return
        const s = await mic.listen(quadro, perdeu)
        if (gone) return s()
        stop = s
        setReady(true)
      } catch (e) {
        if (!gone) live.current.onErro(micError(e))
      }
    })()
    return () => {
      gone = true
      stop?.()
      setReady(false)
    }
  }, [on, entrada, vez, live])
  return on && ready
}

/** Preferência de ouvir a guitarra, a mesma do resto do app. */
export function useOuvir(): [boolean, (v: boolean) => void] {
  const mode = useStore((s) => s.avaliar)
  const set = useStore((s) => s.set)
  return [mode === 'mic', (v) => set({ avaliar: v ? 'mic' : 'livre' })]
}

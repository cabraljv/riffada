import { useEffect, useSyncExternalStore } from 'react'
import { Glyph } from './Glyph'

/** Quem saiu da tela cheia não quer voltar para ela a cada música. Vale até recarregar a página. */
let dismissed = false
const isFullscreen = () => typeof document !== 'undefined' && !!document.fullscreenElement
const isSupported = () => typeof document !== 'undefined' && !!document.fullscreenEnabled

const requestFullscreen = () => void document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {})

export function toggleFullscreen() {
  if (isFullscreen()) return void document.exitFullscreen().catch(() => {})
  dismissed = false
  requestFullscreen()
}

/** Ao começar a tocar no computador, o jogo toma a tela. Precisa vir de um clique ou tecla. */
export function enterFullscreen() {
  if (dismissed || isFullscreen() || !isSupported() || !matchMedia('(min-width: 900px) and (pointer: fine)').matches) return
  requestFullscreen()
}

const subscribe = (f: () => void) => {
  document.addEventListener('fullscreenchange', f)
  return () => document.removeEventListener('fullscreenchange', f)
}
const useIsFullscreen = () => useSyncExternalStore(subscribe, isFullscreen)

/** Tecla F em qualquer tela. */
export function useFullscreenKey() {
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'f' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest('input:not([type=checkbox], [type=range]), textarea, select')) return
      toggleFullscreen()
    }
    const onExit = () => {
      if (!isFullscreen()) dismissed = true
    }
    addEventListener('keydown', key)
    document.addEventListener('fullscreenchange', onExit)
    return () => {
      removeEventListener('keydown', key)
      document.removeEventListener('fullscreenchange', onExit)
    }
  }, [])
}

export function FullscreenButton({ className = 'round' }: { className?: string }) {
  const on = useIsFullscreen()
  if (!isSupported()) return null
  return (
    <button className={`fullscreen-button ${className}`} onClick={toggleFullscreen} title="Tela cheia (F)" aria-label={on ? 'Sair da tela cheia' : 'Tela cheia'}>
      <Glyph name={on ? 'shrink' : 'expand'} size={22} />
    </button>
  )
}

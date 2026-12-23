import { useEffect, useSyncExternalStore } from 'react'
import { t } from '../i18n'
import { Glyph } from './Glyph'

/** Whoever left full screen does not want to go back to it on every song. Holds until the page is reloaded. */
let dismissed = false
const isFullscreen = () => typeof document !== 'undefined' && !!document.fullscreenElement
const isSupported = () => typeof document !== 'undefined' && !!document.fullscreenEnabled

const requestFullscreen = () => void document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {})

export function toggleFullscreen() {
  if (isFullscreen()) return void document.exitFullscreen().catch(() => {})
  dismissed = false
  requestFullscreen()
}

/** When playing starts on a computer, the game takes over the screen. It has to come from a click or a key. */
export function enterFullscreen() {
  if (dismissed || isFullscreen() || !isSupported() || !matchMedia('(min-width: 900px) and (pointer: fine)').matches) return
  requestFullscreen()
}

const subscribe = (f: () => void) => {
  document.addEventListener('fullscreenchange', f)
  return () => document.removeEventListener('fullscreenchange', f)
}
const useIsFullscreen = () => useSyncExternalStore(subscribe, isFullscreen)

/** The F key on any screen. */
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
  const words = t.player.fullscreen
  return (
    <button className={`fullscreen-button ${className}`} onClick={toggleFullscreen} title={words.hint} aria-label={on ? words.exit : words.enter}>
      <Glyph name={on ? 'shrink' : 'expand'} size={22} />
    </button>
  )
}

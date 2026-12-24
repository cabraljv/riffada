import { useEffect } from 'react'
import { engine } from '../audio/engine'
import { mic, micProblem } from '../audio/mic'
import { monitor } from '../audio/monitor'
import { useStore } from '../state/store'
import type { Save } from '../types/save'

/** Only with a device chosen by name: the "system default" may become the laptop microphone when the cable comes out. */
export const canMonitor = (s: Pick<Save, 'cable' | 'input'>) => s.cable && !!s.input.id

/** Keeps the guitar sounding in the headphones on any screen, for as long as the person wants. Cable only: a microphone would feed back. */
export function useMonitor() {
  const settings = useStore((s) => s.monitor)
  const allowed = useStore(canMonitor)
  const on = settings.on && allowed
  useEffect(() => monitor.configure({ ...settings, on }), [settings, on])
  useEffect(() => {
    engine.live = on
    if (!on) return
    let closeInput: (() => void) | null = null
    let gone = false
    let busy = false
    const listener = () => {}
    // The browser only lets sound out after a click or a key. It is also the time to try again, if the cable had come out.
    const open = () => {
      engine.start()
      if (busy || (closeInput && mic.isOpen)) return
      busy = true
      void mic.listen(listener).then((f) => {
        closeInput = f
        monitor.error = null
        if (gone) f()
        busy = false
      }, (e: unknown) => {
        monitor.error = micProblem(e)
        // Whoever denied access does not want to be asked again on every click: it asks again when the sound is turned back on.
        busy = e instanceof DOMException && e.name === 'NotAllowedError'
      })
    }
    open()
    addEventListener('pointerdown', open)
    addEventListener('keydown', open)
    return () => {
      gone = true
      removeEventListener('pointerdown', open)
      removeEventListener('keydown', open)
      monitor.error = null
      closeInput?.()
    }
  }, [on])
}

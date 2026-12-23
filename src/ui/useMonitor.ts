import { useEffect } from 'react'
import { engine } from '../audio/engine'
import { mic, micError } from '../audio/mic'
import { monitor } from '../audio/monitor'
import { useStore } from '../state/store'
import type { Save } from '../types/save'

/** Só com um aparelho escolhido pelo nome: o "padrão do sistema" pode virar o microfone do notebook quando o cabo sai. */
export const canMonitor = (s: Pick<Save, 'cable' | 'input'>) => s.cable && !!s.input.id

/** Mantém a guitarra soando no fone em qualquer tela, enquanto a pessoa quiser. Só com cabo: no microfone daria microfonia. */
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
    // O navegador só solta som depois de um clique ou tecla. É também a hora de tentar de novo, se o cabo tinha saído.
    const open = () => {
      engine.start()
      if (busy || (closeInput && mic.isOpen)) return
      busy = true
      void mic.listen(listener).then((f) => {
        closeInput = f
        monitor.error = ''
        if (gone) f()
        busy = false
      }, (e: unknown) => {
        monitor.error = micError(e)
        // Quem negou o acesso não quer a pergunta de novo a cada clique: volta a pedir ao religar o som.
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
      monitor.error = ''
      closeInput?.()
    }
  }, [on])
}

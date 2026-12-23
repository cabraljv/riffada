import { useEffect } from 'react'
import { log, keepStorage, screenOf } from '../log/log'
import { visibleTime } from '../log/visible-time'
import { useRoute } from '../router'

/** Uma vez por app: abre a sessão e mede quanto tempo se passa em cada tela. */
export function useScreenLog() {
  const route = useRoute()
  useEffect(() => {
    log.session()
    keepStorage()
    void log.prune()
  }, [])
  const key = screenOf(route)
  useEffect(() => {
    let t0 = visibleTime()
    const close = () => {
      const ms = visibleTime() - t0
      t0 += ms
      if (ms > 0) log.add({ type: 'screen', route: key.split('/'), ms })
    }
    // Ao sair do app pode não haver outra chance de anotar: a mesma visita vira mais de um registro.
    const onHidden = () => {
      if (!document.hidden) return
      close()
      void log.flush()
    }
    document.addEventListener('visibilitychange', onHidden)
    return () => {
      document.removeEventListener('visibilitychange', onHidden)
      close()
    }
  }, [key])
}

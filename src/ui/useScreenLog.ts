import { useEffect } from 'react'
import { log, keepStorage, screenOf } from '../log/log'
import { visibleTime } from '../log/visible-time'
import { useRoute } from '../router'

/** Once per app: opens the session and measures how long is spent on each screen. */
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
    // When leaving the app there may be no other chance to write it down: the same visit becomes more than one record.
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

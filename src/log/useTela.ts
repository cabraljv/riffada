import { useEffect } from 'react'
import { useRoute } from '../router'
import { log, manter, telaDe } from './log'

/** Uma vez por app: abre a sessão e mede quanto tempo se passa em cada tela. */
export function useTela() {
  const rota = useRoute()
  useEffect(() => {
    log.sessao()
    manter()
    void log.podar()
  }, [])
  const chave = telaDe(rota)
  useEffect(() => {
    const t0 = Date.now()
    return () => log.ev({ tipo: 'tela', rota: chave.split('/'), ms: Date.now() - t0 })
  }, [chave])
}

import { useEffect } from 'react'
import { log, manter, telaDe } from '../log/log'
import { tempoVisivel } from '../log/tempo'
import { useRoute } from '../router'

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
    let t0 = tempoVisivel()
    const fecha = () => {
      const ms = tempoVisivel() - t0
      t0 += ms
      if (ms > 0) log.ev({ tipo: 'tela', rota: chave.split('/'), ms })
    }
    // Ao sair do app pode não haver outra chance de anotar: a mesma visita vira mais de um registro.
    const oculta = () => {
      if (!document.hidden) return
      fecha()
      void log.gravar()
    }
    document.addEventListener('visibilitychange', oculta)
    return () => {
      document.removeEventListener('visibilitychange', oculta)
      fecha()
    }
  }, [chave])
}

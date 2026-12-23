import { useEffect, useMemo, useState } from 'react'
import { decodifica, Gravacao } from '../audio/gravacao'
import { ligacaoDe } from '../data/gravacoes'
import type { Ligacao } from '../tipos/gravacao'

type Achada = { ligacao: Ligacao; audio: Promise<AudioBuffer> }

/**
 * A gravação de uma música pronta, quando o servidor a entrega para esta pessoa. Sem ela (fora da rede, sem conta com
 * acesso), devolve null e a música toca com a banda do app, sem avisar de erro. `soa` é quantos semitons a guitarra
 * soa acima da cifra original.
 */
export function useGravacao(id: string, soa: number) {
  const [achada, setAchada] = useState<Achada | null>(null)
  useEffect(() => {
    const larga = new AbortController()
    setAchada(null)
    void (async () => {
      const ligacao = await ligacaoDe(id)
      if (!ligacao || larga.signal.aborted) return
      const r = await fetch(`/api/gravacoes/${ligacao.arquivo}?v=${ligacao.sha256.slice(0, 8)}`, { signal: larga.signal })
      // Um servidor que não conhece o endereço responde com a página do app.
      if (!r.ok || r.headers.get('content-type')?.startsWith('text/')) return
      const audio = r.arrayBuffer().then(decodifica)
      // Quem espera por ela é o botão de tocar; até lá uma falha não pode virar erro solto na página.
      audio.catch(() => {})
      setAchada({ ligacao, audio })
    })().catch(() => {})
    return () => larga.abort()
  }, [id])
  return useMemo(() => achada && { ligacao: achada.ligacao, gravacao: new Gravacao(achada.audio, soa - achada.ligacao.tom - achada.ligacao.desafino) }, [achada, soa])
}

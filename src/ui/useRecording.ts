import { useEffect, useMemo, useState } from 'react'
import { decode, Recording } from '../audio/recording'
import { recordingLink } from '../data/recordings'
import type { RecordingLink } from '../types/recording'

type Found = { link: RecordingLink; audio: Promise<AudioBuffer> }

/**
 * A gravação de uma música pronta, quando o servidor a entrega para esta pessoa. Sem ela (fora da rede, sem conta com
 * acesso), devolve null e a música toca com a banda do app, sem avisar de erro. `soa` é quantos semitons a guitarra
 * soa acima da cifra original.
 */
export function useStorageStatus(id: string, shift: number) {
  const [found, setFound] = useState<Found | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    setFound(null)
    void (async () => {
      const link = await recordingLink(id)
      if (!link || controller.signal.aborted) return
      const r = await fetch(`/api/gravacoes/${link.file}?v=${link.sha256.slice(0, 8)}`, { signal: controller.signal })
      // Um servidor que não conhece o endereço responde com a página do app.
      if (!r.ok || r.headers.get('content-type')?.startsWith('text/')) return
      const audio = r.arrayBuffer().then(decode)
      // Quem espera por ela é o botão de tocar; até lá uma falha não pode virar erro solto na página.
      audio.catch(() => {})
      setFound({ link, audio })
    })().catch(() => {})
    return () => controller.abort()
  }, [id])
  return useMemo(() => found && { link: found.link, recording: new Recording(found.audio, shift - found.link.shift - found.link.detune) }, [found, shift])
}

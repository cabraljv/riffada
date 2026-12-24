import { useEffect, useMemo, useState } from 'react'
import { decode, Recording } from '../audio/recording'
import { recordingLink } from '../data/recordings'
import type { RecordingLink } from '../types/recording'

type Found = { link: RecordingLink; audio: Promise<AudioBuffer> }

/**
 * The recording of a song of the app, when the server hands it to this person. Without it (out of the network, no
 * account with access), returns null and the song plays with the app's band, with no error shown. `shift` is how many
 * semitones the guitar sounds above the original chord sheet.
 */
export function useRecording(id: string, shift: number) {
  const [found, setFound] = useState<Found | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    setFound(null)
    void (async () => {
      const link = await recordingLink(id)
      if (!link || controller.signal.aborted) return
      const r = await fetch(`/api/recordings/${link.file}?v=${link.sha256.slice(0, 8)}`, { signal: controller.signal })
      // A server that does not know the address answers with the page of the app.
      if (!r.ok || r.headers.get('content-type')?.startsWith('text/')) return
      const audio = r.arrayBuffer().then(decode)
      // The play button is what waits for it; until then a failure must not become a loose error on the page.
      audio.catch(() => {})
      setFound({ link, audio })
    })().catch(() => {})
    return () => controller.abort()
  }, [id])
  return useMemo(() => found && { link: found.link, recording: new Recording(found.audio, shift - found.link.shift - found.link.detune) }, [found, shift])
}

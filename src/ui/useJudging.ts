import { useCallback } from 'react'
import { useStore } from '../state/store'
import type { Mode } from '../types/mode'

/**
 * Who judges. Songs have one choice and practice has another: marking your own cards must not turn off the judging in
 * songs. Until the person chooses something in practice, it follows the songs.
 */
export function useJudging(where: 'song' | 'practice'): [Mode, (m: Mode) => void] {
  const song = useStore((s) => s.judging)
  const practice = useStore((s) => s.judgingPractice)
  const set = useStore((s) => s.set)
  const change = useCallback((m: Mode) => set(where === 'practice' ? { judgingPractice: m } : { judging: m }), [where, set])
  return [where === 'practice' && practice !== 'auto' ? practice : song, change]
}

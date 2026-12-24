import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { t } from '../../i18n'
import { isFresh, sameTuning, STANDARD, type Tuning } from '../../music/tuning'
import { remaining, toWarmUp, type ChordCounts } from '../../music/warmup'
import { go } from '../../router'
import { recordTuned, differentTuning, useTuningCheck } from '../../state/tuning'
import { useStore } from '../../state/store'
import { Tuner } from '../../ui/Tuner'
import { Warmup } from './Warmup'

type SetupRequest = { shapes: string[]; tuning: Tuning; capo: number; panel?: ReactNode }

/**
 * What comes before any song: a guitar in tune (the check holds for 30 minutes, in the same tuning) and each chord
 * played. `screen` is what to show in place of the song; null when the song is open.
 */
export function useSetup({ shapes, tuning, capo, panel }: SetupRequest): { screen: ReactNode | null; recheck: () => void } {
  const check = useStore((s) => s.checkSetlist)
  const list = shapes.join('|')
  const chords = useMemo(() => toWarmUp(list.split('|').filter(Boolean)), [list])
  const expired = () => !isFresh(useTuningCheck.getState().checked, tuning)
  const [tune, setTune] = useState(expired)
  // Chosen on opening: finishing the tuning changes the check, and the tuner cannot switch modes at the end.
  const [checkOnly] = useState(() => {
    const { checked } = useTuningCheck.getState()
    return checked ? !differentTuning(checked, tuning) : sameTuning(tuning, STANDARD)
  })
  const [done, setCounts] = useState<ChordCounts>({})
  const [isOpen, setIsOpen] = useState(false)
  const missing = remaining(chords, done).length > 0
  // Changing the version or the key may bring a chord that was not played yet: the song closes again.
  useEffect(() => {
    if (missing) setIsOpen(false)
  }, [missing])

  const needsWarmup = chords.length > 0 && (missing || !isOpen)
  const moveOn = () => setTune(false)
  const screen = tune ? (
    <Tuner
      strings={tuning} checkOnly={checkOnly} onAllTuned={() => check('tune')} onLeave={() => go('songs')}
      skip={{ text: t.practice.tool.alreadyTuned, act: () => { recordTuned(tuning); moveOn() } }}
      finish={{ text: needsWarmup ? t.songs.warmup.toChords : t.songs.warmup.toSong, act: moveOn }}
    />
  ) : needsWarmup ? (
    <Warmup chords={chords} done={done} tuning={tuning} capo={capo} onPlayed={(c) => setCounts((f) => ({ ...f, [c]: (f[c] ?? 0) + 1 }))} onGo={() => setIsOpen(true)}>{panel}</Warmup>
  ) : null
  return { screen, recheck: () => setTune(expired()) }
}

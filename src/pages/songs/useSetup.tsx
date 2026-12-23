import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { isFresh, sameTuning, STANDARD, type Tuning } from '../../music/tuning'
import { remaining, toWarmUp, type ChordCounts } from '../../music/warmup'
import { go } from '../../router'
import { recordTuned, differentTuning, useTuningCheck } from '../../state/tuning'
import { useStore } from '../../state/store'
import { Tuner } from '../../ui/Tuner'
import { Warmup } from './Warmup'

type SetupRequest = { shapes: string[]; tuning: Tuning; capo: number; panel?: ReactNode }

/**
 * O que vem antes de qualquer música: guitarra afinada (a conferência vale 30 minutos, na mesma afinação) e cada
 * acorde tocado. `tela` é o que mostrar no lugar da música; null quando ela está liberada.
 */
export function useSetup({ shapes, tuning, capo, panel }: SetupRequest): { screen: ReactNode | null; recheck: () => void } {
  const check = useStore((s) => s.checkSetlist)
  const list = shapes.join('|')
  const chords = useMemo(() => toWarmUp(list.split('|').filter(Boolean)), [list])
  const expired = () => !isFresh(useTuningCheck.getState().checked, tuning)
  const [tune, setTune] = useState(expired)
  // Escolhido ao abrir: terminar de afinar muda a conferência, e o afinador não pode trocar de jeito no fim.
  const [checkOnly] = useState(() => {
    const { checked } = useTuningCheck.getState()
    return checked ? !differentTuning(checked, tuning) : sameTuning(tuning, STANDARD)
  })
  const [done, setCounts] = useState<ChordCounts>({})
  const [isOpen, setIsOpen] = useState(false)
  const missing = remaining(chords, done).length > 0
  // Trocar de versão ou de tom pode trazer acorde que ainda não foi tocado: a música fecha de novo.
  useEffect(() => {
    if (missing) setIsOpen(false)
  }, [missing])

  const needsWarmup = chords.length > 0 && (missing || !isOpen)
  const moveOn = () => setTune(false)
  const screen = tune ? (
    <Tuner
      strings={tuning} checkOnly={checkOnly} onAllTuned={() => check('tune')} onLeave={() => go('songs')}
      skip={{ text: 'Já está afinada', act: () => { recordTuned(tuning); moveOn() } }}
      finish={{ text: needsWarmup ? 'Ir para os acordes' : 'Ir para a música', act: moveOn }}
    />
  ) : needsWarmup ? (
    <Warmup chords={chords} done={done} tuning={tuning} capo={capo} onPlayed={(c) => setCounts((f) => ({ ...f, [c]: (f[c] ?? 0) + 1 }))} onGo={() => setIsOpen(true)}>{panel}</Warmup>
  ) : null
  return { screen, recheck: () => setTune(expired()) }
}

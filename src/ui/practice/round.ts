import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { draw } from '../../music/cards'
import { drillKey, type Exercise } from '../../data/exercises'
import { log } from '../../log/log'
import type { Paces, Attempt } from '../../types/save'
import { useStore } from '../../state/store'
import { useLatest, useWakeLock } from '../hooks'

/** Relógio da rodada. Só anda com `on`; se a pessoa sai da aba, a rodada é cancelada. */
export function useRoundClock(on: boolean, seconds: number, onEnd: () => void, onLeft: () => void): number {
  const [left, setLeft] = useState(seconds)
  const live = useLatest({ onEnd, onLeft })
  useWakeLock(on)
  useEffect(() => {
    setLeft(seconds)
    if (!on) return
    const t0 = performance.now()
    const id = setInterval(() => {
      const rest = seconds - (performance.now() - t0) / 1000
      setLeft(Math.max(0, rest))
      if (rest <= 0) {
        clearInterval(id)
        live.current.onEnd()
      }
    }, 100)
    const hide = () => document.hidden && live.current.onLeft()
    document.addEventListener('visibilitychange', hide)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [on, seconds, live])
  return left
}

/** Carta na mesa e a seguinte, sorteadas pelo que está mais lento. */
export function useDeck(deck: string[], paces: Paces) {
  const fresh = useCallback(() => {
    const a = draw(deck, paces)
    return { n: 0, current: a, after: draw(deck, paces, [a]), before: '' }
  }, [deck, paces])
  const [table, setTable] = useState(fresh)
  const turnCard = () => setTable((m) => ({ n: m.n + 1, before: m.current, current: m.after, after: draw(deck, paces, [m.current, m.after]) }))
  return { ...table, turnCard, shuffleDeck: () => setTable(fresh()) }
}

/** Guarda o resultado da rodada no histórico do exercício e no registro de treino. */
export function useSaveRound(e: Exercise, variant?: string) {
  const logAttempt = useStore((s) => s.logAttempt)
  return (t: Omit<Attempt, 'at'>, award = true) => {
    log.add({
      type: 'exercise', id: e.id, value: t.v, unit: e.measure.unit, judgedBy: t.judgedBy,
      ...(variant ? { variant } : {}), ...(t.hits ? { right: t.hits[0], total: t.hits[1] } : {}), ...(t.detail ? { detail: t.detail } : {}),
    })
    return logAttempt(drillKey(e.id, variant), t, award)
  }
}

/** Espaço vale como o botão grande, mesmo com o foco em outro lugar da página. */
export function useSpaceBar(on: boolean, act: () => void) {
  const live = useLatest(act)
  const swallow = useRef(false)
  useEffect(() => {
    if (!on) return
    const down = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return
      e.preventDefault()
      swallow.current = true
      if (!e.repeat) live.current()
    }
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space' && swallow.current) e.preventDefault()
      swallow.current = false
    }
    addEventListener('keydown', down)
    addEventListener('keyup', up)
    return () => {
      removeEventListener('keydown', down)
      removeEventListener('keyup', up)
    }
  }, [on, live])
}

/** Lista estável enquanto o conteúdo não muda. */
export const useStableList = (l: string[]) => useMemo(() => l, [l.join('|')]) // eslint-disable-line react-hooks/exhaustive-deps

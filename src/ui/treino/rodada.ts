import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { mic, micError, type MicFrame } from '../../audio/mic'
import { sorteia, type Ritmos } from '../../music/cartas'
import { chaveDe, type Exercicio } from '../../data/exercicios'
import { log } from '../../log/log'
import type { Tentativa } from '../../music/evolucao'
import { useStore } from '../../state/store'
import { touchActivity, useLatest, useWakeLock } from '../hooks'

/** Abre a entrada de áudio enquanto `on` e devolve se já está ouvindo. */
export function useEscuta(on: boolean, onFrame: (f: MicFrame) => void, onErro: (msg: string) => void): boolean {
  const [ready, setReady] = useState(false)
  const live = useLatest({ onFrame, onErro })
  useEffect(() => {
    if (!on) return
    let stop: (() => void) | null = null
    let gone = false
    mic.onLost = () => {
      if (!gone) live.current.onErro('A entrada de áudio foi desconectada. Ligue o cabo e comece de novo.')
    }
    mic.listen((f) => {
      if (f.onset) touchActivity()
      if (!gone) live.current.onFrame(f)
    }).then((s) => {
      if (gone) return s()
      stop = s
      setReady(true)
    }, (e) => !gone && live.current.onErro(micError(e)))
    return () => {
      gone = true
      stop?.()
      setReady(false)
    }
  }, [on, live])
  return on && ready
}

/** Relógio da rodada. Só anda com `on`; se a pessoa sai da aba, a rodada é cancelada. */
export function useRelogio(on: boolean, segundos: number, fim: () => void, saiu: () => void): number {
  const [left, setLeft] = useState(segundos)
  const live = useLatest({ fim, saiu })
  useWakeLock(on)
  useEffect(() => {
    setLeft(segundos)
    if (!on) return
    const t0 = performance.now()
    const id = setInterval(() => {
      const rest = segundos - (performance.now() - t0) / 1000
      setLeft(Math.max(0, rest))
      if (rest <= 0) {
        clearInterval(id)
        live.current.fim()
      }
    }, 100)
    const hide = () => document.hidden && live.current.saiu()
    document.addEventListener('visibilitychange', hide)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [on, segundos, live])
  return left
}

/** Carta na mesa e a seguinte, sorteadas pelo que está mais lento. */
export function useBaralho(baralho: string[], ritmos: Ritmos) {
  const novo = useCallback(() => {
    const a = sorteia(baralho, ritmos)
    return { n: 0, atual: a, depois: sorteia(baralho, ritmos, [a]), antes: '' }
  }, [baralho, ritmos])
  const [mesa, setMesa] = useState(novo)
  const vira = () => setMesa((m) => ({ n: m.n + 1, antes: m.atual, atual: m.depois, depois: sorteia(baralho, ritmos, [m.atual, m.depois]) }))
  return { ...mesa, vira, embaralha: () => setMesa(novo()) }
}

/** Guarda o resultado da rodada no histórico do exercício e no registro de treino. */
export function useGuardar(e: Exercicio, variante?: string) {
  const logAttempt = useStore((s) => s.logAttempt)
  return (t: Omit<Tentativa, 'em'>, premio = true) => {
    log.ev({
      tipo: 'exercicio', id: e.id, valor: t.v, unidade: e.medida.unidade, juiz: t.juiz,
      ...(variante ? { variante } : {}), ...(t.de ? { certas: t.de[0], total: t.de[1] } : {}), ...(t.obs ? { obs: t.obs } : {}),
    })
    return logAttempt(chaveDe(e.id, variante), t, premio)
  }
}

/** Preferência de ouvir a guitarra, a mesma do resto do app. */
export function useOuvir(): [boolean, (v: boolean) => void] {
  const mode = useStore((s) => s.avaliar)
  const set = useStore((s) => s.set)
  return [mode === 'mic', (v) => set({ avaliar: v ? 'mic' : 'livre' })]
}

/** Espaço vale como o botão grande, mesmo com o foco em outro lugar da página. */
export function useEspaco(on: boolean, faz: () => void) {
  const live = useLatest(faz)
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
export const useLista = (l: string[]) => useMemo(() => l, [l.join('|')]) // eslint-disable-line react-hooks/exhaustive-deps

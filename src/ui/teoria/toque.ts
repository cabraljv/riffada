import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { banda, nota, sequencia, tocador, type Roteiro, type Toque } from '../../audio/teoria-sons'
import type { Banda, Faixa, Voz } from '../../music/trecho'
import { useLatest, useReducedMotion } from '../hooks'

/** O que está soando agora. Muda por nota, não por quadro. */
export const useToque = () => useSyncExternalStore(tocador.assina, () => tocador.estado)
export const useTocando = (id: string) => {
  const e = useToque()
  return e?.id === id ? e : null
}

/** O timbre vale para a lição toda e fica escolhido até fechar o app. */
let voz: Voz = 'limpo'
const fila = new Set<() => void>()
export const timbre = {
  get atual() {
    return voz
  },
  troca(v: Voz) {
    voz = v
    fila.forEach((f) => f())
  },
}
export const useTimbre = () => useSyncExternalStore((f) => { fila.add(f); return () => void fila.delete(f) }, () => voz)

export const tocaNota = (m: number, o?: Toque) => nota([m], voz, o)
export const tocaAcorde = (ms: number[], o?: Toque) => nota(ms, voz, { dur: 1.2, ...o })
/** Toca ou, se já é este que está tocando, para. */
export const alterna = (id: string, faz: () => Roteiro) => (tocador.estado?.id === id ? tocador.parar() : tocador.tocar(faz()))
export const tocaFaixa = (id: string, f: Faixa) => alterna(id, () => sequencia(id, f, voz))
export const tocaBanda = (id: string, acordes: number[][], o?: Banda) => alterna(id, () => banda(id, acordes, o))

/** Chama `f` a cada quadro enquanto `on`. Nada passa pelo React. */
export function useQuadros(on: boolean, f: (segundos: number) => void) {
  const agora = useLatest(f)
  useEffect(() => {
    if (!on) return
    let raf = requestAnimationFrame(function anda(t) {
      agora.current(t / 1000)
      raf = requestAnimationFrame(anda)
    })
    return () => cancelAnimationFrame(raf)
  }, [on, agora])
}

/** Agulha que corre de 0 a 100% da largura do pai junto com o som. */
export function useAgulha(id: string, dura: number) {
  const ref = useRef<HTMLElement>(null)
  const on = useTocando(id) !== null
  useQuadros(on, () => {
    const p = tocador.posicao()
    if (ref.current && p !== null) ref.current.style.transform = `translateX(${Math.min(1, Math.max(0, p / dura)) * 100}%)`
  })
  return ref
}

/** Guarda por um instante o que a pessoa acabou de tocar, para a tela responder ao toque. */
export function usePulso(ms = 420) {
  const [v, set] = useState<number[]>([])
  const t = useRef(0)
  useEffect(() => () => clearTimeout(t.current), [])
  const bate = useCallback((notas: number[]) => {
    clearTimeout(t.current)
    set(notas)
    t.current = window.setTimeout(() => set([]), ms)
  }, [ms])
  return [v, bate] as const
}

/** Movimento contínuo só para quem quer. */
export const useMovimento = () => !useReducedMotion()

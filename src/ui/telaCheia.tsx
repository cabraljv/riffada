import { useEffect, useSyncExternalStore } from 'react'
import { Glyph } from './Glyph'

/** Quem saiu da tela cheia não quer voltar para ela a cada música. Vale até recarregar a página. */
let dispensou = false
const cheia = () => typeof document !== 'undefined' && !!document.fullscreenElement
const pode = () => typeof document !== 'undefined' && !!document.fullscreenEnabled

const pede = () => void document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {})

export function alternaTelaCheia() {
  if (cheia()) return void document.exitFullscreen().catch(() => {})
  dispensou = false
  pede()
}

/** Ao começar a tocar no computador, o jogo toma a tela. Precisa vir de um clique ou tecla. */
export function entraTelaCheia() {
  if (dispensou || cheia() || !pode() || !matchMedia('(min-width: 900px) and (pointer: fine)').matches) return
  pede()
}

const assina = (f: () => void) => {
  document.addEventListener('fullscreenchange', f)
  return () => document.removeEventListener('fullscreenchange', f)
}
const useCheia = () => useSyncExternalStore(assina, cheia)

/** Tecla F em qualquer tela. */
export function useTeclaTelaCheia() {
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'f' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest('input:not([type=checkbox], [type=range]), textarea, select')) return
      alternaTelaCheia()
    }
    const saiu = () => {
      if (!cheia()) dispensou = true
    }
    addEventListener('keydown', tecla)
    document.addEventListener('fullscreenchange', saiu)
    return () => {
      removeEventListener('keydown', tecla)
      document.removeEventListener('fullscreenchange', saiu)
    }
  }, [])
}

export function BotaoTelaCheia({ className = 'round' }: { className?: string }) {
  const on = useCheia()
  if (!pode()) return null
  return (
    <button className={`tela-cheia ${className}`} onClick={alternaTelaCheia} title="Tela cheia (F)" aria-label={on ? 'Sair da tela cheia' : 'Tela cheia'}>
      <Glyph name={on ? 'encolher' : 'expandir'} size={22} />
    </button>
  )
}

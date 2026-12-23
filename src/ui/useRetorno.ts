import { useEffect } from 'react'
import { engine } from '../audio/engine'
import { mic } from '../audio/mic'
import { retorno } from '../audio/retorno'
import { useStore } from '../state/store'

/** Mantém a guitarra soando no fone em qualquer tela, enquanto a pessoa quiser. Só com cabo: no microfone daria microfonia. */
export function useRetorno() {
  const ajuste = useStore((s) => s.retorno)
  const cabo = useStore((s) => s.cabo)
  const ligado = ajuste.ligado && cabo
  useEffect(() => retorno.ajustar({ ...ajuste, ligado }), [ajuste, ligado])
  useEffect(() => {
    engine.aoVivo = ligado
    if (!ligado) return
    let fecha: (() => void) | null = null
    let saiu = false
    // O navegador só solta som depois de um clique ou tecla; se a entrada falhou, também é a hora de tentar de novo.
    const abre = () => {
      engine.start()
      if (fecha) return
      mic.listen(() => {}).then((f) => (saiu || fecha ? f() : (fecha = f)), () => {})
    }
    abre()
    addEventListener('pointerdown', abre)
    addEventListener('keydown', abre)
    return () => {
      saiu = true
      removeEventListener('pointerdown', abre)
      removeEventListener('keydown', abre)
      fecha?.()
    }
  }, [ligado])
}

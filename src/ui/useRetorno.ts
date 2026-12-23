import { useEffect } from 'react'
import { engine } from '../audio/engine'
import { mic, micError } from '../audio/mic'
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
    let ocupado = false
    const ouvinte = () => {}
    // O navegador só solta som depois de um clique ou tecla. É também a hora de tentar de novo, se o cabo tinha saído.
    const abre = () => {
      engine.start()
      if (ocupado || (fecha && mic.aberto)) return
      ocupado = true
      void mic.listen(ouvinte).then((f) => {
        fecha = f
        retorno.erro = ''
        if (saiu) f()
        ocupado = false
      }, (e: unknown) => {
        retorno.erro = micError(e)
        // Quem negou o acesso não quer a pergunta de novo a cada clique: volta a pedir ao religar o som.
        ocupado = e instanceof DOMException && e.name === 'NotAllowedError'
      })
    }
    abre()
    addEventListener('pointerdown', abre)
    addEventListener('keydown', abre)
    return () => {
      saiu = true
      removeEventListener('pointerdown', abre)
      removeEventListener('keydown', abre)
      retorno.erro = ''
      fecha?.()
    }
  }, [ligado])
}

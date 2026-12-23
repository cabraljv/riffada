import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { emDia, mesma, PADRAO, type Afinacao } from '../../music/afinacao'
import { faltam, paraAquecer, type Feitos } from '../../music/aquecimento'
import { go } from '../../router'
import { anotaAfinada, outraAfinacao, useAfinacao } from '../../state/afinacao'
import { useStore } from '../../state/store'
import { Tuner } from '../../ui/Tuner'
import { Aquecimento } from './Aquecimento'

type Pedido = { shapes: string[]; afinacao: Afinacao; capo: number; panel?: ReactNode }

/**
 * O que vem antes de qualquer música: guitarra afinada (a conferência vale 30 minutos, na mesma afinação) e cada
 * acorde tocado. `tela` é o que mostrar no lugar da música; null quando ela está liberada.
 */
export function usePreparo({ shapes, afinacao, capo, panel }: Pedido): { tela: ReactNode | null; confere: () => void } {
  const check = useStore((s) => s.checkSetlist)
  const lista = shapes.join('|')
  const acordes = useMemo(() => paraAquecer(lista.split('|').filter(Boolean)), [lista])
  const vencida = () => !emDia(useAfinacao.getState().conferida, afinacao)
  const [afinar, setAfinar] = useState(vencida)
  // Escolhido ao abrir: terminar de afinar muda a conferência, e o afinador não pode trocar de jeito no fim.
  const [confere] = useState(() => {
    const { conferida } = useAfinacao.getState()
    return conferida ? !outraAfinacao(conferida, afinacao) : mesma(afinacao, PADRAO)
  })
  const [feitos, setFeitos] = useState<Feitos>({})
  const [aberta, setAberta] = useState(false)
  const falta = faltam(acordes, feitos).length > 0
  // Trocar de versão ou de tom pode trazer acorde que ainda não foi tocado: a música fecha de novo.
  useEffect(() => {
    if (falta) setAberta(false)
  }, [falta])

  const aquecer = acordes.length > 0 && (falta || !aberta)
  const segue = () => setAfinar(false)
  const tela = afinar ? (
    <Tuner
      cordas={afinacao} confere={confere} onAllTuned={() => check('afinar')} onSair={() => go('musicas')}
      pular={{ texto: 'Já está afinada', faz: () => { anotaAfinada(afinacao); segue() } }}
      fim={{ texto: aquecer ? 'Ir para os acordes' : 'Ir para a música', faz: segue }}
    />
  ) : aquecer ? (
    <Aquecimento acordes={acordes} feitos={feitos} afinacao={afinacao} capo={capo} onTocou={(c) => setFeitos((f) => ({ ...f, [c]: (f[c] ?? 0) + 1 }))} onIr={() => setAberta(true)}>{panel}</Aquecimento>
  ) : null
  return { tela, confere: () => setAfinar(vencida()) }
}

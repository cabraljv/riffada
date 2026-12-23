import type { ReactNode } from 'react'
import type { Exercicio } from '../../data/exercicios'
import { JUIZ, type Feito } from '../../music/evolucao'
import type { Juiz } from '../../tipos/modo'
import type { Tentativa } from '../../tipos/salvo'
import { InputButton } from '../InputPicker'
import { Evolucao } from './Evolucao'

const NOME: Record<Juiz, string> = { mic: 'Ouvir minha guitarra', toque: 'Bater no ritmo', livre: 'Eu marco', tela: 'Apontar na tela' }

/** Quem avalia. Escolher a guitarra já mostra de onde vem o som. */
export function Avaliador({ juiz, opcoes, onChange }: { juiz: Juiz; opcoes: Juiz[]; onChange: (j: Juiz) => void }) {
  return (
    <div className="who">
      <div className="segmented" role="radiogroup" aria-label="Como avaliar">
        {opcoes.map((j) => <button key={j} data-precisa={j === 'mic' ? 'aparelho' : undefined} role="radio" aria-checked={juiz === j} onClick={() => onChange(j)}>{NOME[j]}</button>)}
      </div>
      {juiz === 'mic' && <InputButton listening={false} />}
    </div>
  )
}

/** Antes de começar: de um lado a sua história, do outro o que escolher. */
export function Preparo({ e, list, juiz, children }: { e: Exercicio; list: Tentativa[]; juiz: Juiz; children: ReactNode }) {
  return (
    <div className="prep">
      <div className="prep-go">
        <p className="tip">{e.dica}</p>
        {children}
      </div>
      <Evolucao list={list} medida={e.medida} juiz={juiz} />
    </div>
  )
}

const FRASE: Record<Exclude<Feito, null>, string> = { primeira: 'Primeira marca guardada.', recorde: 'Novo recorde seu.' }

export function Fim({ titulo, texto, feito, fas, juiz, e, list, children }: { titulo: string; texto: ReactNode; feito: Feito; fas: number; juiz: Juiz; e: Exercicio; list: Tentativa[]; children: ReactNode }) {
  return (
    <div className="prep">
      <div className="prep-go" role="status">
        <h2>{titulo}</h2>
        <p>{texto}</p>
        <p>{feito && <strong className="feito">{FRASE[feito]} </strong>}Avaliação: {JUIZ[juiz]}. Você ganhou {fas} fãs.</p>
        {children}
      </div>
      <Evolucao list={list} medida={e.medida} juiz={juiz} />
    </div>
  )
}

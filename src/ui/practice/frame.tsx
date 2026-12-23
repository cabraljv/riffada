import type { ReactNode } from 'react'
import type { Exercise } from '../../data/exercises'
import { JUDGE_TEXT, type Feat } from '../../music/history'
import type { JudgedBy } from '../../types/mode'
import type { Attempt } from '../../types/save'
import { InputButton } from '../InputPicker'
import { Evolution } from './Evolution'

const JUDGE_NAME: Record<JudgedBy, string> = { mic: 'Ouvir minha guitarra', tap: 'Bater no ritmo', free: 'Eu marco', screen: 'Apontar na tela' }

/** Quem avalia. Escolher a guitarra já mostra de onde vem o som. */
export function JudgePicker({ judgedBy, options, onChange }: { judgedBy: JudgedBy; options: JudgedBy[]; onChange: (j: JudgedBy) => void }) {
  return (
    <div className="who">
      <div className="segmented" role="radiogroup" aria-label="Como avaliar">
        {options.map((j) => <button key={j} data-precisa={j === 'mic' ? 'device' : undefined} role="radio" aria-checked={judgedBy === j} onClick={() => onChange(j)}>{JUDGE_NAME[j]}</button>)}
      </div>
      {judgedBy === 'mic' && <InputButton listening={false} />}
    </div>
  )
}

/** Antes de começar: de um lado a sua história, do outro o que escolher. */
export function Prep({ e, list, judgedBy, children }: { e: Exercise; list: Attempt[]; judgedBy: JudgedBy; children: ReactNode }) {
  return (
    <div className="prep">
      <div className="prep-go">
        <p className="tip">{e.tip}</p>
        {children}
      </div>
      <Evolution list={list} measure={e.measure} judgedBy={judgedBy} />
    </div>
  )
}

const FEAT_TEXT: Record<Exclude<Feat, null>, string> = { first: 'Primeira marca guardada.', record: 'Novo recorde seu.' }

export function RoundEnd({ title, text, feat, fans, judgedBy, e, list, children }: { title: string; text: ReactNode; feat: Feat; fans: number; judgedBy: JudgedBy; e: Exercise; list: Attempt[]; children: ReactNode }) {
  return (
    <div className="prep">
      <div className="prep-go" role="status">
        <h2>{title}</h2>
        <p>{text}</p>
        <p>{feat && <strong className="feat">{FEAT_TEXT[feat]} </strong>}Avaliação: {JUDGE_TEXT[judgedBy]}. Você ganhou {fans} fãs.</p>
        {children}
      </div>
      <Evolution list={list} measure={e.measure} judgedBy={judgedBy} />
    </div>
  )
}

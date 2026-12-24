import type { ReactNode } from 'react'
import type { Exercise } from '../../data/exercises'
import { t } from '../../i18n'
import type { Feat } from '../../music/history'
import type { JudgedBy } from '../../types/mode'
import type { Attempt } from '../../types/save'
import { InputButton } from '../InputPicker'
import { Evolution } from './Evolution'

/** Who judges. Choosing the guitar already shows where the sound comes from. */
export function JudgePicker({ judgedBy, options, onChange }: { judgedBy: JudgedBy; options: JudgedBy[]; onChange: (j: JudgedBy) => void }) {
  return (
    <div className="who">
      <div className="segmented" role="radiogroup" aria-label={t.practice.chooseJudge}>
        {options.map((j) => <button key={j} data-needs={j === 'mic' ? 'device' : undefined} role="radio" aria-checked={judgedBy === j} onClick={() => onChange(j)}>{t.practice.judgeNames[j]}</button>)}
      </div>
      {judgedBy === 'mic' && <InputButton listening={false} />}
    </div>
  )
}

/** Before starting: your history on one side, what to choose on the other. */
export function Prep({ e, list, judgedBy, children }: { e: Exercise; list: Attempt[]; judgedBy: JudgedBy; children: ReactNode }) {
  return (
    <div className="prep">
      <div className="prep-go">
        <p className="tip">{t.practice.exercises[e.id].tip}</p>
        {children}
      </div>
      <Evolution list={list} measure={e.measure} judgedBy={judgedBy} />
    </div>
  )
}

export function RoundEnd({ title, text, feat, fans, judgedBy, e, list, children }: { title: string; text: ReactNode; feat: Feat; fans: number; judgedBy: JudgedBy; e: Exercise; list: Attempt[]; children: ReactNode }) {
  return (
    <div className="prep">
      <div className="prep-go" role="status">
        <h2>{title}</h2>
        <p>{text}</p>
        <p>{feat && <strong className="feat">{t.practice.round[feat]} </strong>}{t.practice.judgedBy(t.practice.judges[judgedBy])} {t.practice.round.fans(fans)}</p>
        {children}
      </div>
      <Evolution list={list} measure={e.measure} judgedBy={judgedBy} />
    </div>
  )
}

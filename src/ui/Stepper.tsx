import { Glyph } from './Glyph'

/** Menos, valor, mais. */
export function Stepper({ label, value, small, onStep, min = false, max = false }: { label: string; value: string; small: string; onStep: (d: number) => void; min?: boolean; max?: boolean }) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button onClick={() => onStep(-1)} disabled={min} aria-label={`${label}: menos`}><Glyph name="minus" /></button>
      <span aria-live="polite"><strong>{value}</strong><small>{small}</small></span>
      <button onClick={() => onStep(1)} disabled={max} aria-label={`${label}: mais`}><Glyph name="plus" /></button>
    </div>
  )
}

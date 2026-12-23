import { useCallback, useRef, useState } from 'react'
import { engine } from '../audio/engine'
import { effect } from '../audio/theory-sounds'
import { t } from '../i18n'
import { useStore } from '../state/store'

type Party = { n: number; text: string; inARow: number; filled: boolean }

/** Sound and image in answer to what the person got right on the guitar. A streak raises the pitch and fills out the sound. */
export function useHitParty() {
  const [party, setParty] = useState<Party>({ n: 0, text: '', inARow: 0, filled: true })
  const cable = useStore((s) => s.cable)
  const inARow = useRef(0)
  /** `filled` is a complete hit; without it, a right step along the way. Returns until when the app sounds, so it does not hear itself through the microphone. */
  const hit = useCallback((text: string, filled = true, step = 0): number => {
    if (filled) effect.hit(++inARow.current)
    else effect.fit(step)
    setParty((f) => ({ n: f.n + 1, text, inARow: inARow.current, filled }))
    return cable ? 0 : engine.now + (filled ? 0.7 : 0.35)
  }, [cable])
  const brokeStreak = useCallback(() => void (inARow.current = 0), [])
  return { party, hit, brokeStreak }
}

const RAYS = Array.from({ length: 14 }, (_, i) => (i * 360) / 14)

/** Sits on top of the guitar. The key changes with every hit, so the animation starts over. */
export function HitParty({ party }: { party: Party }) {
  if (!party.n) return null
  return (
    <div key={party.n} className={`hit-party ${party.filled ? 'full' : ''}`} aria-hidden>
      <i className="hit-party-glow" />
      {party.filled && (
        <svg viewBox="-100 -100 200 200" className="hit-party-rays">
          {RAYS.map((g) => <path key={g} d="M0 -58V-84" transform={`rotate(${g})`} />)}
        </svg>
      )}
      <strong>{party.text}</strong>
      {party.filled && party.inARow > 1 && <span>{t.lesson.inARow(party.inARow)}</span>}
    </div>
  )
}

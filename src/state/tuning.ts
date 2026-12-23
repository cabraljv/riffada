import { create } from 'zustand'
import { sameTuning, type Tuning, type Checked } from '../music/tuning'
import { TUNING_KEY } from './keys'

/** Kept out of the progress on purpose: what is in tune is the guitar near this device, and that does not sync. */
function read(): Checked | null {
  try {
    const c = JSON.parse(localStorage.getItem(TUNING_KEY) ?? 'null') as Checked | null
    return c && typeof c.at === 'number' && Array.isArray(c.strings) && c.strings.length === 6 ? c : null
  } catch {
    return null
  }
}

export const useTuningCheck = create<{ checked: Checked | null }>(() => ({ checked: read() }))

export function recordTuned(strings: Tuning) {
  const checked = { at: Date.now(), strings: [...strings] }
  useTuningCheck.setState({ checked })
  try {
    localStorage.setItem(TUNING_KEY, JSON.stringify(checked))
  } catch {
    // Without room, it holds until the page closes.
  }
}

/** Last time the guitar was in another tuning: it has to be tuned again, not just checked. */
export const differentTuning = (c: Checked | null, strings: Tuning) => !!c && !sameTuning(c.strings, strings)

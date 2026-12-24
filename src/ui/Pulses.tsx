import { useRef } from 'react'
import { drums, soundNotes, player, type Script, type Sound } from '../audio/theory-sounds'
import { engine } from '../audio/engine'
import type { Demo, Pulse } from '../data/theory'
import { t } from '../i18n'
import { PlayButton } from './theory/parts'
import { toggle, useFrames, useNowPlaying } from './theory/playback'

const BEAT = 0.5
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const stepOf = (l: Pulse) => (l.beats * BEAT) / sum(l.groups)
const accents = (l: Pulse) => l.groups.flatMap((g) => Array.from({ length: g }, (_, k) => k === 0))
type D = Extract<Demo, { t: 'pulses' }>

/** The accent is an open power chord and the rest is palm muted: a real riff, not a beep. */
const riff = (l: Pulse): Sound[] => accents(l).map((accent, n) => ({
  at: n * stepOf(l),
  play: (at, tap) => soundNotes(accent ? [40, 47, 52] : [40], 'metal', at, tap('metal'), { dur: stepOf(l) * 0.85, vel: accent ? 0.85 : 0.6, muted: !accent }),
}))
const drum = (l: Pulse): Sound[] => accents(l).map((accent, n) => ({ at: n * stepOf(l), play: (at) => engine.drum('waltz', accent ? 0 : 4, at) }))
function foot(l: Pulse, each: number | 'group'): Sound[] {
  if (each !== 'group') return Array.from({ length: l.beats / each }, (_, i) => ({ at: i * each * BEAT, play: (at) => engine.drum('waltz', 0, at) }))
  return drum(l).filter((_, n) => accents(l)[n])
}

/** Rows of equal notes with the accent standing out. Width is duration, so you can compare one with another. */
export function Pulses({ d, id }: { d: D; id: string }) {
  const { rows: lines } = d
  const playing = useNowPlaying()
  const list = useRef<HTMLUListElement>(null)
  const longest = Math.max(...lines.map((l) => l.beats))
  const ownId = (i: number) => `${id}:pulses:${i}`
  const shared = `${id}:pulses:together`
  const loop = (i: number): Script => {
    const l = lines[i]
    const duration = l.beats * BEAT
    // A lap of the four-beat drum bar only works when the row has four beats.
    const base = d.drums && l.beats % 4 === 0 ? drums(d.drums, duration, BEAT) : foot(l, d.foot ?? 'group')
    return { id: ownId(i), duration, loops: true, cues: [], sounds: [...riff(l), ...base] }
  }
  const active = (i: number) => playing?.id === ownId(i) || playing?.id === shared
  useFrames(lines.some((_, i) => active(i)), () => {
    const p = player.position()
    if (p === null) return
    lines.forEach((l, i) => {
      const row = list.current?.children[i]?.querySelector<HTMLElement>('.pulse-row')
      if (!row) return
      const n = active(i) && p >= 0 ? Math.floor(p / stepOf(l)) % sum(l.groups) : -1
      if (row.dataset.n === String(n)) return
      row.querySelector('[data-now]')?.removeAttribute('data-now')
      row.dataset.n = String(n)
      row.children[n]?.setAttribute('data-now', '')
    })
  })
  return (
    <>
      <ul className="pulses" ref={list}>
        {lines.map((l, i) => (
          <li key={l.name} className={active(i) ? 'on' : ''}>
            <PlayButton id={ownId(i)} act={() => toggle(ownId(i), () => loop(i))}>{l.name}</PlayButton>
            {/* On stopping, the row is born again and what the clock lit up goes away with it. */}
            <div key={String(active(i))} className="pulse-row" style={{ width: `${(l.beats / longest) * 100}%` }} role="img" aria-label={t.theoryUi.pulses(l.groups)}>
              {accents(l).map((accent, n) => <i key={n} className={accent ? 'strong' : ''} />)}
            </div>
            <div className="pulse-sum" style={{ width: `${(l.beats / longest) * 100}%` }} aria-hidden>{l.groups.map((g, k) => <span key={k} style={{ flexGrow: g }}>{g}</span>)}</div>
          </li>
        ))}
      </ul>
      {d.shared && <PlayButton id={shared} quiet={false} act={() => toggle(shared, () => ({ id: shared, duration: lines[0].beats * BEAT, loops: true, cues: [], sounds: [...riff(lines[0]), ...lines.slice(1).flatMap(drum)] }))}>{d.shared}</PlayButton>}
    </>
  )
}

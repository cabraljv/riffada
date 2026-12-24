import { useRef, useState } from 'react'
import { bandScript, sequence, player, type Script } from '../../audio/theory-sounds'
import type { Snippet } from '../../data/theory'
import { t } from '../../i18n'
import * as say from '../../i18n/say'
import { mod12, pitch, SHARPS, spellChord, type ChordTail } from '../../music/scales'
import type { Mark } from '../Piano'
import { Glyph } from '../Glyph'
import { tone, useFrames, useDemoTone, usePlayingId, useNowPlaying } from './playback'
import type { Voice } from '../../music/snippet'

export type DemoProps<D> = { d: D; id: string; snippets: Snippet[] }

export const toMarks = (notes: number[], first?: number): Partial<Record<number, Mark>> => Object.fromEntries(notes.map((p) => [mod12(p), mod12(p) === first ? 'given' : 'sel']))
export const script = (id: string, t: Omit<Snippet, 'name'>, voice: Voice = tone.current, loops = true): Script =>
  t.band ? bandScript(id, t.clip, { ...t.band, loops }) : sequence(id, { name: '', ...t }, voice)
export const playSnippet = (id: string, t: Omit<Snippet, 'name'>) => (player.state?.id === id ? player.stop() : player.play(script(id, t)))
export const snippetId = (id: string, i: number) => `${id}:${i}`

/** Which snippet of the card is playing; when nothing is, the last one that played. */
export function useSnippet(id: string, snippets: Snippet[]) {
  const e = useNowPlaying()
  const last = useRef(0)
  const i = e ? snippets.findIndex((_, k) => snippetId(id, k) === e.id) : -1
  if (i >= 0) last.current = i
  return { snippet: snippets[last.current], n: last.current, playing: i >= 0 ? e : null }
}

/** A button to play and stop, with the progress of the snippet on the seam below. */
export function PlayButton({ id, act, children, quiet = true }: { id: string; act: () => void; children: string; quiet?: boolean }) {
  const on = usePlayingId(id) !== null
  const seam = useRef<HTMLElement>(null)
  useFrames(on, () => {
    const p = player.position()
    if (seam.current && p !== null) seam.current.style.transform = `scaleX(${Math.min(1, Math.max(0, p / (player.duration || 1)))})`
  })
  return (
    <button type="button" className={`btn ${quiet ? 'btn-line' : ''} track ${on ? 'on' : ''}`} aria-pressed={on} onClick={act}>
      <Glyph name={on ? 'stop' : 'play'} size={18} /> {children}
      {on && <i ref={seam} className="track-progress" />}
    </button>
  )
}

export function Tracks({ id, snippets }: { id: string; snippets: Snippet[] }) {
  return <div className="tracks" role="group" aria-label={t.common.listen}>{snippets.map((s, i) => <PlayButton key={s.name} id={snippetId(id, i)} act={() => playSnippet(snippetId(id, i), s)}>{s.name}</PlayButton>)}</div>
}

const AMP_TONES = ['piano', 'clean', 'crunch'] as const satisfies readonly Voice[]
export function TonePicker() {
  const v = useDemoTone()
  return (
    <div className="segmented tone-pick" role="radiogroup" aria-label={t.theoryUi.tone.label}>
      {AMP_TONES.map((k) => <button key={k} type="button" role="radio" aria-checked={v === k} onClick={() => { player.stop(); tone.change(k) }}>{t.theoryUi.tone[k]}</button>)}
    </div>
  )
}

export function Choices({ names, current, onChoose, label }: { names: string[]; current: number; onChoose: (i: number) => void; label: string }) {
  return <div className="parts choices" role="group" aria-label={label}>{names.map((n, i) => <button key={n} type="button" aria-pressed={i === current} onClick={() => onChoose(i)}>{n}</button>)}</div>
}

/** The name of a note, spelled by the chord it is in: G♯ in E7, A♭ in Fm. With no chord and no list, only the naturals have a sure name. */
export function spell(m: number, name = '', spelling: string[] = []) {
  const c = /([A-G][♯♭]*)(m7♭5|m7|maj7|m|7|°)?(?:\/[A-G][♯♭]*)?$/.exec(name)
  const notes = c ? spellChord(c[1], (c[2] ?? '') as ChordTail) : []
  const p = mod12(Math.round(m))
  return [...notes, ...spelling].find((x) => pitch(x) === p) ?? (SHARPS[p].length === 1 ? SHARPS[p] : null)
}

/** The blocks of a snippet: where each starts, how long it lasts and what it plays. */
const blocks = (clip: number[][]) => clip.flatMap((g, i) => {
  if (!g.length) return []
  let end = i + 1
  while (end < clip.length && !clip[end].length) end++
  return [{ i, g, n: end - i }]
})
/**
 * The melody as a drawing: height is pitch, width is duration. The ball hops from note to note.
 * `spelling` are the names the text next to it uses. When it is not clear whether it is C♯ or D♭, better not to write it.
 */
export function Melody({ clip, i, names, spelling, label }: { clip: number[][]; i: number; names?: string[]; spelling?: string[]; label: string }) {
  const bs = blocks(clip)
  // In a row of chords the bass gets a strip of its own: so far from the rest, it would squash the drawing.
  const withBass = bs.every((b) => b.g.length > 3)
  const all = bs.flatMap((b) => (withBass ? b.g.slice(1) : b.g))
  const [lo, hi] = [Math.min(...all), Math.max(...all)]
  const [W, H] = [900, 330]
  const w = W / clip.length
  const ground = withBass ? 122 : 62
  const y = (m: number, j = 1) => (withBass && j === 0 ? H - 62 : H - ground - ((m - lo) / Math.max(1, hi - lo)) * (H - ground - 68))
  const highest = (g: number[]) => Math.max(...g)
  const now = bs[i]
  // In a long snippet the names do not fit, and in a one-note rhythm they say nothing.
  const name = (m: number, k: number) => (Math.abs(m - Math.round(m)) < 0.02 ? spell(m, names?.[k], spelling) : null)
  const write = hi > lo && bs.length <= 16 && bs.every((b, k) => b.g.every((m) => name(m, k)))
  return (
    <svg className="melody" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      <polyline className="melody-line" points={bs.map((b) => `${(b.i + b.n / 2) * w},${y(highest(b.g))}`).join(' ')} />
      {bs.map((b, k) => b.g.map((m, j) => (
        <g key={`${k}-${j}`} className={`melody-note ${k === i ? 'on' : k < i ? 'gone' : ''}`} style={{ animationDelay: `${k * 45}ms` }}>
          <rect className={withBass && j === 0 ? 'bass' : ''} x={b.i * w + 4} y={y(m, j) - 15} width={Math.max(8, b.n * w - 8)} height="30" rx="10" />
          {write && b.n * w > 34 && <text x={(b.i + b.n / 2) * w} y={y(m, j) + 7}>{name(m, k)}</text>}
        </g>
      )))}
      {now && <circle className="melody-dot" r="11" style={{ transform: `translate(${(now.i + now.n / 2) * w}px, ${y(highest(now.g)) - 32}px)` }} />}
      {names && bs.map((b, k) => <text key={k} className={`melody-name ${k === i ? 'on' : ''}`} x={(b.i + b.n / 2) * w} y={H - 12}>{say.chord(names[k])}</text>)}
    </svg>
  )
}

/** How far the drawing has turned to reach the current root, counting whole laps. */
export function useTurn(start = 0) {
  const [g, set] = useState(start)
  return [g, (d: number) => set((x) => x + d)] as const
}

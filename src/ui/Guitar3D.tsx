import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'
import { engine } from '../audio/engine'
import { GUITARS } from '../data/rewards'
import type { Spot } from '../data/types'
import { chordNotes, type Note } from '../music/chart'
import { voicingFor } from '../music/chords'
import { useStore } from '../state/store'
import type { Marks } from '../three/fingers'
import type { GuitarScene } from '../three/guitar-scene'
import { Glyph } from './Glyph'
import { useLatest, useReducedMotion } from './hooks'

export type GuitarHandle = {
  strum: (notes: Pick<Note, 'string' | 'fret'>[], sound?: boolean) => void
  /** Mostra em vermelho a corda, e a casa se der para saber, que soou por engano. */
  markMiss: (string: number, fret: number | null) => void
}

export function chordMarks(name: string, only?: number): Marks {
  const v = voicingFor(name)
  if (!v) return { notes: [] }
  const barre = v.barre ? { ...v.barre, finger: v.fingers[v.barre.from] } : undefined
  const notes = chordNotes(name).filter((n) => only === undefined || n.finger <= only)
  return {
    notes,
    muted: v.frets.flatMap((f, i) => (f < 0 ? [i] : [])),
    ...(barre && (only === undefined || barre.finger <= only) ? { barre } : {}),
  }
}

export function fretRange(notes: Pick<Note, 'fret'>[]): [number, number] {
  const f = notes.map((n) => n.fret).filter((x) => x > 0)
  return f.length ? [Math.min(...f), Math.max(...f)] : [1, 4]
}

type Props = {
  marks?: Marks
  spot?: Spot
  frets?: [number, number]
  guides?: boolean
  /** Mostra os botões de câmera. */
  views?: boolean
  guitar?: string
  /** Corda que a pessoa deve tocar agora: acende e ganha número. */
  string?: number
  /** Deixa o dedo tocar as cordas para cima e para baixo sem rolar a página. */
  hold?: boolean
  onTap?: (string: number, fret: number) => void
  ref?: Ref<GuitarHandle>
  label: string
}

const VIEWS: { spot: Spot; name: string }[] = [
  { spot: 'hand', name: 'Casas' },
  { spot: 'eyes', name: 'Meus olhos' },
  { spot: 'whole', name: 'Inteira' },
]

export function Guitar3D({ marks, spot = 'hand', frets, guides = true, views = false, guitar, string, hold = false, onTap, ref, label }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [scene, setScene] = useState<GuitarScene | null>(null)
  const reduced = useReducedMotion()
  const left = useStore((s) => s.leftHanded)
  const owned = useStore((s) => s.guitar)
  const [view, setView] = useState<Spot | null>(null)
  const [broken, setBroken] = useState(false)
  const tap = useLatest(onTap)
  const id = guitar ?? owned

  useEffect(() => {
    // O canvas nasce aqui porque um contexto WebGL descartado não pode ser reaproveitado.
    const canvas = document.createElement('canvas')
    const host = box.current!
    let s: GuitarScene | null = null
    let gone = false
    // O three.js chega depois da primeira pintura da página.
    import('../three/guitar-scene').then(({ GuitarScene }) => {
      if (gone) return
      host.append(canvas)
      s = new GuitarScene(canvas, reduced)
      s.onPluck = (string, fret, isTap) => {
        engine.pluck(string, fret, { vel: 0.6 })
        s?.pluck(string, fret)
        if (isTap) tap.current?.(string, fret)
      }
      setScene(s)
    }).catch(() => {
      canvas.remove()
      if (!gone) setBroken(true)
    })
    return () => {
      gone = true
      s?.dispose()
      canvas.remove()
      setScene(null)
    }
  }, [reduced, tap])

  useEffect(() => scene?.setGuitar(GUITARS.find((g) => g.id === id) ?? GUITARS[0]), [id, scene])
  useEffect(() => scene?.setLeftHanded(left), [left, scene])
  useEffect(() => scene?.setGuides(guides), [guides, scene])
  useEffect(() => scene?.setMarks(marks ?? { notes: [] }), [marks, scene])
  useEffect(() => scene?.askString(string ?? null), [string, scene])
  useEffect(() => setView(null), [spot])
  const [a, b] = frets ?? [0, 0]
  useEffect(() => scene?.focus(view ?? spot, a ? [a, b] : undefined), [view, spot, a, b, scene, left])

  useImperativeHandle(ref, () => ({
    markMiss: (string, fret) => scene?.markMiss(string, fret),
    strum: (notes, sound = false) => {
      if (sound) engine.strum(notes)
      notes.forEach((n, i) => setTimeout(() => scene?.pluck(n.string, n.fret), i * 11))
    },
  }), [scene])

  return (
    <div className="guitar3d">
      <div ref={box} className="guitar3d-canvas" role="img" aria-label={label} style={{ touchAction: hold ? 'none' : 'pan-y' }} />
      {broken && <p className="guitar3d-broken">Este navegador não abriu o 3D. Ative a aceleração de hardware nas configurações e recarregue a página.</p>}
      {views && !broken && (
        <div className="guitar3d-views" role="group" aria-label="Câmera">
          {VIEWS.map((v) => (
            <button key={v.spot} aria-pressed={(view ?? spot) === v.spot} onClick={() => setView(v.spot)}>
              {v.name}
            </button>
          ))}
        </div>
      )}
      {views && !broken && <span className="guitar3d-hint"><Glyph name="rotate" size={18} /> Arraste para girar, toque nas cordas para ouvir</span>}
    </div>
  )
}

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'
import { engine } from '../audio/engine'
import { GUITARS } from '../data/rewards'
import type { Spot } from '../data/types'
import { chordNotes, type Note } from '../music/chart'
import { voicingFor } from '../music/chords'
import { useStore } from '../state/store'
import { GuitarScene, type Marks } from '../three/guitar-scene'
import { Glyph } from './Glyph'
import { useLatest, useReducedMotion } from './hooks'

export type GuitarHandle = { strum: (notes: Pick<Note, 'string' | 'fret'>[], sound?: boolean) => void }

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
  /** Deixa o dedo tocar as cordas para cima e para baixo sem rolar a página. */
  hold?: boolean
  onTap?: (string: number, fret: number) => void
  ref?: Ref<GuitarHandle>
  label: string
}

const VIEWS: { spot: Spot; nome: string }[] = [
  { spot: 'mao', nome: 'Casas' },
  { spot: 'olhos', nome: 'Meus olhos' },
  { spot: 'inteira', nome: 'Inteira' },
]

export function Guitar3D({ marks, spot = 'mao', frets, guides = true, views = false, guitar, hold = false, onTap, ref, label }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const scene = useRef<GuitarScene>(null)
  const reduced = useReducedMotion()
  const left = useStore((s) => s.canhoto)
  const owned = useStore((s) => s.guitarra)
  const [view, setView] = useState<Spot | null>(null)
  const [broken, setBroken] = useState(false)
  const tap = useLatest(onTap)
  const id = guitar ?? owned

  useEffect(() => {
    // O canvas nasce aqui porque um contexto WebGL descartado não pode ser reaproveitado.
    const canvas = document.createElement('canvas')
    box.current!.append(canvas)
    let s: GuitarScene
    try {
      s = new GuitarScene(canvas, reduced)
    } catch {
      canvas.remove()
      setBroken(true)
      return
    }
    scene.current = s
    s.onPluck = (string, fret, isTap) => {
      engine.pluck(string, fret, { vel: 0.6 })
      s.pluck(string, fret)
      if (isTap) tap.current?.(string, fret)
    }
    return () => {
      s.dispose()
      canvas.remove()
      scene.current = null
    }
  }, [reduced, tap])

  useEffect(() => scene.current?.setGuitar(GUITARS.find((g) => g.id === id) ?? GUITARS[0]), [id, reduced])
  useEffect(() => scene.current?.setLeftHanded(left), [left, reduced])
  useEffect(() => scene.current?.setGuides(guides), [guides, reduced])
  useEffect(() => scene.current?.setMarks(marks ?? { notes: [] }), [marks, reduced])
  useEffect(() => setView(null), [spot])
  const [a, b] = frets ?? [0, 0]
  useEffect(() => scene.current?.focus(view ?? spot, a ? [a, b] : undefined), [view, spot, a, b, reduced, left])

  useImperativeHandle(ref, () => ({
    strum: (notes, sound = false) => {
      if (sound) engine.strum(notes)
      notes.forEach((n, i) => setTimeout(() => scene.current?.pluck(n.string, n.fret), i * 11))
    },
  }), [])

  return (
    <div className="guitar3d">
      <div ref={box} className="guitar3d-canvas" role="img" aria-label={label} style={{ touchAction: hold ? 'none' : 'pan-y' }} />
      {broken && <p className="guitar3d-broken">Este navegador não abriu o 3D. Ative a aceleração de hardware nas configurações e recarregue a página.</p>}
      {views && !broken && (
        <div className="guitar3d-views" role="group" aria-label="Câmera">
          {VIEWS.map((v) => (
            <button key={v.spot} aria-pressed={(view ?? spot) === v.spot} onClick={() => setView(v.spot)}>
              {v.nome}
            </button>
          ))}
        </div>
      )}
      {views && !broken && <span className="guitar3d-hint"><Glyph name="girar" size={18} /> Arraste para girar, toque nas cordas para ouvir</span>}
    </div>
  )
}

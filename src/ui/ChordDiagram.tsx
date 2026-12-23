import { t } from '../i18n'
import * as say from '../i18n/say'
import { highestFret, lowestFret, voicingFor, type Voicing } from '../music/chords'
import { FINGER_COLORS } from '../three/fingers'
import { useStore } from '../state/store'

/** The traditional chord diagram, with the same finger colors as the 3D guitar. */
export function ChordDiagram({ name, voicing, width = 110 }: { name: string; voicing?: Voicing; width?: number }) {
  const left = useStore((s) => s.leftHanded)
  const v = voicing ?? voicingFor(name)
  if (!v) return null
  const top = highestFret(v) <= 4 ? 1 : lowestFret(v)
  const X = (i: number) => 16 + (left ? 5 - i : i) * 15
  const Y = (f: number) => 24 + (f - top + 0.5) * 22
  return (
    <svg className="diagram" width={width} viewBox="0 0 116 118" role="img" aria-label={`${say.spokenChord(name)}: ${v.frets.map((f, i) => `${say.string(i)} ${f < 0 ? t.music.mutedString : f === 0 ? t.music.openString : t.music.fret(f)}`).join(', ')}`}>
      {[0, 1, 2, 3, 4].map((r) => <line key={r} x1={16} x2={91} y1={24 + r * 22} y2={24 + r * 22} className="d-fret" />)}
      {v.frets.map((_, i) => <line key={i} x1={X(i)} x2={X(i)} y1={24} y2={112} className="d-string" strokeWidth={2.2 - i * 0.24} />)}
      {top === 1 ? <rect x={14} y={19} width={79} height={5} rx={1.5} className="d-nut" /> : <text x={97} y={39} className="d-pos">{t.chords.position(top)}</text>}
      {v.barre && <rect x={Math.min(X(v.barre.from), X(v.barre.to)) - 7} width={Math.abs(X(v.barre.to) - X(v.barre.from)) + 14} y={Y(v.barre.fret) - 7} height={14} rx={7} fill={FINGER_COLORS[v.fingers[v.barre.from]]} opacity={0.55} />}
      {v.frets.map((f, i) =>
        f > 0 ? (
          <g key={i}>
            {(!v.barre || f !== v.barre.fret || v.fingers[i] !== v.fingers[v.barre.from] || i === v.barre.from) && (
              <>
                <circle cx={X(i)} cy={Y(f)} r={7.6} fill={FINGER_COLORS[v.fingers[i]]} />
                <text x={X(i)} y={Y(f) + 4} className="d-num">{v.fingers[i]}</text>
              </>
            )}
          </g>
        ) : f === 0 ? (
          <circle key={i} cx={X(i)} cy={10} r={4} className="d-open" />
        ) : (
          <path key={i} d={`M${X(i) - 4} 6l8 8M${X(i) + 4} 6l-8 8`} className="d-mute" />
        ),
      )}
    </svg>
  )
}

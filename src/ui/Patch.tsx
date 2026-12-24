import type { PatchShape } from '../data/types'
import { t } from '../i18n'
import type { IconName } from '../types/icon'
import { Icon } from './Icon'

const SHAPES: Record<PatchShape, string> = {
  circle: 'M50 5a45 45 0 100 90 45 45 0 100-90z',
  shield: 'M50 5c12 7 26 9 39 8 3 38-8 66-39 82C19 79 8 51 11 13c13 1 27-1 39-8z',
  diamond: 'M50 3c4 0 40 40 44 47-4 7-40 47-44 47S10 57 6 50C10 43 46 3 50 3z',
  pick: 'M50 95C40 95 6 46 6 26 6 9 26 7 50 7s44 2 44 19c0 20-34 69-44 69z',
  coffin: 'M34 4h32l22 28-15 64H27L12 32z',
  hexagon: 'M50 4l40 22v48L50 96 10 74V26z',
  banner: 'M4 20c30-9 62-9 92 0v58c-30 9-62 9-92 0z',
}

export type PatchState = 'done' | 'known' | 'next' | 'future'
type Props = { icon: IconName; shape: PatchShape; color: string; state: PatchState; size?: number; sewing?: boolean }

/** Embroidered patch. It only becomes cloth when the lesson is learned; until then it is a chalk line on the denim. */
export function Patch({ icon, shape, color, state, size = 104, sewing = false }: Props) {
  const d = SHAPES[shape]
  return (
    <span className={`patch patch-${state} ${sewing ? 'patch-sewing' : ''}`} style={{ width: size, height: size, ['--patch' as string]: color }}>
      <svg viewBox="0 0 100 100" aria-hidden>
        <path d={d} className="patch-cloth" />
        <path d={d} className="patch-edge" pathLength={100} />
        <path d={d} className="patch-stitch" pathLength={100} transform="translate(50 50) scale(.86) translate(-50 -50)" />
      </svg>
      <Icon name={icon} size={Math.round(size * (shape === 'banner' ? 0.62 : 0.6))} loop={state === 'next'} playOnMount={sewing} />
    </span>
  )
}

export function Picks({ n, size = 18 }: { n: number; size?: number }) {
  return (
    <span className="picks" role="img" aria-label={t.common.picks(n)}>
      {[1, 2, 3].map((i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 100 100" className={i <= n ? 'on' : ''}>
          <path d={SHAPES.pick} />
        </svg>
      ))}
    </span>
  )
}

import type { ReactNode } from 'react'
import { useAccount } from '../../account/account'
import { SONGS } from '../../data/songs'
import { uniqueChords } from '../../music/chart'
import { songReady } from '../../rules/setlist'
import { href } from '../../router'
import { useStore } from '../../state/store'
import type { IconName } from '../../types/icon'
import { Glyph } from '../../ui/Glyph'
import { Icon } from '../../ui/Icon'

const LEVELS = [
  { level: 1, title: 'Fáceis', text: 'Acordes abertos e melodias simples. As mais próximas do que você já sabe vêm primeiro.' },
  { level: 2, title: 'Médias', text: 'Pestanas, power chords e trocas mais rápidas.' },
  { level: 3, title: 'Difíceis', text: 'Notas e trocas bem rápidas. Comece pela metade da velocidade.' },
]
const COVER: IconName[] = ['vinyl', 'tape']

function Shelf({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return <section className="shelf"><h2>{title}</h2><p className="muted">{text}</p><div className="songs">{children}</div></section>
}

export function Songs() {
  const chords = useStore((s) => s.chords)
  const mine = useStore((s) => s.songs)
  const account = useAccount((s) => s.name)
  const known = Object.keys(chords)
  const ready = (id: string) => {
    const s = SONGS.find((x) => x.id === id)!
    if (s.type === 'riff') return 'Melodia, uma nota por vez'
    const all = uniqueChords(s.chart)
    const n = all.filter((c) => known.includes(c)).length
    return n === all.length ? 'Você já sabe todos os acordes' : `Você sabe ${n} de ${all.length} acordes`
  }
  const card = (s: (typeof SONGS)[number]) => (
    <a key={s.id} className="song" href={href('songs', s.id)}>
      <Icon name={s.type === 'riff' ? COVER[1] : COVER[0]} size={84} />
      <span><strong>{s.title}</strong><small>{s.artist}</small><em className={songReady(s, known) === 1 ? 'ready' : ''}>{ready(s.id)}</em></span>
    </a>
  )
  const byReady = [...SONGS].sort((a, b) => songReady(b, known) - songReady(a, known))
  return (
    <div className="page">
      <header className="page-head"><h1>Músicas</h1></header>
      <a className="import-cta" href={href('songs', 'new')}>
        <Icon name="cable" size={112} />
        <span><strong>Adicionar uma música nova</strong><span>Cole a cifra ou a tablatura. O app acha o jeito mais fácil de tocar com os acordes que você já sabe.</span></span>
        <Glyph name="plus" size={30} />
      </a>
      {mine.length > 0 && (
        <Shelf title="Suas músicas" text={account ? 'Guardadas aqui e na sua conta.' : 'Guardadas só neste navegador.'}>
          {mine.map((s) => <a key={s.id} className="song" href={href('songs', 'mine', s.id)}><Icon name="tape" size={84} /><span><strong>{s.title}</strong><small>{s.artist || 'Sem artista'}</small></span></a>)}
        </Shelf>
      )}
      {LEVELS.map((n) => <Shelf key={n.level} title={n.title} text={n.text}>{byReady.filter((s) => s.level === n.level).map(card)}</Shelf>)}
    </div>
  )
}

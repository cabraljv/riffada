import type { ReactNode } from 'react'
import { useAccount } from '../../account/account'
import { SONGS } from '../../data/songs'
import { t } from '../../i18n'
import { uniqueChords } from '../../music/chart'
import { songReady } from '../../rules/setlist'
import { href } from '../../router'
import { useStore } from '../../state/store'
import type { IconName } from '../../types/icon'
import * as content from '../../ui/content'
import { Glyph } from '../../ui/Glyph'
import { Icon } from '../../ui/Icon'

const LEVELS = [1, 2, 3] as const
const COVER: IconName[] = ['vinyl', 'tape']

function Shelf({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return <section className="shelf"><h2>{title}</h2><p className="muted">{text}</p><div className="songs">{children}</div></section>
}

export function Songs() {
  const chords = useStore((s) => s.chords)
  const mine = useStore((s) => s.songs)
  const account = useAccount((s) => s.name)
  const known = Object.keys(chords)
  const p = t.songs.list
  const ready = (id: string) => {
    const s = SONGS.find((x) => x.id === id)!
    if (s.type === 'riff') return p.melody
    const all = uniqueChords(s.chart)
    const n = all.filter((c) => known.includes(c)).length
    return n === all.length ? p.knowsAll : p.knows(n, all.length)
  }
  const card = (s: (typeof SONGS)[number]) => {
    const { title, artist } = content.song(s)
    return (
      <a key={s.id} className="song" href={href('songs', s.id)}>
        <Icon name={s.type === 'riff' ? COVER[1] : COVER[0]} size={84} />
        <span><strong>{title}</strong><small>{artist}</small><em className={songReady(s, known) === 1 ? 'ready' : ''}>{ready(s.id)}</em></span>
      </a>
    )
  }
  const byReady = [...SONGS].sort((a, b) => songReady(b, known) - songReady(a, known))
  return (
    <div className="page">
      <header className="page-head"><h1>{t.songs.title}</h1></header>
      <a className="import-cta" href={href('songs', 'new')}>
        <Icon name="cable" size={112} />
        <span><strong>{p.add}</strong><span>{p.addText}</span></span>
        <Glyph name="plus" size={30} />
      </a>
      {mine.length > 0 && (
        <Shelf title={p.mine} text={account ? p.savedInAccount : p.savedHere}>
          {mine.map((s) => <a key={s.id} className="song" href={href('songs', 'mine', s.id)}><Icon name="tape" size={84} /><span><strong>{s.title}</strong><small>{s.artist || p.noArtist}</small></span></a>)}
        </Shelf>
      )}
      {LEVELS.map((n) => <Shelf key={n} {...p.levels[n]}>{byReady.filter((s) => s.level === n).map(card)}</Shelf>)}
    </div>
  )
}

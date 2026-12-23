import type { ReactNode } from 'react'
import { useConta } from '../../conta/conta'
import { SONGS } from '../../data/songs'
import { uniqueChords } from '../../music/chart'
import { songReady } from '../../regras/setlist'
import { href } from '../../router'
import { useStore } from '../../state/store'
import type { IconName } from '../../tipos/icone'
import { Glyph } from '../../ui/Glyph'
import { Icon } from '../../ui/Icon'

const NIVEIS = [
  { nivel: 1, titulo: 'Fáceis', texto: 'Acordes abertos e melodias simples. As mais próximas do que você já sabe vêm primeiro.' },
  { nivel: 2, titulo: 'Médias', texto: 'Pestanas, power chords e trocas mais rápidas.' },
  { nivel: 3, titulo: 'Difíceis', texto: 'Notas e trocas bem rápidas. Comece pela metade da velocidade.' },
]
const COVER: IconName[] = ['vinil', 'fita']

function Shelf({ titulo, texto, children }: { titulo: string; texto: string; children: ReactNode }) {
  return <section className="shelf"><h2>{titulo}</h2><p className="muted">{texto}</p><div className="songs">{children}</div></section>
}

export function Songs() {
  const chords = useStore((s) => s.chords)
  const mine = useStore((s) => s.musicas)
  const conta = useConta((s) => s.nome)
  const known = Object.keys(chords)
  const ready = (id: string) => {
    const s = SONGS.find((x) => x.id === id)!
    if (s.tipo === 'riff') return 'Melodia, uma nota por vez'
    const all = uniqueChords(s.chart)
    const n = all.filter((c) => known.includes(c)).length
    return n === all.length ? 'Você já sabe todos os acordes' : `Você sabe ${n} de ${all.length} acordes`
  }
  const card = (s: (typeof SONGS)[number]) => (
    <a key={s.id} className="song" href={href('musicas', s.id)}>
      <Icon name={s.tipo === 'riff' ? COVER[1] : COVER[0]} size={84} />
      <span><strong>{s.titulo}</strong><small>{s.artista}</small><em className={songReady(s, known) === 1 ? 'ready' : ''}>{ready(s.id)}</em></span>
    </a>
  )
  const byReady = [...SONGS].sort((a, b) => songReady(b, known) - songReady(a, known))
  return (
    <div className="page">
      <header className="page-head"><h1>Músicas</h1></header>
      <a className="import-cta" href={href('musicas', 'nova')}>
        <Icon name="cabo" size={112} />
        <span><strong>Adicionar uma música nova</strong><span>Cole a cifra ou a tablatura. O app acha o jeito mais fácil de tocar com os acordes que você já sabe.</span></span>
        <Glyph name="mais" size={30} />
      </a>
      {mine.length > 0 && (
        <Shelf titulo="Suas músicas" texto={conta ? 'Guardadas aqui e na sua conta.' : 'Guardadas só neste navegador.'}>
          {mine.map((s) => <a key={s.id} className="song" href={href('musicas', 'minha', s.id)}><Icon name="fita" size={84} /><span><strong>{s.titulo}</strong><small>{s.artista || 'Sem artista'}</small></span></a>)}
        </Shelf>
      )}
      {NIVEIS.map((n) => <Shelf key={n.nivel} titulo={n.titulo} texto={n.texto}>{byReady.filter((s) => s.nivel === n.nivel).map(card)}</Shelf>)}
    </div>
  )
}

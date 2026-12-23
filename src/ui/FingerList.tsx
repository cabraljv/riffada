import { FINGER_COLORS, type Marks } from '../three/fingers'

const NAME = ['', 'Indicador', 'Médio', 'Anelar', 'Mínimo']
const list = (strings: number[]) => strings.map((s) => 6 - s).sort((a, b) => b - a).map((n) => `${n}ª`).join(' e ')

/** Qual dedo vai em qual corda e casa, sempre à vista. A cor e o número são os mesmos da bolinha na guitarra. */
export function FingerList({ marks, open = true }: { marks: Marks; /** Mostra também as cordas tocadas soltas. */ open?: boolean }) {
  const { notes, barre } = marks
  const posts = [1, 2, 3, 4].flatMap((finger) => {
    const ownNotes = notes.filter((n) => n.finger === finger && n.fret > 0)
    if (barre?.finger === finger) return [{ finger, where: `Deitado na casa ${barre.fret}, da ${6 - barre.from}ª à ${6 - barre.to}ª corda` }]
    return [...new Set(ownNotes.map((n) => n.fret))].map((fret) => ({ finger, where: `${list(ownNotes.filter((n) => n.fret === fret).map((n) => n.string))} corda, casa ${fret}` }))
  })
  const openStrings = notes.filter((n) => n.fret === 0).map((n) => n.string)
  return (
    <ul className="finger-list">
      {posts.map((p) => <li key={`${p.finger}${p.where}`}><i style={{ background: FINGER_COLORS[p.finger] }}>{p.finger}</i><span><strong>{NAME[p.finger]}</strong>{p.where}</span></li>)}
      {open && openStrings.length > 0 && <li><i className="open">0</i><span><strong>{openStrings.length > 1 ? 'Soltas' : 'Solta'}</strong>{list(openStrings).replace(/ e (?=.* e )/g, ', ')} corda{posts.length ? '' : ', sem apertar'}</span></li>}
    </ul>
  )
}

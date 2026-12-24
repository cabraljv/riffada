import { t } from '../i18n'
import { stringNumber } from '../music/theory'
import { FINGER_COLORS, type Marks } from '../three/fingers'

/** The numbers people use, from the thickest string to the thinnest. */
const numbers = (strings: number[]) => strings.map(stringNumber).sort((a, b) => b - a)

/** Which finger goes on which string and fret, always in sight. The color and the number are the same as on the dot on the guitar. */
export function FingerList({ marks, open = true }: { marks: Marks; /** Also shows the strings played open. */ open?: boolean }) {
  const { notes, barre } = marks
  const x = t.lesson.fingerList
  const posts = [1, 2, 3, 4].flatMap((finger) => {
    const ownNotes = notes.filter((n) => n.finger === finger && n.fret > 0)
    if (barre?.finger === finger) return [{ finger, where: x.across(barre.fret, stringNumber(barre.from), stringNumber(barre.to)) }]
    return [...new Set(ownNotes.map((n) => n.fret))].map((fret) => ({ finger, where: x.on(numbers(ownNotes.filter((n) => n.fret === fret).map((n) => n.string)), fret) }))
  })
  const openStrings = notes.filter((n) => n.fret === 0).map((n) => n.string)
  return (
    <ul className="finger-list">
      {posts.map((p) => <li key={`${p.finger}${p.where}`}><i style={{ background: FINGER_COLORS[p.finger] }}>{p.finger}</i><span><strong>{x.names[p.finger]}</strong>{p.where}</span></li>)}
      {open && openStrings.length > 0 && <li><i className="open">0</i><span><strong>{x.open(openStrings.length)}</strong>{x.openStrings(numbers(openStrings), !posts.length)}</span></li>}
    </ul>
  )
}

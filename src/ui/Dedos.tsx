import { FINGER_COLORS, type Marks } from '../three/fingers'

const NOME = ['', 'Indicador', 'Médio', 'Anelar', 'Mínimo']
const lista = (cordas: number[]) => cordas.map((s) => 6 - s).sort((a, b) => b - a).map((n) => `${n}ª`).join(' e ')

/** Qual dedo vai em qual corda e casa, sempre à vista. A cor e o número são os mesmos da bolinha na guitarra. */
export function Dedos({ marks, soltas = true }: { marks: Marks; /** Mostra também as cordas tocadas soltas. */ soltas?: boolean }) {
  const { notes, barre } = marks
  const postos = [1, 2, 3, 4].flatMap((dedo) => {
    const dele = notes.filter((n) => n.finger === dedo && n.fret > 0)
    if (barre?.finger === dedo) return [{ dedo, onde: `Deitado na casa ${barre.fret}, da ${6 - barre.from}ª à ${6 - barre.to}ª corda` }]
    return [...new Set(dele.map((n) => n.fret))].map((casa) => ({ dedo, onde: `${lista(dele.filter((n) => n.fret === casa).map((n) => n.string))} corda, casa ${casa}` }))
  })
  const abertas = notes.filter((n) => n.fret === 0).map((n) => n.string)
  return (
    <ul className="dedos">
      {postos.map((p) => <li key={`${p.dedo}${p.onde}`}><i style={{ background: FINGER_COLORS[p.dedo] }}>{p.dedo}</i><span><strong>{NOME[p.dedo]}</strong>{p.onde}</span></li>)}
      {soltas && abertas.length > 0 && <li><i className="solta">0</i><span><strong>{abertas.length > 1 ? 'Soltas' : 'Solta'}</strong>{lista(abertas).replace(/ e (?=.* e )/g, ', ')} corda{postos.length ? '' : ', sem apertar'}</span></li>}
    </ul>
  )
}

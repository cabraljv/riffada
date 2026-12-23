import type { Card } from '../../data/teoria'
import { mod12 } from '../../music/escalas'
import { Corda } from '../Corda'
import { Piano } from '../Piano'
import { Pulsos } from '../Pulsos'
import { Campo, Improviso, Quadro, Vozes } from './Acordes'
import { Casas } from './Casas'
import { Degraus, Distorcao, Encaixe, Onda } from './Ondas'
import { Faixas, marcas, Melodia, Timbre, useTrecho } from './partes'
import { Casa, Intervalos, Inversao, Passos, Pilha, Quintas, Relogio, Soma, Transpor } from './Relogios'
import { Andamento, Figuras, Fracao, Palmas, Ponto } from './Ritmos'
import { tocaNota } from './toque'

type P = { c: Card; id: string }

function Teclas({ c, id }: P) {
  const { toque } = useTrecho(id, c.ouvir ?? [])
  const d = c.demo
  if (d.t !== 'piano') return null
  return <Piano marks={marcas(d.notas)} labels={d.rotulos && Object.fromEntries(d.notas.map((p, i) => [mod12(p), d.rotulos![i]]))} aceso={toque?.notas} onSom={tocaNota} label="Notas em destaque no teclado" />
}
function Desenho({ c, id }: P) {
  const { trecho, toque } = useTrecho(id, c.ouvir!)
  return <Melodia key={trecho.nome} clip={trecho.clip} i={toque?.i ?? -1} nomes={trecho.nomes} rotulo={`Desenho de ${trecho.nome}`} />
}

/** Demonstrações em que o timbre não muda nada: o som já é parte da explicação. */
const SEM_TIMBRE = new Set(['distorcao', 'pulsos', 'figuras', 'ponto', 'andamento', 'palmas', 'fracao', 'improviso', 'transpor'])
/** O lado vivo do cartão: o desenho, os trechos para ouvir e o timbre. */
export function Palco({ c, id }: P) {
  const { demo: d } = c
  const trechos = c.ouvir ?? []
  const p = { id, trechos }
  const demo = () => {
    switch (d.t) {
      case 'piano': return <Teclas c={c} id={id} />
      case 'relogio': return <Relogio d={d} {...p} />
      case 'onda': return <Onda d={d} {...p} />
      case 'passos': return <Passos d={d} {...p} />
      case 'figuras': return <Figuras d={d} {...p} />
      case 'corda': return <Corda id={id} />
      case 'pulsos': return <Pulsos d={d} id={id} />
      case 'quadro': return <Quadro d={d} {...p} />
      case 'degraus': return <Degraus d={d} {...p} />
      case 'casas': return <Casas d={d} {...p} />
      case 'soma': return <Soma d={d} {...p} />
      case 'intervalos': return <Intervalos d={d} {...p} />
      case 'encaixe': return <Encaixe d={d} {...p} />
      case 'distorcao': return <Distorcao d={d} {...p} />
      case 'casa': return <Casa d={d} {...p} />
      case 'improviso': return <Improviso d={d} {...p} />
      case 'quintas': return <Quintas d={d} {...p} />
      case 'transpor': return <Transpor d={d} {...p} />
      case 'pilha': return <Pilha d={d} {...p} />
      case 'inversao': return <Inversao d={d} {...p} />
      case 'campo': return <Campo d={d} {...p} />
      case 'vozes': return <Vozes d={d} {...p} />
      case 'melodia': return <Desenho c={c} id={id} />
      case 'ponto': return <Ponto d={d} {...p} />
      case 'andamento': return <Andamento d={d} {...p} />
      case 'palmas': return <Palmas d={d} {...p} />
      case 'fracao': return <Fracao d={d} {...p} />
    }
  }
  return (
    <div className={`theory-demo demo-${d.t}`}>
      {!SEM_TIMBRE.has(d.t) && <Timbre />}
      <div className="demo-corpo">{demo()}</div>
      {trechos.length > 0 && d.t !== 'vozes' && <Faixas id={id} trechos={trechos} />}
    </div>
  )
}

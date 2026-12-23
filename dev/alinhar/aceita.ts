import type { Ligacao } from '../../src/tipos/gravacao'
import { alinha, type Cifra, type Mapa, type Som } from './alinhar'

/** Pontos por segundo de gravação. Abaixo disto, cifras de outras músicas pontuam parecido. */
const MINIMO = 0.2
/** Uma melodia sozinha se parece com muita coisa: tem que ganhar com folga das outras. */
const VANTAGEM = 1.8

export type Resultado = { ok: boolean; pontos: number; mapa: Mapa; ligacao: Omit<Ligacao, 'arquivo' | 'origem' | 'sha256'> }

/** Alinha e decide se dá para confiar. `rivais` são melodias que com certeza não são esta. */
export function reconhece(som: Som, cifra: Cifra, rivais: Cifra[] = []): Resultado {
  const m = alinha(som, cifra)
  const arredonda = (t: number) => Math.round(t * 1000) / 1000
  const meia = (t: number) => {
    let i = 0
    for (let k = 1; k < m.batidas.length; k++) if (Math.abs(m.batidas[k] - t) < Math.abs(m.batidas[i] - t)) i = k
    const d = t - m.batidas[i]
    return 2 * i + (Math.abs(d) < 0.02 ? 0 : d > 0 ? 1 : -1)
  }
  const cobre = m.casados.reduce((s, c) => s + c.ate - c.de, 0) / som.segundos
  const pontos = m.pontos / som.segundos
  let ok = m.casados.length > 3 && pontos >= MINIMO
  if (ok && cifra.trechos.some((t) => t.perfil)) ok = cobre > 0.4 && rivais.every((r) => m.pontos > VANTAGEM * alinha(som, r).pontos)
  return {
    ok, pontos, mapa: m,
    ligacao: { segundos: arredonda(som.segundos), tom: m.tom, desafino: arredonda(m.desafino), cobre: Math.round(cobre * 100) / 100, batidas: m.batidas.map(arredonda), trechos: m.casados.map((c) => [c.trecho, meia(c.de), meia(c.ate)]) },
  }
}

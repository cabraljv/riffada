import { uniqueChordNames, type ChartEvent } from './chart'

/** O acorde se apresenta quando muda e no começo de cada compasso. Nas outras batidas ele continua o mesmo. */
export const seApresenta = (events: ChartEvent[], i: number, meter: number) => {
  const e = events[i]
  return !e.chord || i === 0 || events[i - 1].chord !== e.chord || e.beat % meter === 0
}

/** Tempos livres até o próximo nome de acorde: é o espaço que este tem para ser escrito. */
export function espacoDoNome(events: ChartEvent[], i: number, meter: number) {
  for (let k = i + 1; k < events.length; k++) if (seApresenta(events, k, meter)) return events[k].beat - events[i].beat
  return events[i].dur
}

/** Quanto do bloco se desenha: um respiro no fim separa uma batida da outra sem encurtar demais as rápidas. */
export const comprimento = (dur: number) => dur - Math.min(0.14, dur * 0.25)

/** Menor distância entre dois eventos, em tempos: é ela que diz se as notas cabem lado a lado. */
export const menorDistancia = (events: ChartEvent[]) =>
  events.reduce((m, e, i) => (i && e.beat - events[i - 1].beat > 1e-6 ? Math.min(m, e.beat - events[i - 1].beat) : m), 1)

/** Cada acorde da música ganha uma cor, na ordem em que aparece. Só repete quando as cores acabam. */
export const coresDosAcordes = (events: ChartEvent[], cores: string[]) =>
  new Map(uniqueChordNames(events).map((nome, i) => [nome, cores[i % cores.length]]))

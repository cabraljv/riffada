import { LESSONS } from '../data/curriculum'
import { GUITARS, rankFor, TROPHIES, type Trophy } from '../data/rewards'
import { THEORY } from '../data/teoria'
import type { Save } from '../tipos/salvo'
import { streak, totalSeconds } from './dias'

export type Premio = { tipo: 'trofeu'; trofeu: Trophy } | { tipo: 'nivel'; nome: string } | { tipo: 'guitarra'; nome: string } | { tipo: 'meta'; fas: number }

/** Quais troféus o progresso já merece. A chave é o `id` em data/rewards.ts. */
export function merecidos(s: Save, now: number): Record<string, boolean> {
  const dias = streak(s.dias, now)
  const acordes = Object.keys(s.chords).length
  const melhor = Math.max(0, ...Object.values(s.trocas))
  const feitas = Object.values(s.lessons).filter((l) => l.status === 'feita')
  return {
    primeiro: feitas.length > 0,
    fogo3: dias >= 3, fogo7: dias >= 7, fogo30: dias >= 30,
    cinco: acordes >= 5, dez: acordes >= 10,
    troca30: melhor >= 30, troca60: melhor >= 60,
    perfeito: feitas.some((l) => l.palhetas === 3),
    importou: s.musicas.length > 0,
    hora: totalSeconds(s) >= 36_000,
    teoria5: Object.keys(s.teoria).length >= 5,
    teoria: THEORY.every((l) => s.teoria[l.id]),
    colete: LESSONS.every((l) => s.lessons[l.id]),
  }
}

/** Soma fãs e confere troféus, nível e guitarras novas. Troféu ganho não se perde nem muda de data. */
export function premiar(s: Save, fas: number, now: number): { muda: Pick<Save, 'fas' | 'trofeus'>; premios: Premio[] } {
  const total = s.fas + fas
  const premios: Premio[] = []
  const nivel = rankFor(total)
  if (nivel.nivel > rankFor(s.fas).nivel) premios.push({ tipo: 'nivel', nome: nivel.nome })
  for (const g of GUITARS) if (g.fas > s.fas && g.fas <= total) premios.push({ tipo: 'guitarra', nome: g.nome })
  const tem = merecidos(s, now)
  const trofeus = { ...s.trofeus }
  for (const t of TROPHIES) {
    if (!tem[t.id] || trofeus[t.id]) continue
    trofeus[t.id] = now
    premios.push({ tipo: 'trofeu', trofeu: t })
  }
  return { muda: { fas: total, trofeus }, premios }
}

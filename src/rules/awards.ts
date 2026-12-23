import { LESSONS } from '../data/curriculum'
import { GUITARS, rankFor, TROPHIES, type Trophy } from '../data/rewards'
import { THEORY } from '../data/theory'
import type { Save } from '../types/save'
import { streak, totalSeconds } from './days'

export type Award = { type: 'trophy'; trophy: Trophy } | { type: 'level'; name: string } | { type: 'guitar'; name: string } | { type: 'goal'; fans: number }

/** Quais troféus o progresso já merece. A chave é o `id` em data/rewards.ts. */
export function earnedTrophies(s: Save, now: number): Record<string, boolean> {
  const days = streak(s.days, now)
  const chords = Object.keys(s.chords).length
  const best = Math.max(0, ...Object.values(s.changes))
  const done = Object.values(s.lessons).filter((l) => l.status === 'done')
  return {
    first: done.length > 0,
    streak3: days >= 3, streak7: days >= 7, streak30: days >= 30,
    five: chords >= 5, ten: chords >= 10,
    change30: best >= 30, change60: best >= 60,
    flawless: done.some((l) => l.picks === 3),
    imported: s.songs.length > 0,
    hours: totalSeconds(s) >= 36_000,
    theory5: Object.keys(s.theory).length >= 5,
    theory: THEORY.every((l) => s.theory[l.id]),
    vest: LESSONS.every((l) => s.lessons[l.id]),
  }
}

/** Soma fãs e confere troféus, nível e guitarras novas. Troféu ganho não se perde nem muda de data. */
export function grantAwards(s: Save, fans: number, now: number): { changes: Pick<Save, 'fans' | 'trophies'>; awards: Award[] } {
  const total = s.fans + fans
  const awards: Award[] = []
  const level = rankFor(total)
  if (level.level > rankFor(s.fans).level) awards.push({ type: 'level', name: level.name })
  for (const g of GUITARS) if (g.fans > s.fans && g.fans <= total) awards.push({ type: 'guitar', name: g.name })
  const has = earnedTrophies(s, now)
  const trophies = { ...s.trophies }
  for (const t of TROPHIES) {
    if (!has[t.id] || trophies[t.id]) continue
    trophies[t.id] = now
    awards.push({ type: 'trophy', trophy: t })
  }
  return { changes: { fans: total, trophies }, awards }
}

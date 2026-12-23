import type { IconName } from '../types/icon'

export type Guitar = { id: string; name: string; body: 'v' | 'bolt' | 'strat'; color: string; edge: string; finish: 'metal' | 'gloss' | 'matte'; fans: number }
export const GUITARS: Guitar[] = [
  { id: 'sangria', name: 'Sangria', body: 'v', color: '#a3121c', edge: '#efe7d2', finish: 'gloss', fans: 0 },
  { id: 'midnight', name: 'Meia-noite', body: 'strat', color: '#1b2a6b', edge: '#efe7d2', finish: 'metal', fans: 400 },
  { id: 'thunder', name: 'Trovoada', body: 'bolt', color: '#efe7d2', edge: '#15161c', finish: 'gloss', fans: 1200 },
  { id: 'venom', name: 'Peçonha', body: 'v', color: '#2f8f3a', edge: '#0f1412', finish: 'metal', fans: 2500 },
  { id: 'amethyst', name: 'Ametista', body: 'strat', color: '#5c2bb0', edge: '#ffc629', finish: 'metal', fans: 4500 },
  { id: 'doubloon', name: 'Dobrão', body: 'bolt', color: '#d59a1e', edge: '#1c1206', finish: 'metal', fans: 7000 },
]

export const RANKS = [
  { fans: 0, name: 'Roadie' },
  { fans: 150, name: 'Banda de garagem' },
  { fans: 500, name: 'Atração do boteco' },
  { fans: 1200, name: 'Banda de abertura' },
  { fans: 2500, name: 'Nome no cartaz' },
  { fans: 4500, name: 'Atração principal' },
  { fans: 7000, name: 'Disco de ouro' },
  { fans: 10000, name: 'Lenda do metal' },
]
export function rankFor(fans: number) {
  const i = RANKS.findLastIndex((r) => fans >= r.fans)
  const next = RANKS[i + 1]
  return { name: RANKS[i].name, level: i + 1, next, progress: next ? (fans - RANKS[i].fans) / (next.fans - RANKS[i].fans) : 1 }
}

export type Trophy = { id: string; name: string; how: string; icon: IconName }
export const TROPHIES: Trophy[] = [
  { id: 'first', name: 'Plugou', how: 'Conclua a primeira lição', icon: 'cable' },
  { id: 'streak3', name: 'Três noites seguidas', how: 'Treine 3 dias seguidos', icon: 'fire' },
  { id: 'streak7', name: 'Semana de turnê', how: 'Treine 7 dias seguidos', icon: 'van' },
  { id: 'streak30', name: 'Imortal', how: 'Treine 30 dias seguidos', icon: 'skull' },
  { id: 'five', name: 'Mão cheia', how: 'Aprenda 5 acordes', icon: 'horns' },
  { id: 'ten', name: 'Dicionário ambulante', how: 'Aprenda 10 acordes', icon: 'neck' },
  { id: 'change30', name: 'Dedos soltos', how: 'Faça 30 trocas em um minuto', icon: 'bolt' },
  { id: 'change60', name: 'Dedos possuídos', how: 'Faça 60 trocas em um minuto', icon: 'pedal' },
  { id: 'flawless', name: 'Três palhetas', how: 'Termine uma lição com nota máxima', icon: 'pick' },
  { id: 'theory5', name: 'Sabe o porquê', how: 'Conclua 5 lições de teoria', icon: 'tuningFork' },
  { id: 'theory', name: 'Doutor do barulho', how: 'Conclua toda a teoria', icon: 'clock' },
  { id: 'imported', name: 'Pirata de fita', how: 'Adicione uma música sua', icon: 'tape' },
  { id: 'hours', name: 'Dez horas de estrada', how: 'Some 10 horas de treino', icon: 'hourglass' },
  { id: 'vest', name: 'Colete completo', how: 'Costure todos os patches', icon: 'vest' },
]

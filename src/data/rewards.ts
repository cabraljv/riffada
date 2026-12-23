import type { IconName } from '../tipos/icone'

export type Guitar = { id: string; nome: string; corpo: 'v' | 'raio' | 'strat'; cor: string; borda: string; brilho: 'metal' | 'verniz' | 'fosco'; fas: number }
export const GUITARS: Guitar[] = [
  { id: 'sangria', nome: 'Sangria', corpo: 'v', cor: '#a3121c', borda: '#efe7d2', brilho: 'verniz', fas: 0 },
  { id: 'meia-noite', nome: 'Meia-noite', corpo: 'strat', cor: '#1b2a6b', borda: '#efe7d2', brilho: 'metal', fas: 400 },
  { id: 'trovoada', nome: 'Trovoada', corpo: 'raio', cor: '#efe7d2', borda: '#15161c', brilho: 'verniz', fas: 1200 },
  { id: 'peconha', nome: 'Peçonha', corpo: 'v', cor: '#2f8f3a', borda: '#0f1412', brilho: 'metal', fas: 2500 },
  { id: 'ametista', nome: 'Ametista', corpo: 'strat', cor: '#5c2bb0', borda: '#ffc629', brilho: 'metal', fas: 4500 },
  { id: 'dobrao', nome: 'Dobrão', corpo: 'raio', cor: '#d59a1e', borda: '#1c1206', brilho: 'metal', fas: 7000 },
]

export const RANKS = [
  { fas: 0, nome: 'Roadie' },
  { fas: 150, nome: 'Banda de garagem' },
  { fas: 500, nome: 'Atração do boteco' },
  { fas: 1200, nome: 'Banda de abertura' },
  { fas: 2500, nome: 'Nome no cartaz' },
  { fas: 4500, nome: 'Atração principal' },
  { fas: 7000, nome: 'Disco de ouro' },
  { fas: 10000, nome: 'Lenda do metal' },
]
export function rankFor(fas: number) {
  const i = RANKS.findLastIndex((r) => fas >= r.fas)
  const next = RANKS[i + 1]
  return { nome: RANKS[i].nome, nivel: i + 1, next, progress: next ? (fas - RANKS[i].fas) / (next.fas - RANKS[i].fas) : 1 }
}

export type Trophy = { id: string; nome: string; como: string; icon: IconName }
export const TROPHIES: Trophy[] = [
  { id: 'primeiro', nome: 'Plugou', como: 'Conclua a primeira lição', icon: 'cabo' },
  { id: 'fogo3', nome: 'Três noites seguidas', como: 'Treine 3 dias seguidos', icon: 'fogo' },
  { id: 'fogo7', nome: 'Semana de turnê', como: 'Treine 7 dias seguidos', icon: 'van' },
  { id: 'fogo30', nome: 'Imortal', como: 'Treine 30 dias seguidos', icon: 'caveira' },
  { id: 'cinco', nome: 'Mão cheia', como: 'Aprenda 5 acordes', icon: 'chifres' },
  { id: 'dez', nome: 'Dicionário ambulante', como: 'Aprenda 10 acordes', icon: 'braco' },
  { id: 'troca30', nome: 'Dedos soltos', como: 'Faça 30 trocas em um minuto', icon: 'raio' },
  { id: 'troca60', nome: 'Dedos possuídos', como: 'Faça 60 trocas em um minuto', icon: 'pedal' },
  { id: 'perfeito', nome: 'Três palhetas', como: 'Termine uma lição com nota máxima', icon: 'palheta' },
  { id: 'teoria5', nome: 'Sabe o porquê', como: 'Conclua 5 lições de teoria', icon: 'diapasao' },
  { id: 'teoria', nome: 'Doutor do barulho', como: 'Conclua toda a teoria', icon: 'relogio' },
  { id: 'importou', nome: 'Pirata de fita', como: 'Adicione uma música sua', icon: 'fita' },
  { id: 'hora', nome: 'Dez horas de estrada', como: 'Some 10 horas de treino', icon: 'ampulheta' },
  { id: 'colete', nome: 'Colete completo', como: 'Costure todos os patches', icon: 'colete' },
]

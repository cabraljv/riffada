import type { Ligacao } from '../tipos/gravacao'

/** Uma ligação por música, em `gravacoes/<id>.json`. Só a da música aberta é carregada. */
const LIGACOES = import.meta.glob<Ligacao>('./gravacoes/*.json', { import: 'default' })

export const temGravacao = (id: string) => `./gravacoes/${id}.json` in LIGACOES
export const ligacaoDe = (id: string): Promise<Ligacao> | null => LIGACOES[`./gravacoes/${id}.json`]?.() ?? null

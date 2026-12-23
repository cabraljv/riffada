import { limpaRitmos } from '../music/cartas'
import { limpaTreinos } from '../music/evolucao'
import type { Save } from '../tipos/salvo'

export const EMPTY: Save = {
  v: 1, comecou: false, lessons: {}, chords: {}, trocas: {}, fas: 0, dias: {}, metas: {}, trofeus: {},
  musicas: [], teoria: {}, setlist: { dia: '', feitos: [] }, treinos: {}, ritmos: {}, guitarra: 'sangria', canhoto: false, capo: false, meta: 15, entrada: { id: '', nome: '' }, cabo: false, retorno: { ligado: false, timbre: 'auto', volume: 0.8, pedais: {} }, avaliar: 'mic', avaliarTreino: 'auto',
  pista: { sentido: 'horizontal', acorde: 'nome', efeitos: true },
  volumes: { gravacao: 1, guia: 1, bateria: 1, clique: 1 },
}

/** Confere o básico de um backup antes de aceitar. */
export function readBackup(text: string): Save {
  const raw: unknown = JSON.parse(text)
  if (!raw || typeof raw !== 'object') throw new Error('formato')
  const r = raw as Record<string, unknown>
  if (r.v !== 1) throw new Error('formato')
  for (const k of Object.keys(EMPTY) as (keyof Save)[]) {
    if (r[k] === undefined) continue
    const want = EMPTY[k]
    if (typeof r[k] !== typeof want || r[k] === null || Array.isArray(r[k]) !== Array.isArray(want)) throw new Error('formato')
  }
  const s = Object.fromEntries(Object.keys(EMPTY).map((k) => [k, r[k] ?? EMPTY[k as keyof Save]])) as unknown as Save
  const { dia, feitos } = s.setlist
  // O backup pode ter vindo de outro computador: o som no fone volta desligado.
  return { ...s, treinos: limpaTreinos(s.treinos), ritmos: limpaRitmos(s.ritmos), setlist: { dia, feitos }, retorno: EMPTY.retorno }
}

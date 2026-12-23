import { guarda } from '../music/evolucao'
import { igual } from '../state/igual'
import { EMPTY } from '../state/progress'
import type { Save, Tentativa } from '../tipos/salvo'

/**
 * O que vai para a conta. A entrada de áudio, o som no fone, o modo de avaliar, o jeito da pista, os volumes e o plano do dia são
 * deste aparelho: se fossem junto, dois aparelhos abertos ficariam regravando a conta um por cima do outro.
 */
export type Documento = Omit<Save, 'entrada' | 'cabo' | 'retorno' | 'avaliar' | 'avaliarTreino' | 'pista' | 'volumes' | 'setlist'> & { setlist: { dia: string; feitos: string[] } }
export function documento({ entrada: _e, cabo: _c, retorno: _r, avaliar: _a, avaliarTreino: _t, pista: _p, volumes: _v, setlist: { dia, feitos }, ...resto }: Save): Documento {
  return { ...resto, setlist: { dia, feitos } }
}

/**
 * Junta um mapa em três vias. `base` é como estava na última sincronização: só o lado que mudou
 * vale, e o que sumiu de um lado foi apagado de propósito. Se os dois mudaram, `decide` resolve.
 */
function mapa<T>(base: Record<string, T>, a: Record<string, T>, b: Record<string, T>, decide: (a: T, b: T, base?: T) => T): Record<string, T> {
  const out: Record<string, T> = {}
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const [x, y, o] = [a[k], b[k], base[k]]
    let v: T | undefined
    if (igual(x, y)) v = x
    else if (igual(x, o)) v = y
    else if (igual(y, o)) v = x
    else if (x === undefined || y === undefined) v = x ?? y
    else v = decide(x, y, o)
    if (v !== undefined) out[k] = v
  }
  return out
}

/** Soma o que cada lado ganhou desde a base. Sem base, ou com os dois iguais, não há o que somar. */
const soma = (a: number, b: number, base?: number) => (base === undefined || a === b ? Math.max(a, b) : Math.max(a, b, a + b - base))
const recente = <T extends { em: number }>(a: T, b: T) => (a.em >= b.em ? a : b)

/** Une dois históricos: cada tentativa se reconhece pela hora e pelo resultado. */
const historico = (a: Tentativa[], b: Tentativa[]): Tentativa[] =>
  [...new Map([...a, ...b].map((t) => [`${t.em}:${t.juiz}:${t.v}`, t])).values()].sort((x, y) => x.em - y.em).reduce<Tentativa[]>(guarda, [])

/** No mesmo dia, vale tudo que foi feito nos dois lados; o plano é sempre o deste aparelho. */
function setlist(local: Save['setlist'], remoto: Documento['setlist']): Save['setlist'] {
  if (local.dia !== remoto.dia) return local.dia > remoto.dia ? local : remoto
  return { ...local, feitos: [...new Set([...local.feitos, ...remoto.feitos])] }
}

export function juntar(base: Documento | null, local: Save, remoto: Documento): Save {
  const o = base ?? documento(EMPTY)
  const campo = <K extends keyof Documento>(k: K) => (igual(local[k], o[k]) ? remoto[k] : local[k]) as Documento[K]
  const porId = (s: Documento) => Object.fromEntries(s.musicas.map((m) => [m.id, m]))
  return {
    // Primeiro o aparelho inteiro: o que é só dele nunca vem de outro.
    ...local,
    comecou: local.comecou || remoto.comecou,
    lessons: mapa(o.lessons, local.lessons, remoto.lessons, (a, b) => ({
      status: a.status === 'feita' || b.status === 'feita' ? 'feita' : 'sabia', palhetas: Math.max(a.palhetas, b.palhetas), em: Math.max(a.em, b.em),
    })),
    chords: mapa(o.chords, local.chords, remoto.chords, (a, b) => (a.ultimo >= b.ultimo ? a : b)),
    trocas: mapa(o.trocas, local.trocas, remoto.trocas, (a, b) => Math.max(a, b)),
    fas: soma(local.fas, remoto.fas, base?.fas),
    dias: mapa(o.dias, local.dias, remoto.dias, (a, b, z) => soma(a, b, base ? (z ?? 0) : undefined)),
    metas: mapa(o.metas, local.metas, remoto.metas, (a) => a),
    trofeus: mapa(o.trofeus, local.trofeus, remoto.trofeus, (a, b) => Math.min(a, b)),
    teoria: mapa(o.teoria, local.teoria, remoto.teoria, (a, b) => ({ palhetas: Math.max(a.palhetas, b.palhetas), em: Math.max(a.em, b.em) })),
    musicas: Object.values(mapa(porId(o), porId(local), porId(remoto), recente)).sort((a, b) => b.em - a.em),
    setlist: setlist(local.setlist, remoto.setlist),
    treinos: mapa(o.treinos, local.treinos, remoto.treinos, historico),
    // Média móvel não se soma: fica a de quem treinou mais aquela carta.
    ritmos: mapa(o.ritmos, local.ritmos, remoto.ritmos, (a, b) => (a.n >= b.n ? a : b)),
    guitarra: campo('guitarra'), canhoto: campo('canhoto'), capo: campo('capo'), meta: campo('meta'),
  }
}

/** Aceita o documento do servidor mesmo que tenha sido gravado por uma versão mais antiga do app. */
export const completar = (d: Record<string, unknown>): Documento => documento({ ...EMPTY, ...(d as Partial<Save>), v: 1 })

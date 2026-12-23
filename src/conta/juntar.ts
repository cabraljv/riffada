import { guarda, type Tentativa } from '../music/evolucao'
import { EMPTY, type Save } from '../state/progress'

type Mapa = Record<string, unknown>
const igual = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b)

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

/** Soma o que cada lado ganhou desde a base. Sem base, fica o maior, para não contar em dobro. */
const soma = (a: number, b: number, base?: number) => (base === undefined ? Math.max(a, b) : Math.max(a, b, a + b - base))
const recente = <T extends { em: number }>(a: T, b: T) => (a.em >= b.em ? a : b)

/** Une dois históricos: cada tentativa se reconhece pela hora e pelo resultado. */
const historico = (a: Tentativa[], b: Tentativa[]): Tentativa[] =>
  [...new Map([...a, ...b].map((t) => [`${t.em}:${t.juiz}:${t.v}`, t])).values()].sort((x, y) => x.em - y.em).reduce<Tentativa[]>(guarda, [])

/** No mesmo dia, vale tudo que foi feito nos dois lados e o plano deste aparelho. */
function dia(a: Save['setlist'], b: Save['setlist']): Save['setlist'] {
  if (a.dia !== b.dia) return a.dia > b.dia ? a : b
  const plano = a.plano ?? b.plano
  return { dia: a.dia, feitos: [...new Set([...a.feitos, ...b.feitos])], ...(plano ? { plano } : {}) }
}

export function juntar(base: Save | null, local: Save, remoto: Save): Save {
  const o = base ?? EMPTY
  const campo = <K extends keyof Save>(k: K): Save[K] => (igual(local[k], o[k]) ? remoto[k] : local[k])
  const porId = (s: Save) => Object.fromEntries(s.musicas.map((m) => [m.id, m]))
  const out: Save = {
    ...remoto,
    ...local,
    comecou: local.comecou || remoto.comecou,
    lessons: mapa(o.lessons, local.lessons, remoto.lessons, (a, b) => ({
      status: a.status === 'feita' || b.status === 'feita' ? 'feita' : 'sabia', palhetas: Math.max(a.palhetas, b.palhetas), em: Math.max(a.em, b.em),
    })),
    chords: mapa(o.chords, local.chords, remoto.chords, (a, b) => (a.ultimo >= b.ultimo ? a : b)),
    trocas: mapa(o.trocas, local.trocas, remoto.trocas, (a, b) => Math.max(a, b)),
    fas: base ? soma(local.fas, remoto.fas, base.fas) : Math.max(local.fas, remoto.fas),
    dias: mapa(o.dias, local.dias, remoto.dias, (a, b, z) => soma(a, b, base ? (z ?? 0) : undefined)),
    metas: mapa(o.metas, local.metas, remoto.metas, (a) => a),
    trofeus: mapa(o.trofeus, local.trofeus, remoto.trofeus, (a, b) => Math.min(a, b)),
    teoria: mapa(o.teoria, local.teoria, remoto.teoria, (a, b) => ({ palhetas: Math.max(a.palhetas, b.palhetas), em: Math.max(a.em, b.em) })),
    musicas: Object.values(mapa(porId(o), porId(local), porId(remoto), recente)).sort((a, b) => b.em - a.em),
    setlist: dia(local.setlist, remoto.setlist),
    treinos: mapa(o.treinos, local.treinos, remoto.treinos, historico),
    // Média móvel não se soma: fica a de quem treinou mais aquela carta.
    ritmos: mapa(o.ritmos, local.ritmos, remoto.ritmos, (a, b) => (a.n >= b.n ? a : b)),
    guitarra: campo('guitarra'), canhoto: campo('canhoto'), capo: campo('capo'), meta: campo('meta'),
    // A entrada de áudio é deste aparelho: nunca vem de outro.
    entrada: local.entrada, cabo: local.cabo, avaliar: local.avaliar,
  }
  return out
}

/** Aceita o documento do servidor mesmo que tenha sido gravado por uma versão mais antiga do app. */
export const completar = (d: Mapa): Save => ({ ...EMPTY, ...(d as Partial<Save>), v: 1 })

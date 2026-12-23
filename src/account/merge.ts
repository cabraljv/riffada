import { keepAttempt } from '../music/history'
import { isOldSave, newSave } from '../legacy/save'
import { equal } from '../state/equal'
import { EMPTY } from '../state/progress'
import type { Save, Attempt } from '../types/save'

/**
 * O que vai para a conta. A entrada de áudio, o som no fone, o modo de avaliar, o jeito da pista, os volumes e o plano do dia são
 * deste aparelho: se fossem junto, dois aparelhos abertos ficariam regravando a conta um por cima do outro.
 */
export type AccountDoc = Omit<Save, 'input' | 'cable' | 'monitor' | 'judging' | 'highway' | 'volumes' | 'setlist'> & { setlist: { day: string; done: string[] } }
export function toAccountDoc({ input: _e, cable: _c, monitor: _r, judging: _a, highway: _p, volumes: _v, setlist: { day, done }, ...rest }: Save): AccountDoc {
  return { ...rest, setlist: { day, done } }
}

/**
 * Junta um mapa em três vias. `base` é como estava na última sincronização: só o lado que mudou
 * vale, e o que sumiu de um lado foi apagado de propósito. Se os dois mudaram, `decide` resolve.
 */
function mergeMap<T>(base: Record<string, T>, a: Record<string, T>, b: Record<string, T>, decide: (a: T, b: T, base?: T) => T): Record<string, T> {
  const out: Record<string, T> = {}
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const [x, y, o] = [a[k], b[k], base[k]]
    let v: T | undefined
    if (equal(x, y)) v = x
    else if (equal(x, o)) v = y
    else if (equal(y, o)) v = x
    else if (x === undefined || y === undefined) v = x ?? y
    else v = decide(x, y, o)
    if (v !== undefined) out[k] = v
  }
  return out
}

/** Soma o que cada lado ganhou desde a base. Sem base, ou com os dois iguais, não há o que somar. */
const addGains = (a: number, b: number, base?: number) => (base === undefined || a === b ? Math.max(a, b) : Math.max(a, b, a + b - base))
const newest = <T extends { at: number }>(a: T, b: T) => (a.at >= b.at ? a : b)

/** Une dois históricos: cada tentativa se reconhece pela hora e pelo resultado. */
const mergeHistory = (a: Attempt[], b: Attempt[]): Attempt[] =>
  [...new Map([...a, ...b].map((t) => [`${t.at}:${t.judgedBy}:${t.v}`, t])).values()].sort((x, y) => x.at - y.at).reduce<Attempt[]>(keepAttempt, [])

/** No mesmo dia, vale tudo que foi feito nos dois lados; o plano é sempre o deste aparelho. */
function setlist(local: Save['setlist'], remote: AccountDoc['setlist']): Save['setlist'] {
  if (local.day !== remote.day) return local.day > remote.day ? local : remote
  return { ...local, done: [...new Set([...local.done, ...remote.done])] }
}

export function mergeSaves(base: AccountDoc | null, local: Save, remote: AccountDoc): Save {
  const o = base ?? toAccountDoc(EMPTY)
  const field = <K extends keyof AccountDoc>(k: K) => (equal(local[k], o[k]) ? remote[k] : local[k]) as AccountDoc[K]
  const byId = (s: AccountDoc) => Object.fromEntries(s.songs.map((m) => [m.id, m]))
  return {
    // Primeiro o aparelho inteiro: o que é só dele nunca vem de outro.
    ...local,
    started: local.started || remote.started,
    lessons: mergeMap(o.lessons, local.lessons, remote.lessons, (a, b) => ({
      status: a.status === 'done' || b.status === 'done' ? 'done' : 'known', picks: Math.max(a.picks, b.picks), at: Math.max(a.at, b.at),
    })),
    chords: mergeMap(o.chords, local.chords, remote.chords, (a, b) => (a.last >= b.last ? a : b)),
    changes: mergeMap(o.changes, local.changes, remote.changes, (a, b) => Math.max(a, b)),
    fans: addGains(local.fans, remote.fans, base?.fans),
    days: mergeMap(o.days, local.days, remote.days, (a, b, z) => addGains(a, b, base ? (z ?? 0) : undefined)),
    goalsMet: mergeMap(o.goalsMet, local.goalsMet, remote.goalsMet, (a) => a),
    trophies: mergeMap(o.trophies, local.trophies, remote.trophies, (a, b) => Math.min(a, b)),
    theory: mergeMap(o.theory, local.theory, remote.theory, (a, b) => ({ picks: Math.max(a.picks, b.picks), at: Math.max(a.at, b.at) })),
    songs: Object.values(mergeMap(byId(o), byId(local), byId(remote), newest)).sort((a, b) => b.at - a.at),
    setlist: setlist(local.setlist, remote.setlist),
    drills: mergeMap(o.drills, local.drills, remote.drills, mergeHistory),
    // Média móvel não se soma: fica a de quem treinou mais aquela carta.
    paces: mergeMap(o.paces, local.paces, remote.paces, (a, b) => (a.n >= b.n ? a : b)),
    guitar: field('guitar'), leftHanded: field('leftHanded'), capo: field('capo'), goal: field('goal'),
  }
}

/** Aceita o documento do servidor mesmo que tenha sido gravado por uma versão mais antiga do app. */
export const fillDefaults = (d: Record<string, unknown>): AccountDoc => toAccountDoc({ ...EMPTY, ...(isOldSave(d) ? newSave(d) : (d as Partial<Save>)), v: 2 })

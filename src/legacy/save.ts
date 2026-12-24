import type { Save } from '../types/save'
import { EXERCISES, GUITARS, LESSONS, MODES, now, PEDALS, SETLIST, STRUMS, THEORY, TONES, TROPHIES, type Table } from './names'
import { newChord, newDrillKey, newPair } from './words'

type Obj = Record<string, unknown>
const isObj = (x: unknown): x is Obj => !!x && typeof x === 'object' && !Array.isArray(x)
/** Rebuilds a map with new keys and values. Two old keys that become the same one never happens: every table is one to one. */
const each = (x: unknown, key: (k: string) => string, value: (v: Obj) => unknown = (v) => v) =>
  isObj(x) ? Object.fromEntries(Object.entries(x).map(([k, v]) => [key(k), isObj(v) ? value(v) : v])) : x
const rename = (x: Obj, names: Record<string, string>): Obj => Object.fromEntries(Object.entries(x).map(([k, v]) => [names[k] ?? k, v]))
const word = (t: Table, x: unknown) => (typeof x === 'string' ? now(t, x) : x)
const same = (k: string) => k

const attempt = (t: Obj) => {
  const { obs, ...rest } = rename(t, { em: 'at', juiz: 'judgedBy', de: 'hits' })
  // The note next to an attempt was a sentence: "6 acordes" or "84 bpm".
  const m = typeof obs === 'string' ? /^(\d+) (acordes?|bpm)$/.exec(obs) : null
  return { ...rest, judgedBy: word(MODES, rest.judgedBy), ...(m ? { detail: { [m[2] === 'bpm' ? 'bpm' : 'chords']: Number(m[1]) } } : {}) }
}
const song = (s: Obj) => {
  const { version, ...rest } = rename(s, { titulo: 'title', artista: 'artist', texto: 'text', batida: 'strum', tempos: 'beats', em: 'at', versao: 'version', tom: 'shift', letra: 'textScale' })
  return { ...rest, strum: word(STRUMS, rest.strum), ...(version === undefined ? {} : { version: version === 'facil' ? 'easy' : version }) }
}

const FIELDS: Record<string, [name: string, convert?: (x: unknown) => unknown]> = {
  comecou: ['started'],
  lessons: ['lessons', (x) => each(x, (k) => now(LESSONS, k), (r) => ({ status: r.status === 'feita' ? 'done' : 'known', picks: r.palhetas, at: r.em }))],
  chords: ['chords', (x) => each(x, newChord, (r) => ({ level: r.nivel, last: r.ultimo }))],
  trocas: ['changes', (x) => each(x, newPair)],
  fas: ['fans'],
  dias: ['days'],
  metas: ['goalsMet'],
  trofeus: ['trophies', (x) => each(x, (k) => now(TROPHIES, k))],
  musicas: ['songs', (x) => (Array.isArray(x) ? x.filter(isObj).map(song) : x)],
  teoria: ['theory', (x) => each(x, (k) => now(THEORY, k), (r) => ({ picks: r.palhetas, at: r.em }))],
  // The plan had sentences in Portuguese inside. Without it, the app plans the rest of the day again.
  setlist: ['setlist', (x) => (isObj(x) ? { day: x.dia, done: Array.isArray(x.feitos) ? x.feitos.map((i) => (SETLIST.has(String(i)) ? SETLIST.get(String(i)) : now(EXERCISES, String(i)))) : [] } : x)],
  treinos: ['drills', (x) => (isObj(x) ? Object.fromEntries(Object.entries(x).map(([k, l]) => [newDrillKey(k), Array.isArray(l) ? l.filter(isObj).map(attempt) : l])) : x)],
  // A card is a chord ("F7M") or a note on a string ("nota:0:G").
  ritmos: ['paces', (x) => each(x, (k) => (k.startsWith('nota:') ? `note:${k.slice(5)}` : newChord(k)))],
  guitarra: ['guitar', (x) => word(GUITARS, x)],
  canhoto: ['leftHanded'],
  capo: ['capo'],
  meta: ['goal'],
  entrada: ['input', (x) => (isObj(x) ? { id: x.id, name: x.nome } : x)],
  cabo: ['cable'],
  retorno: ['monitor', (x) => (isObj(x) ? { on: x.ligado, tone: word(TONES, x.timbre), volume: x.volume, ...(x.pedais === undefined ? {} : { pedals: each(x.pedais, (k) => now(PEDALS, k)) }) } : x)],
  avaliar: ['judging', (x) => word(MODES, x)],
  avaliarTreino: ['judgingPractice', (x) => word(MODES, x)],
  pista: ['highway', (x) => (isObj(x) ? { direction: x.sentido, chord: x.acorde === 'casas' ? 'frets' : 'name', effects: x.efeitos } : x)],
  volumes: ['volumes', (x) => (isObj(x) ? rename(x, { gravacao: 'recording', guia: 'guide', bateria: 'drums', clique: 'click' }) : x)],
}

/** Everything saved up to version 1 had Portuguese field names. */
export const isOldSave = (x: unknown): x is Obj => isObj(x) && x.v === 1

/**
 * A save, a backup or an account document in the old words. Unknown fields stay as they are, because the server may hold
 * something written by an app this code has never seen.
 */
export function newSave(old: Obj): Partial<Save> {
  const out: Obj = {}
  for (const [k, x] of Object.entries(old)) {
    const [name, convert = same as (x: unknown) => unknown] = FIELDS[k] ?? [k]
    if (x !== undefined) out[name] = convert(x)
  }
  return { ...out, v: 2 } as Partial<Save>
}

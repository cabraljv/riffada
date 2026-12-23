import { EVENTS, EXERCISES, LESSONS, MODES, now, QUESTIONS, REASONS, SLIPS, SONGS, THEORY, TOOLS, VARIANTS, VERDICTS } from './names'
import { newChord, newRoute, newSkill } from './words'

type Obj = Record<string, unknown>
const s = String
/** Renames the fields that exist, dropping none. */
const rename = (x: Obj, names: Record<string, string>): Obj => Object.fromEntries(Object.entries(x).map(([k, v]) => [names[k] ?? k, v]))
/** Converts only the fields that are there. */
const fix = (x: Obj, by: Record<string, (v: never) => unknown>): Obj =>
  Object.fromEntries(Object.entries(x).map(([k, v]) => [k, by[k] && v !== undefined && v !== null ? by[k](v as never) : v]))

const mode = (m: string) => now(MODES, m)
const HOW: Record<string, string> = { ouvido: 'heard', autoavaliado: 'self-rated', tela: 'screen', toque: 'tap' }
const how = (h: string) => HOW[h] ?? h
/** "ler:O acorde do metal", "acorde:Em", "troca:C>F7M". The old title stays: it says which step it was at the time. */
const STEPS: Record<string, string> = { ler: 'read', tocar: 'play', partes: 'parts', mao: 'hand', afinar: 'tune', ache: 'find' }
const step = (k: string) => (/^(acorde|troca):/.test(k) ? newSkill(k) : k.replace(/^[a-z]+/, (w) => STEPS[w] ?? w))

type Shape = { names: Record<string, string>; values?: Record<string, (v: never) => unknown> }
const SHAPES: Record<string, Shape> = {
  sessao: {
    names: { aparelho: 'device' },
    values: { device: (d: Obj) => rename(d, { largura: 'width', altura: 'height', toque: 'touch', idioma: 'language', fuso: 'timeZone' }) },
  },
  tela: { names: { rota: 'route' }, values: { route: (r: string[]) => newRoute(r) } },
  tentativa: {
    names: { estilo: 'style', modo: 'mode', velocidade: 'speed', compassos: 'bars', eventos: 'events', trecho: 'section', repetir: 'loop', guia: 'guide', bateria: 'drums', clique: 'click', entrada: 'input', cabo: 'cable', latencia: 'latency' },
    values: { style: (x: string) => (x === 'acordes' ? 'chords' : x), mode },
  },
  nota: {
    names: { tempo: 'beat', compasso: 'bar', alvo: 'target', anterior: 'previous', motivo: 'reason', soou: 'heard', desvio: 'offset', deslize: 'slip', modo: 'mode', ouvindo: 'listening' },
    values: {
      target: (t: Obj) => fix(rename(t, { acorde: 'chord', notas: 'notes', tecnica: 'technique', palhetada: 'stroke' }), {
        chord: newChord, notes: (l: Obj[]) => l.map((n) => rename(n, { corda: 'string', casa: 'fret', dedo: 'finger' })),
      }),
      previous: newChord, v: (v: string) => now(VERDICTS, v), reason: (r: string) => now(REASONS, r), heard: newChord, mode,
      slip: (d: Obj) => ({ string: d.corda, how: now(SLIPS, s(d.como)) }),
    },
  },
  fim: { names: { completa: 'complete', nota: 'score', otimo: 'perfect', bom: 'good', erro: 'miss', sequencia: 'streak' } },
  autoavaliacao: { names: { alvo: 'target', nota: 'score' }, values: { target: (t: string) => (t === 'tocar' ? 'play' : t === 'volta' ? 'lap' : newSkill(t)) } },
  acorde: { names: { acorde: 'chord', como: 'how', corda: 'string', soou: 'heard', pulou: 'skipped' }, values: { chord: newChord, how, heard: newChord } },
  braco: { names: { corda: 'string', nota: 'note', casa: 'fret', como: 'how', soou: 'heard', pulou: 'skipped' }, values: { how } },
  exercicio: {
    names: { variante: 'variant', valor: 'value', unidade: 'unit', juiz: 'judgedBy', certas: 'right', obs: 'detail' },
    values: {
      id: (x: string) => now(EXERCISES, x), variant: (x: string) => now(VARIANTS, x), judgedBy: mode,
      detail: (x: string) => { const m = /^(\d+) (acordes?|bpm)$/.exec(x); return m ? { [m[2] === 'bpm' ? 'bpm' : 'chords']: Number(m[1]) } : x },
    },
  },
  troca: { names: { de: 'from', para: 'to', como: 'how', trocas: 'changes', segundos: 'seconds', intervalos: 'gaps' }, values: { from: newChord, to: newChord, how } },
  licao: {
    names: { etapa: 'stage', passo: 'step', chave: 'key', nota: 'score' },
    values: { id: (x: string) => now(LESSONS, x), stage: (x: string) => ({ comecou: 'started', passo: 'step', terminou: 'finished', saiu: 'left' })[x] ?? x, key: step },
  },
  teoria: {
    names: { licao: 'lesson', habilidade: 'skill', formato: 'format', pergunta: 'question', certa: 'right' },
    values: {
      lesson: (x: string) => now(THEORY, x), skill: (x: string) => now(QUESTIONS, x),
      format: (x: string) => ({ escolha: 'choice', teclado: 'keyboard', relogio: 'clock', numero: 'number', montar: 'build', compasso: 'bar' })[x] ?? x,
    },
  },
  musica: {
    names: { acao: 'action', titulo: 'title', artista: 'artist', arranjo: 'arrangement', tom: 'shift', acordes: 'chords' },
    values: {
      id: (x: string) => now(SONGS, x), arrangement: (x: string) => (x === 'facil' ? 'easy' : x),
      action: (x: string) => ({ adicionou: 'added', editou: 'edited', excluiu: 'deleted', arranjo: 'arrangement' })[x] ?? x,
    },
  },
  ferramenta: { names: { nome: 'name', dados: 'data' }, values: { name: (x: string) => now(TOOLS, x), data: (d: Obj) => rename(d, { tempos: 'beats' }) } },
}

/** Where the event came from: the address, and the lesson, exercise or arrangement open at the time. */
const where = (e: Obj) => fix(rename(e, { rota: 'route', licao: 'lesson', passo: 'step', chave: 'key', exercicio: 'exercise', variante: 'variant', versao: 'version', tom: 'shift' }), {
  route: (r: string) => newRoute(r.split('/')).join('/'), lesson: (x: string) => now(LESSONS, x), key: step,
  exercise: (x: string) => now(EXERCISES, x), variant: (x: string) => now(VARIANTS, x), version: (x: string) => (x === 'facil' ? 'easy' : x),
})

export const isOldEvent = (r: object) => 'tipo' in r
/** A practice event recorded in the old words. The identity (`eid`), the time and the session never change. */
export function newEvent({ tipo, versao: _v, eid, t, sid, em, ...own }: Obj): Obj {
  const shape = SHAPES[s(tipo)] ?? { names: {} }
  return { type: now(EVENTS, s(tipo)), ...fix(rename(own, shape.names), shape.values ?? {}), eid, version: 2, t, sid, where: where((em ?? {}) as Obj) }
}

const words = (x: unknown, f: (k: string) => string) => Object.fromEntries(Object.entries((x ?? {}) as Obj).map(([k, v]) => [f(k), v]))
/** The running count of one skill. */
export function newSkillCount(h: Obj): Obj {
  const x = rename(h, { certas: 'right', quase: 'almost', motivos: 'reasons', soou: 'heard', desvio: 'offset', medidos: 'measured', ultimas: 'recent', primeira: 'first', ultima: 'last' })
  return { ...x, k: newSkill(s(x.k)), reasons: words(x.reasons, (r) => now(REASONS, r)), heard: words(x.heard, newChord) }
}

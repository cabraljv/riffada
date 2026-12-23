import type { Reason, Verdict } from '../audio/judge'
import type { Slip } from '../audio/slip'
import type { JudgedBy, Mode } from '../types/mode'
import type { AttemptDetail } from '../types/save'

/**
 * Tudo que o app registra sobre o treino. Os eventos só são acrescentados, nunca reescritos.
 * Para mudar o formato de um tipo, aumente VERSAO e trate as duas formas na leitura.
 */
export const EVENT_VERSION = 2

export type Target = {
  chord?: string
  /** Cordas de 0 (Mi grave) a 5; vazio em pergunta de teoria. */
  notes: { string: number; fret: number; finger: number }[]
  technique?: string
  stroke?: 'd' | 'u'
}

export type LogEvent =
  | { type: 'session'; device: { width: number; height: number; touch: boolean; language: string; timeZone: string; app: boolean } }
  | { type: 'screen'; route: string[]; ms: number }
  /** Cada vez que alguém aperta Tocar. `tid` liga as notas à tentativa. */
  | { type: 'attempt'; tid: string; style: 'riff' | 'chords'; mode: Mode; bpm: number; speed: number; bars: number; events: number; section?: [number, number]; loop: boolean; guide: boolean; drums: boolean; click: boolean; input: string; cable: boolean; latency: number }
  | { type: 'note'; tid: string; i: number; beat: number; bar: number; target: Target; previous?: string; v: Verdict; reason?: Reason; heard?: string; offset?: number; slip?: Slip; bpm: number; mode: Mode; listening: boolean }
  | { type: 'end'; tid: string; complete: boolean; score: number | null; perfect: number; good: number; miss: number; streak: number; ms: number }
  /** A pessoa se avaliou: nunca misturar com o que foi ouvido. */
  | { type: 'self-rating'; tid?: string; target: string; score: number }
  | { type: 'chord'; chord: string; how: 'heard' | 'self-rated'; ok: boolean; string?: number; heard?: string; skipped?: boolean; ms: number }
  /** Achar uma nota no braço. `ok` só quando foi de primeira. Corda de 1 (Mi agudo) a 6 (Mi grave). */
  | { type: 'fretboard'; string: number; note: string; fret: number; how: 'heard' | 'screen'; ok: boolean; heard?: string; skipped?: boolean; ms: number }
  /** Uma rodada de um exercício do Treino, com o resultado que entra no histórico. */
  | { type: 'exercise'; id: string; variant?: string; value: number; unit: 'bpm' | 'min' | 'pct'; judgedBy: JudgedBy; right?: number; total?: number; detail?: AttemptDetail }
  | { type: 'change'; from: string; to: string; how: 'heard' | 'tap'; changes: number; seconds: number; gaps: number[] }
  | { type: 'lesson'; id: string; stage: 'started' | 'step' | 'finished' | 'left'; step?: number; /** Identifica o passo mesmo que a lição mude de ordem. */ key?: string; score?: number; ms?: number }
  | { type: 'theory'; lesson: string; skill: string; format: string; question: string; right: boolean; ms: number }
  | { type: 'song'; action: 'added' | 'edited' | 'deleted' | 'arrangement'; id: string; title?: string; artist?: string; arrangement?: string; shift?: number | null; chords?: string[] }
  | { type: 'tool'; name: string; ms: number; data?: Record<string, number | string> }

export type LogRecord = LogEvent & {
  /** Identidade do evento: reenviar ao servidor não duplica. */
  eid: string
  version: number
  /** Momento em milissegundos. */
  t: number
  /** Sessão: uma abertura do app, até 30 minutos parada. */
  sid: string
  /** De onde veio: a rota e o que a página quiser acrescentar (lição, passo, música). */
  where: { route: string; [k: string]: string | number }
}

/** Contagem corrida de uma habilidade: "chord:F", "change:C>F", "fret:5/2", "note:6/G", "theory:t-maior#receita". */
export type Skill = {
  k: string
  n: number
  right: number
  /** Entre as certas, as que saíram fora do tempo. */
  almost: number
  reasons: Partial<Record<Reason, number>>
  /** O que soou no lugar, quando errou a nota. */
  heard: Record<string, number>
  /** Desvio médio em ms: positivo é atraso. */
  offset: number
  measured: number
  /** Últimas 30 respostas, a mais nova por último: 1 certa, 0 errada. */
  recent: string
  first: number
  last: number
}

const emptySkill = (k: string, t: number): Skill => ({ k, n: 0, right: 0, almost: 0, reasons: {}, heard: {}, offset: 0, measured: 0, recent: '', first: t, last: t })

type Strike = { k: string; ok: boolean; almost?: boolean; reason?: Reason; heard?: string; offset?: number }

/** Quais habilidades um evento exercita. Só entra o que foi conferido, nunca autoavaliação. */
export function strikes(e: LogEvent): Strike[] {
  if (e.type === 'theory') return [{ k: `theory:${e.skill}`, ok: e.right }]
  if (e.type === 'chord') return e.how === 'heard' ? [{ k: `chord:${e.chord}`, ok: e.ok, ...(e.heard ? { heard: e.heard } : {}) }] : []
  if (e.type === 'fretboard') return [{ k: `note:${e.string}/${e.note}`, ok: e.ok, ...(e.heard ? { heard: e.heard } : {}) }]
  // Sem nenhum som desde o começo, o problema é o cabo ou o volume.
  if (e.type !== 'note' || !e.listening) return []
  const base = { ok: e.v !== 'miss', almost: e.v === 'good', reason: e.reason, heard: e.heard, offset: e.offset }
  // Batendo no ritmo, só o tempo foi conferido: não diz nada sobre o acorde ou a casa.
  if (e.mode !== 'mic') return [{ k: 'rhythm:tap', ...base }]
  const out: Strike[] = [{ k: 'rhythm:guitar', ...base }]
  if (e.target.chord) {
    out.push({ k: `chord:${e.target.chord}`, ...base })
    if (e.previous && e.previous !== e.target.chord) out.push({ k: `change:${e.previous}>${e.target.chord}`, ...base })
  } else if (e.target.notes.length === 1) {
    const [n] = e.target.notes
    out.push({ k: `fret:${6 - n.string}/${n.fret}`, ...base })
  }
  if (e.target.technique) out.push({ k: `technique:${e.target.technique}`, ...base })
  return out
}

export function addStrike(h: Skill | undefined, g: Strike, t: number): Skill {
  const a = h ?? emptySkill(g.k, t)
  const measured = a.measured + (g.offset === undefined ? 0 : 1)
  return {
    ...a,
    n: a.n + 1,
    right: a.right + (g.ok ? 1 : 0),
    almost: a.almost + (g.almost ? 1 : 0),
    reasons: g.reason ? { ...a.reasons, [g.reason]: (a.reasons[g.reason] ?? 0) + 1 } : a.reasons,
    heard: g.heard && !g.ok ? { ...a.heard, [g.heard]: (a.heard[g.heard] ?? 0) + 1 } : a.heard,
    offset: g.offset === undefined ? a.offset : a.offset + (g.offset - a.offset) / measured,
    measured,
    recent: (a.recent + (g.ok ? '1' : '0')).slice(-30),
    last: t,
  }
}

/** Acerto recente, de 0 a 1. */
export const recentRate = (h: Skill) => (h.recent ? [...h.recent].filter((c) => c === '1').length / h.recent.length : 0)

/** Pontos fracos de um tipo, do pior para o melhor. Exige amostra: três erros não provam nada. */
export const weakSpots = (all: Skill[], prefix: string, minimum = 8, cutoff = 0.75) =>
  all.filter((h) => h.k.startsWith(`${prefix}:`) && h.recent.length >= minimum && recentRate(h) < cutoff).sort((a, b) => recentRate(a) - recentRate(b) || b.n - a.n)

/** Para onde mandar a pessoa treinar uma habilidade. null quando ainda não há tela para isso. */
export function practiceRoute(k: string): string[] | null {
  const [type, rest] = [k.slice(0, k.indexOf(':')), k.slice(k.indexOf(':') + 1)]
  if (type === 'chord') return ['practice', 'cards', 'focus', rest]
  if (type === 'change') return ['practice', 'changes', ...rest.split('>')]
  if (type === 'note') return ['practice', 'notes']
  if (type === 'theory') return ['theory', rest.split('#')[0]]
  return null
}

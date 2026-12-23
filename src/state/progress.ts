import { LESSONS } from '../data/curriculum'
import type { AudioInput } from '../audio/mic'
import { limpaRitmos, type Ritmos } from '../music/cartas'
import { limpaTreinos, type Treinos } from '../music/evolucao'
import type { SetItem } from '../music/setlist'
import type { Ajuste } from '../audio/retorno'
import type { Mode } from '../audio/modo'

export type Versao = 'facil' | 'power' | 'original'
export type LessonRecord = { status: 'feita' | 'sabia'; palhetas: number; em: number }
export type ChordRecord = { nivel: number; ultimo: number }
export type ImportedSong = { id: string; titulo: string; artista: string; texto: string; bpm: number; batida: string; tempos: number; em: number; versao?: Versao; tom?: number | null; letra?: number }

export type Save = {
  v: 1
  comecou: boolean
  lessons: Record<string, LessonRecord>
  chords: Record<string, ChordRecord>
  trocas: Record<string, number>
  fas: number
  dias: Record<string, number>
  metas: Record<string, true>
  trofeus: Record<string, number>
  musicas: ImportedSong[]
  teoria: Record<string, { palhetas: number; em: number }>
  /** O plano fica fixo no dia: concluir um item não pode trocar os outros. */
  setlist: { dia: string; feitos: string[]; plano?: SetItem[] }
  /** Tentativas de cada exercício, da mais antiga para a mais nova. */
  treinos: Treinos
  /** Tempo médio por carta de acorde ou nota do braço. */
  ritmos: Ritmos
  guitarra: string
  canhoto: boolean
  capo: boolean
  meta: number
  /** Aparelho de onde vem o som da guitarra. id vazio é o padrão do sistema. */
  entrada: AudioInput
  /** Guitarra ligada por cabo: o app pode tocar a guia sem se ouvir. */
  cabo: boolean
  /** Som da guitarra de volta no fone do computador. */
  retorno: Ajuste
  avaliar: Mode
}

export const EMPTY: Save = {
  v: 1, comecou: false, lessons: {}, chords: {}, trocas: {}, fas: 0, dias: {}, metas: {}, trofeus: {},
  musicas: [], teoria: {}, setlist: { dia: '', feitos: [] }, treinos: {}, ritmos: {}, guitarra: 'sangria', canhoto: false, capo: false, meta: 15, entrada: { id: '', nome: '' }, cabo: false, retorno: { ligado: false, timbre: 'auto', volume: 0.8 }, avaliar: 'livre',
}

const DAY = 86_400_000
export const dayKey = (t = Date.now()) => {
  const d = new Date(t)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
/** Soma dias pelo calendário, sem errar em mudança de horário. */
export const shiftDay = (t: number, n: number) => {
  const d = new Date(t)
  d.setHours(12, 0, 0, 0)
  d.setDate(d.getDate() + n)
  return d.getTime()
}

/** Dias seguidos com pelo menos 1 minuto. Hoje ainda sem treino não quebra a sequência. */
export function streak(dias: Record<string, number>, now = Date.now()): number {
  const ok = (n: number) => (dias[dayKey(shiftDay(now, n))] ?? 0) >= 60
  let n = 0
  let at = ok(0) ? 0 : -1
  while (ok(at)) {
    n++
    at--
  }
  return n
}

const REST = [1, 2, 4, 7, 14, 30]
/** 0 = acabou de tocar, 1 = hora de revisar, acima disso está enferrujando. */
export const rust = (c: ChordRecord, now = Date.now()) => (now - c.ultimo) / (REST[Math.min(5, c.nivel)] * DAY)
export const rustyChords = (chords: Save['chords'], now = Date.now()) =>
  Object.entries(chords).filter(([, c]) => rust(c, now) >= 1).sort((a, b) => rust(b[1], now) - rust(a[1], now)).map(([n]) => n)

export const nextLesson = (s: Pick<Save, 'lessons'>) => LESSONS.find((l) => !s.lessons[l.id])
export const totalSeconds = (s: Pick<Save, 'dias'>) => Object.values(s.dias).reduce((a, b) => a + b, 0)

/** Nota de 0 a 1 vira de 1 a 3 palhetas. */
export const picksFor = (score: number) => (score >= 0.85 ? 3 : score >= 0.55 ? 2 : 1)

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

import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { LESSONS, lessonById } from '../data/curriculum'
import { THEORY } from '../data/teoria'
import { GUITARS, rankFor, TROPHIES, type Trophy } from '../data/rewards'
import { anota } from '../music/cartas'
import { feito, guarda, type Feito, type Tentativa } from '../music/evolucao'
import { setlist as planToday } from '../music/setlist'
import { SALVO } from './chaves'
import { cofre, useGravacao } from './gravacao'
import { igual } from './igual'
import { dayKey, EMPTY, picksFor, streak, totalSeconds, type ImportedSong, type Save } from './progress'

export type Notice = { id: number; tipo: 'trofeu'; trofeu: Trophy } | { id: number; tipo: 'nivel'; nome: string } | { id: number; tipo: 'guitarra'; nome: string } | { id: number; tipo: 'meta'; fas: number }
export type Reward = { fas: number; palhetas: number; primeira: boolean }

type State = Save & {
  avisos: Notice[]
  begin: (known: string[]) => void
  finishLesson: (id: string, score: number) => Reward
  toggleKnown: (id: string) => void
  practiced: (chord: string, clean: boolean) => void
  recordChange: (key: string, count: number) => { recorde: boolean; fas: number }
  finishSong: (score: number) => Reward
  finishTheory: (id: string | null, score: number) => Reward
  addSeconds: (s: number) => void
  saveSong: (s: ImportedSong) => void
  editSong: (id: string, p: Partial<ImportedSong>) => void
  removeSong: (id: string) => void
  checkSetlist: (item: string) => void
  planSetlist: () => void
  /** Guarda a tentativa e devolve o que ela significou. `fas: false` quando o prêmio já saiu por outro caminho. */
  logAttempt: (key: string, t: Omit<Tentativa, 'em'>, prize?: boolean) => { feito: Feito; fas: number }
  logCards: (cards: { chave: string; s: number }[]) => void
  set: (p: Partial<Pick<Save, 'guitarra' | 'canhoto' | 'capo' | 'meta' | 'entrada' | 'cabo' | 'retorno' | 'avaliar'>>) => void
  restore: (s: Save) => void
  reset: () => void
  dismiss: (id: number) => void
}

let seq = 1

export const useStore = create<State>()(
  persist(
    (set, get) => {
      /** Soma fãs e confere troféus, nível e guitarras novas. */
      const award = (fas: number) => {
        const s = get()
        const total = s.fas + fas
        const avisos: Notice[] = []
        const before = rankFor(s.fas)
        const after = rankFor(total)
        if (after.nivel > before.nivel) avisos.push({ id: seq++, tipo: 'nivel', nome: after.nome })
        for (const g of GUITARS) if (g.fas > s.fas && g.fas <= total) avisos.push({ id: seq++, tipo: 'guitarra', nome: g.nome })
        const dias = streak(s.dias)
        const acordes = Object.keys(s.chords).length
        const melhor = Math.max(0, ...Object.values(s.trocas))
        const feitas = Object.values(s.lessons)
        const has: Record<string, boolean> = {
          primeiro: feitas.some((l) => l.status === 'feita'),
          fogo3: dias >= 3, fogo7: dias >= 7, fogo30: dias >= 30,
          cinco: acordes >= 5, dez: acordes >= 10,
          troca30: melhor >= 30, troca60: melhor >= 60,
          perfeito: feitas.some((l) => l.status === 'feita' && l.palhetas === 3),
          importou: s.musicas.length > 0,
          hora: totalSeconds(s) >= 36_000,
          teoria5: Object.keys(s.teoria).length >= 5,
          teoria: THEORY.every((l) => s.teoria[l.id]),
          colete: LESSONS.every((l) => s.lessons[l.id]),
        }
        const trofeus = { ...s.trofeus }
        for (const t of TROPHIES) {
          if (has[t.id] && !trofeus[t.id]) {
            trofeus[t.id] = Date.now()
            avisos.push({ id: seq++, tipo: 'trofeu', trofeu: t })
          }
        }
        set({ fas: total, trofeus, avisos: [...s.avisos, ...avisos] })
      }

      const learn = (chords: Save['chords'], names: string[], nivel: number) => {
        const out = { ...chords }
        for (const n of names) if (!out[n]) out[n] = { nivel, ultimo: Date.now() }
        return out
      }

      return {
        ...EMPTY,
        avisos: [],
        begin: (known) => {
          const lessons = { ...get().lessons }
          let chords = get().chords
          for (const id of known) {
            lessons[id] ??= { status: 'sabia', palhetas: 0, em: Date.now() }
            chords = learn(chords, lessonById(id)?.ensina ?? [], 2)
          }
          set({ comecou: true, lessons, chords })
          award(0)
        },
        finishLesson: (id, score) => {
          const s = get()
          const lesson = lessonById(id)!
          const old = s.lessons[id]
          const primeira = old?.status !== 'feita'
          const palhetas = picksFor(score)
          const base = (60 + palhetas * 20) * (lesson.show ? 2 : 1)
          const fas = primeira ? base : Math.round(base / 4)
          set({
            lessons: { ...s.lessons, [id]: { status: 'feita', palhetas: Math.max(palhetas, old?.palhetas ?? 0), em: Date.now() } },
            chords: learn(s.chords, lesson.ensina ?? [], 1),
          })
          award(fas)
          return { fas, palhetas, primeira }
        },
        toggleKnown: (id) => {
          const s = get()
          const lessons = { ...s.lessons }
          const teaches = lessonById(id)?.ensina ?? []
          if (lessons[id]) {
            delete lessons[id]
            const chords = { ...s.chords }
            for (const c of teaches) delete chords[c]
            set({ lessons, chords })
          } else {
            lessons[id] = { status: 'sabia', palhetas: 0, em: Date.now() }
            set({ lessons, chords: learn(s.chords, teaches, 2) })
            award(0)
          }
        },
        practiced: (chord, clean) => {
          const s = get()
          const c = s.chords[chord]
          if (!c) return
          // Só sobe uma vez por dia: repetir na mesma sessão não vira memória de longo prazo.
          const fresh = dayKey(c.ultimo) === dayKey()
          const nivel = clean ? (fresh ? c.nivel : Math.min(5, c.nivel + 1)) : Math.max(0, c.nivel - 1)
          set({ chords: { ...s.chords, [chord]: { nivel, ultimo: Date.now() } } })
        },
        recordChange: (key, count) => {
          const s = get()
          const recorde = count > (s.trocas[key] ?? 0)
          if (recorde) set({ trocas: { ...s.trocas, [key]: count } })
          const fas = Math.min(30, Math.round(count / 2)) + (recorde && count > 0 ? 10 : 0)
          award(fas)
          return { recorde, fas }
        },
        finishSong: (score) => {
          const palhetas = picksFor(score)
          const fas = 20 + palhetas * 10
          award(fas)
          return { fas, palhetas, primeira: true }
        },
        finishTheory: (id, score) => {
          const s = get()
          const palhetas = picksFor(score)
          const old = id ? s.teoria[id] : undefined
          const primeira = !!id && !old
          const fas = primeira ? 50 + palhetas * 20 : 10 + palhetas * 5
          if (id) set({ teoria: { ...s.teoria, [id]: { palhetas: Math.max(palhetas, old?.palhetas ?? 0), em: Date.now() } } })
          award(fas)
          return { fas, palhetas, primeira }
        },
        addSeconds: (n) => {
          const s = get()
          const k = dayKey()
          const total = (s.dias[k] ?? 0) + n
          set({ dias: { ...s.dias, [k]: total } })
          if (total >= s.meta * 60 && !s.metas[k]) {
            set({ metas: { ...s.metas, [k]: true }, avisos: [...get().avisos, { id: seq++, tipo: 'meta', fas: 50 }] })
            award(50)
          } else if (total >= 60 && total - n < 60) award(0)
        },
        saveSong: (song) => {
          set({ musicas: [song, ...get().musicas.filter((m) => m.id !== song.id)] })
          award(0)
        },
        editSong: (id, p) => set({ musicas: get().musicas.map((m) => (m.id === id ? { ...m, ...p } : m)) }),
        removeSong: (id) => set({ musicas: get().musicas.filter((m) => m.id !== id) }),
        checkSetlist: (item) => {
          const { setlist } = get()
          const dia = dayKey()
          const now = setlist.dia === dia ? setlist : { dia, feitos: [] }
          if (!now.feitos.includes(item)) set({ setlist: { ...now, feitos: [...now.feitos, item] } })
        },
        planSetlist: () => {
          const { setlist } = get()
          const dia = dayKey()
          if (setlist.dia === dia && setlist.plano) return
          set({ setlist: { dia, feitos: setlist.dia === dia ? setlist.feitos : [], plano: planToday(getSave()) } })
        },
        logAttempt: (key, t, prize = true) => {
          const { treinos } = get()
          const list = treinos[key] ?? []
          const novo = { ...t, em: Date.now() }
          const f = feito(list, novo)
          const fas = prize ? 10 + (f === 'recorde' ? 10 : f === 'primeira' ? 5 : 0) : 0
          set({ treinos: { ...treinos, [key]: guarda(list, novo) } })
          if (prize) award(fas)
          return { feito: f, fas }
        },
        logCards: (cards) => set({ ritmos: cards.reduce((r, c) => anota(r, c.chave, c.s), get().ritmos) }),
        set: (p) => set(p),
        restore: (s) => set({ ...s, avisos: [] }),
        reset: () => set({ ...EMPTY, avisos: [] }),
        dismiss: (id) => set({ avisos: get().avisos.filter((a) => a.id !== id) }),
      }
    },
    {
      name: SALVO,
      // Sem localStorage (navegador que bloqueia, testes) o acesso já falha aqui e o progresso vive só na memória.
      storage: createJSONStorage(() => localStorage && cofre),
      version: 2,
      // Até a versão 1 ouvir a guitarra vinha desligado, e quase ninguém tinha escolhido isso.
      migrate: (s, v) => (v < 2 ? { ...(s as Save), avaliar: 'mic' } : s) as State,
      partialize: (s) => Object.fromEntries(Object.keys(EMPTY).map((k) => [k, s[k as keyof Save]])) as unknown as Save,
    },
  ),
)

export const getSave = (): Save =>
  Object.fromEntries(Object.keys(EMPTY).map((k) => [k, useStore.getState()[k as keyof Save]])) as unknown as Save

/** Troca só o que mudou de verdade: refazer uma lista igual reiniciaria a música que está tocando. */
export function adotar(s: Partial<Save>) {
  const daqui = getSave()
  const novo = Object.entries(s).filter(([k, v]) => k in EMPTY && !igual(v, daqui[k as keyof Save]))
  if (novo.length) useStore.setState(Object.fromEntries(novo))
}

/** Outra aba pode ter treinado: o que está gravado vale mais que a memória desta. */
export function reler() {
  if (useGravacao.getState().falhou) return
  try {
    const { state } = JSON.parse(localStorage.getItem(SALVO) ?? '{}') as { state?: Partial<Save> }
    if (state) adotar(state)
  } catch {
    // Gravação estragada: fica o que está na memória.
  }
}

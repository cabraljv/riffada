import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { lessonById } from '../data/curriculum'
import { anota } from '../music/cartas'
import type { Feito } from '../music/evolucao'
import { dayKey } from '../regras/dias'
import { exercicio, FAS_DA_META, jaSabe, licao, musica, naoSabe, tempo, teoria, troca, type Reward } from '../regras/ganhos'
import { tocou } from '../regras/memoria'
import { premiar, type Premio } from '../regras/premios'
import { setlist as planToday } from '../regras/setlist'
import type { ImportedSong, Save, Tentativa } from '../tipos/salvo'
import { SALVO } from './chaves'
import { cofre, useGravacao } from './gravacao'
import { igual } from './igual'
import { EMPTY } from './progress'

export type Notice = Premio & { id: number }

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
  /** Guarda a tentativa e devolve o que ela significou. `prize: false` quando o prêmio já saiu por outro caminho. */
  logAttempt: (key: string, t: Omit<Tentativa, 'em'>, prize?: boolean) => { feito: Feito; fas: number }
  logCards: (cards: { chave: string; s: number }[]) => void
  set: (p: Partial<Pick<Save, 'guitarra' | 'canhoto' | 'capo' | 'meta' | 'entrada' | 'cabo' | 'retorno' | 'avaliar' | 'avaliarTreino' | 'pista' | 'volumes'>>) => void
  restore: (s: Save) => void
  reset: () => void
  dismiss: (id: number) => void
}

let seq = 1

export const useStore = create<State>()(
  persist(
    (set, get) => {
      /**
       * Grava o que mudou, soma fãs e confere os prêmios. Zero fãs também confere: um dia a mais ou um acorde novo
       * rende troféu sem render fãs.
       */
      const premia = (muda: Partial<Save>, fas: number, now: number, antes: Premio[] = []) => {
        const s = get()
        const p = premiar({ ...s, ...muda }, fas, now)
        const novos = [...antes, ...p.premios].map((x): Notice => ({ ...x, id: seq++ }))
        set({ ...muda, ...p.muda, avisos: [...s.avisos, ...novos] })
      }

      return {
        ...EMPTY,
        avisos: [],
        begin: (known) => {
          const now = Date.now()
          premia({ comecou: true, ...jaSabe(get(), known, now) }, 0, now)
        },
        finishLesson: (id, score) => {
          const now = Date.now()
          const { muda, rende } = licao(get(), lessonById(id)!, score, now)
          premia(muda, rende.fas, now)
          return rende
        },
        toggleKnown: (id) => {
          const now = Date.now()
          if (get().lessons[id]) set(naoSabe(get(), id))
          else premia(jaSabe(get(), [id], now), 0, now)
        },
        practiced: (chord, clean) => {
          const { chords } = get()
          if (chords[chord]) set({ chords: { ...chords, [chord]: tocou(chords[chord], clean, Date.now()) } })
        },
        recordChange: (key, count) => {
          const { muda, recorde, fas } = troca(get(), key, count)
          premia(muda, fas, Date.now())
          return { recorde, fas }
        },
        finishSong: (score) => {
          const rende = musica(score)
          premia({}, rende.fas, Date.now())
          return rende
        },
        finishTheory: (id, score) => {
          const now = Date.now()
          const { muda, rende } = teoria(get(), id, score, now)
          premia(muda, rende.fas, now)
          return rende
        },
        addSeconds: (n) => {
          const now = Date.now()
          const { muda, meta, confere } = tempo(get(), n, now)
          if (meta) premia(muda, FAS_DA_META, now, [{ tipo: 'meta', fas: FAS_DA_META }])
          else if (confere) premia(muda, 0, now)
          else set(muda)
        },
        saveSong: (song) => premia({ musicas: [song, ...get().musicas.filter((m) => m.id !== song.id)] }, 0, Date.now()),
        editSong: (id, p) => set({ musicas: get().musicas.map((m) => (m.id === id ? { ...m, ...p } : m)) }),
        removeSong: (id) => set({ musicas: get().musicas.filter((m) => m.id !== id) }),
        checkSetlist: (item) => {
          const { setlist } = get()
          const dia = dayKey(Date.now())
          const hoje = setlist.dia === dia ? setlist : { dia, feitos: [] }
          if (!hoje.feitos.includes(item)) set({ setlist: { ...hoje, feitos: [...hoje.feitos, item] } })
        },
        planSetlist: () => {
          const { setlist } = get()
          const now = Date.now()
          const dia = dayKey(now)
          if (setlist.dia === dia && setlist.plano) return
          set({ setlist: { dia, feitos: setlist.dia === dia ? setlist.feitos : [], plano: planToday(getSave(), undefined, now) } })
        },
        logAttempt: (key, t, prize = true) => {
          const now = Date.now()
          const { muda, feito, fas } = exercicio(get(), key, { ...t, em: now })
          if (!prize) {
            set(muda)
            return { feito, fas: 0 }
          }
          premia(muda, fas, now)
          return { feito, fas }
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
      version: 3,
      migrate: (salvo, v) => {
        let s = salvo as Partial<Save>
        // Até a versão 1 ouvir a guitarra vinha desligado, e quase ninguém tinha escolhido isso.
        if (v < 2) s = { ...s, avaliar: 'mic' }
        // Até a versão 2 a pista vinha em pé, com o número das casas, e isso ficava gravado mesmo sem ninguém escolher.
        if (v < 3) s = { ...s, pista: EMPTY.pista }
        return s as State
      },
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

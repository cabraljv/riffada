import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { lessonById } from '../data/curriculum'
import { recordPace } from '../music/cards'
import type { Feat } from '../music/history'
import { dayKey } from '../rules/days'
import { exercise, GOAL_FANS, markKnown, lesson, song, unmarkKnown, time, theory, chordChange, type Reward } from '../rules/earnings'
import { playedChord } from '../rules/memory'
import { grantAwards, type Award } from '../rules/awards'
import { setlist as planToday } from '../rules/setlist'
import type { ImportedSong, Save, Attempt } from '../types/save'
import { SAVE_KEY } from './keys'
import { safeStorage, useStorageStatus } from './storage'
import { equal } from './equal'
import { EMPTY } from './progress'

export type Notice = Award & { id: number }

type State = Save & {
  notices: Notice[]
  begin: (known: string[]) => void
  finishLesson: (id: string, score: number) => Reward
  toggleKnown: (id: string) => void
  practiced: (chord: string, clean: boolean) => void
  recordChange: (key: string, count: number) => { isRecord: boolean; fans: number }
  finishSong: (score: number) => Reward
  finishTheory: (id: string | null, score: number) => Reward
  addSeconds: (s: number) => void
  saveSong: (s: ImportedSong) => void
  editSong: (id: string, p: Partial<ImportedSong>) => void
  removeSong: (id: string) => void
  checkSetlist: (item: string) => void
  planSetlist: () => void
  /** Stores the attempt and returns what it meant. `prize: false` when the reward was already given some other way. */
  logAttempt: (key: string, t: Omit<Attempt, 'at'>, prize?: boolean) => { feat: Feat; fans: number }
  logCards: (cards: { key: string; s: number }[]) => void
  set: (p: Partial<Pick<Save, 'guitar' | 'leftHanded' | 'capo' | 'goal' | 'input' | 'cable' | 'monitor' | 'judging' | 'judgingPractice' | 'highway' | 'volumes'>>) => void
  restore: (s: Save) => void
  reset: () => void
  dismiss: (id: number) => void
}

let seq = 1

export const useStore = create<State>()(
  persist(
    (set, get) => {
      /**
       * Writes what changed, adds fans and checks the awards. Zero fans is checked too: one more day or a new chord
       * can earn a trophy without earning fans.
       */
      const applyAwards = (changes: Partial<Save>, fans: number, now: number, before: Award[] = []) => {
        const s = get()
        const p = grantAwards({ ...s, ...changes }, fans, now)
        const fresh = [...before, ...p.awards].map((x): Notice => ({ ...x, id: seq++ }))
        set({ ...changes, ...p.changes, notices: [...s.notices, ...fresh] })
      }

      return {
        ...EMPTY,
        notices: [],
        begin: (known) => {
          const now = Date.now()
          applyAwards({ started: true, ...markKnown(get(), known, now) }, 0, now)
        },
        finishLesson: (id, score) => {
          const now = Date.now()
          const { changes, reward } = lesson(get(), lessonById(id)!, score, now)
          applyAwards(changes, reward.fans, now)
          return reward
        },
        toggleKnown: (id) => {
          const now = Date.now()
          if (get().lessons[id]) set(unmarkKnown(get(), id))
          else applyAwards(markKnown(get(), [id], now), 0, now)
        },
        practiced: (chord, clean) => {
          const { chords } = get()
          if (chords[chord]) set({ chords: { ...chords, [chord]: playedChord(chords[chord], clean, Date.now()) } })
        },
        recordChange: (key, count) => {
          const { changes, isRecord, fans } = chordChange(get(), key, count)
          applyAwards(changes, fans, Date.now())
          return { isRecord, fans }
        },
        finishSong: (score) => {
          const reward = song(score)
          applyAwards({}, reward.fans, Date.now())
          return reward
        },
        finishTheory: (id, score) => {
          const now = Date.now()
          const { changes, reward } = theory(get(), id, score, now)
          applyAwards(changes, reward.fans, now)
          return reward
        },
        addSeconds: (n) => {
          const now = Date.now()
          const { changes, goal, check } = time(get(), n, now)
          if (goal) applyAwards(changes, GOAL_FANS, now, [{ type: 'goal', fans: GOAL_FANS }])
          else if (check) applyAwards(changes, 0, now)
          else set(changes)
        },
        saveSong: (song) => applyAwards({ songs: [song, ...get().songs.filter((m) => m.id !== song.id)] }, 0, Date.now()),
        editSong: (id, p) => set({ songs: get().songs.map((m) => (m.id === id ? { ...m, ...p } : m)) }),
        removeSong: (id) => set({ songs: get().songs.filter((m) => m.id !== id) }),
        checkSetlist: (item) => {
          const { setlist } = get()
          const day = dayKey(Date.now())
          const today = setlist.day === day ? setlist : { day, done: [] }
          if (!today.done.includes(item)) set({ setlist: { ...today, done: [...today.done, item] } })
        },
        planSetlist: () => {
          const { setlist } = get()
          const now = Date.now()
          const day = dayKey(now)
          if (setlist.day === day && setlist.plan) return
          set({ setlist: { day, done: setlist.day === day ? setlist.done : [], plan: planToday(getSave(), undefined, now) } })
        },
        logAttempt: (key, t, prize = true) => {
          const now = Date.now()
          const { changes, feat, fans } = exercise(get(), key, { ...t, at: now })
          if (!prize) {
            set(changes)
            return { feat, fans: 0 }
          }
          applyAwards(changes, fans, now)
          return { feat, fans }
        },
        logCards: (cards) => set({ paces: cards.reduce((r, c) => recordPace(r, c.key, c.s), get().paces) }),
        set: (p) => set(p),
        restore: (s) => set({ ...s, notices: [] }),
        reset: () => set({ ...EMPTY, notices: [] }),
        dismiss: (id) => set({ notices: get().notices.filter((a) => a.id !== id) }),
      }
    },
    {
      name: SAVE_KEY,
      // Without localStorage (a browser that blocks it, tests) the access fails right here and the progress lives only in memory.
      storage: createJSONStorage(() => localStorage && safeStorage),
      // Saves from before this version had other names, and take-old-data.ts already moved them.
      version: 1,
      partialize: (s) => Object.fromEntries(Object.keys(EMPTY).map((k) => [k, s[k as keyof Save]])) as unknown as Save,
    },
  ),
)

export const getSave = (): Save =>
  Object.fromEntries(Object.keys(EMPTY).map((k) => [k, useStore.getState()[k as keyof Save]])) as unknown as Save

/** Replaces only what really changed: rebuilding an equal list would restart the song that is playing. */
export function adoptSave(s: Partial<Save>) {
  const here = getSave()
  const fresh = Object.entries(s).filter(([k, v]) => k in EMPTY && !equal(v, here[k as keyof Save]))
  if (fresh.length) useStore.setState(Object.fromEntries(fresh))
}

/** Another tab may have practiced: what is stored counts more than the memory of this one. */
export function rereadSave() {
  if (useStorageStatus.getState().failed) return
  try {
    const { state } = JSON.parse(localStorage.getItem(SAVE_KEY) ?? '{}') as { state?: Partial<Save> }
    if (state) adoptSave(state)
  } catch {
    // Damaged data: keep what is in memory.
  }
}

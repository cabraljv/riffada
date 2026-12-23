import { CLASSICOS } from './classicos'
import { INTERNACIONAIS } from './internacionais'
import { NACIONAIS } from './nacionais'
import type { Song } from './tipos'
import { TRADICIONAIS } from './tradicionais'

export type { Song }

/** O id fica guardado no histórico das pessoas: nunca mude um que já existe. */
export const SONGS: Song[] = [...CLASSICOS, ...TRADICIONAIS, ...INTERNACIONAIS, ...NACIONAIS]
export const songById = (id: string) => SONGS.find((s) => s.id === id)

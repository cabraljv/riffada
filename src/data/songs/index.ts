import { CLASSICS } from './classics'
import { INTERNATIONAL } from './international'
import { BRAZILIAN } from './brazilian'
import type { Song } from './types'
import { TRADITIONAL } from './traditional'

export type { Song }

/** O id fica guardado no histórico das pessoas: nunca mude um que já existe. */
export const SONGS: Song[] = [...CLASSICS, ...TRADITIONAL, ...INTERNATIONAL, ...BRAZILIAN]
export const songById = (id: string) => SONGS.find((s) => s.id === id)

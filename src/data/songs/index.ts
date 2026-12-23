import { CLASSICS } from './classics'
import { INTERNATIONAL } from './international'
import { BRAZILIAN } from './brazilian'
import type { Song } from './types'
import { TRADITIONAL } from './traditional'

export type { Song }

/** The id is kept in people's history: never change one that exists. */
export const SONGS: Song[] = [...CLASSICS, ...TRADITIONAL, ...INTERNATIONAL, ...BRAZILIAN]
export const songById = (id: string) => SONGS.find((s) => s.id === id)

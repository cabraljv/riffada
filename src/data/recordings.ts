import type { RecordingLink } from '../types/recording'

/** Uma ligação por música, em `gravacoes/<id>.json`. Só a da música aberta é carregada. */
const LINKS = import.meta.glob<RecordingLink>('./recordings/*.json', { import: 'default' })

export const hasRecording = (id: string) => `./recordings/${id}.json` in LINKS
export const recordingLink = (id: string): Promise<RecordingLink> | null => LINKS[`./recordings/${id}.json`]?.() ?? null

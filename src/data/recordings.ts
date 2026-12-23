import type { RecordingLink } from '../types/recording'

/** One link per song, in `recordings/<id>.json`. Only the one of the open song is loaded. */
const LINKS = import.meta.glob<RecordingLink>('./recordings/*.json', { import: 'default' })

export const hasRecording = (id: string) => `./recordings/${id}.json` in LINKS
export const recordingLink = (id: string): Promise<RecordingLink> | null => LINKS[`./recordings/${id}.json`]?.() ?? null

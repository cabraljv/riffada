/**
 * Where the chord sheet of a song falls in a recording. It is computed once by `dev/link.html` and kept in the repository;
 * the audio stays only on the server.
 */
export type RecordingLink = {
  /** Name on the server and the one of the file it came from. */
  file: string
  source: string
  sha256: string
  seconds: number
  /** Half steps the recording sounds above the sheet, and the remainder that is less than a half step. */
  shift: number
  detune: number
  /** Share of the recording where the sheet holds, from 0 to 1. */
  coverage: number
  /** The second of each beat heard. */
  beats: number[]
  /** Section of the sheet and the half beats where it starts and ends. */
  sections: [section: number, from: number, to: number][]
}

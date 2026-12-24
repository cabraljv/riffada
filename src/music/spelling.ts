import { chordLabel, chordName, parseChordName } from './theory'

/**
 * The spelling the app uses inside, for a name someone typed or that came from a Brazilian chord sheet: "F7M" is the
 * same chord as "Fmaj7" in the library and in the history. A name that says more than the app keeps, like "Bb7(9)",
 * stays as it came.
 */
export function appSpelling(name: string): string {
  const c = parseChordName(name)
  const root = /^[A-G][#b♯♭]?/.exec(name)?.[0]
  if (!c || !root) return name
  const suffix = chordName({ root: 0, quality: c.quality, bass: null }).slice(1)
  const full = root + suffix + (c.bass === null ? '' : name.slice(name.lastIndexOf('/')))
  return chordLabel(full, 'brazilian') === name ? full : name
}

/** Which side the notes come from: from above, towards the player, or from the right, like in a tab. */
export type Direction = 'vertical' | 'horizontal'
/** What a chord shows on the highway: the fret of each string or just its name. */
export type ChordLabelMode = 'frets' | 'name'
export type HighwaySettings = { direction: Direction; chord: ChordLabelMode; /** Sparks on a hit and fire on a streak of perfect ones. */ effects: boolean }

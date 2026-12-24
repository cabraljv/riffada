/** Color of each finger, the same in 3D, in the diagrams and in the tabs. 0 = open string. */
export const FINGER_COLORS = ['#efe7d2', '#ffc629', '#f0453a', '#9b6bff', '#2cc5a5']

export type Marker = { string: number; fret: number; finger: number }
export type Marks = { notes: Marker[]; muted?: number[]; next?: Marker[]; barre?: { fret: number; from: number; to: number; finger: number } }

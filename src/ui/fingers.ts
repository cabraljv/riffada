/** Cor de cada dedo, a mesma no 3D, nos diagramas e nas tablaturas. 0 = corda solta. */
export const FINGER_COLORS = ['#efe7d2', '#ffc629', '#f0453a', '#9b6bff', '#2cc5a5']

export type Marker = { string: number; fret: number; finger: number }
export type Marks = { notes: Marker[]; muted?: number[]; next?: Marker[]; barre?: { fret: number; from: number; to: number; finger: number } }

/** De que lado as notas vêm: de cima, na direção de quem toca, ou da direita, como numa tablatura. */
export type Direction = 'vertical' | 'horizontal'
/** O que um acorde mostra na pista: a casa de cada corda ou só o nome dele. */
export type ChordLabelMode = 'frets' | 'name'
export type HighwaySettings = { direction: Direction; chord: ChordLabelMode; /** Faíscas no acerto e fogo na sequência em cheio. */ effects: boolean }

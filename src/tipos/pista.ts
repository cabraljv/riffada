/** De que lado as notas vêm: de cima, na direção de quem toca, ou da direita, como numa tablatura. */
export type Sentido = 'vertical' | 'horizontal'
/** O que um acorde mostra na pista: a casa de cada corda ou só o nome dele. */
export type RotuloAcorde = 'casas' | 'nome'
export type Pista = { sentido: Sentido; acorde: RotuloAcorde; /** Faíscas no acerto e fogo na sequência em cheio. */ efeitos: boolean }

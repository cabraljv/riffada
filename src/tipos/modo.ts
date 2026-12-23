/** Como a pessoa quer ser avaliada: não é, batendo no ritmo ou com o app ouvindo a guitarra. */
export type Mode = 'livre' | 'toque' | 'mic'
/** Quem disse que saiu certo: a guitarra ouvida, a batida no ritmo, a tela tocada ou a própria pessoa. */
export type Juiz = Mode | 'tela'

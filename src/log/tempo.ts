let soma = 0
let desde: number | null = document.hidden ? null : performance.now()

/** Milissegundos com o app na frente da pessoa. Tela apagada ou outra aba não contam como treino. */
export const tempoVisivel = () => Math.round(soma + (desde === null ? 0 : performance.now() - desde))

document.addEventListener('visibilitychange', () => {
  soma = tempoVisivel()
  desde = document.hidden ? null : performance.now()
})

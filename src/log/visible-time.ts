let total = 0
let since: number | null = document.hidden ? null : performance.now()

/** Milissegundos com o app na frente da pessoa. Tela apagada ou outra aba não contam como treino. */
export const visibleTime = () => Math.round(total + (since === null ? 0 : performance.now() - since))

document.addEventListener('visibilitychange', () => {
  total = visibleTime()
  since = document.hidden ? null : performance.now()
})

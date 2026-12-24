import type { Texts } from '..'

export const common: Texts['common'] = {
  back: 'Voltar',
  close: 'Fechar',
  cancel: 'Cancelar',
  continue: 'Continuar',
  tryAgain: 'Tentar de novo',
  done: 'Pronto',
  play: 'Tocar',
  stop: 'Parar',
  listen: 'Ouvir',
  and: 'e',
  fans: (n) => `Mais ${n} fãs.`,
  picks: (n) => `${n} de 3 palhetas`,
}

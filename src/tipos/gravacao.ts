/**
 * Onde a cifra de uma música cai numa gravação. É calculado uma vez por `dev/ligar.html` e guardado no repositório;
 * o áudio fica só no servidor.
 */
export type Ligacao = {
  /** Nome no servidor e o do arquivo de onde veio. */
  arquivo: string
  origem: string
  sha256: string
  segundos: number
  /** Semitons que a gravação soa acima da cifra, e a sobra que não chega a um semitom. */
  tom: number
  desafino: number
  /** Parte da gravação em que a cifra vale, de 0 a 1. */
  cobre: number
  /** Segundo de cada batida ouvida. */
  batidas: number[]
  /** Trecho da cifra e as meias batidas em que ele começa e acaba. */
  trechos: [trecho: number, de: number, ate: number][]
}

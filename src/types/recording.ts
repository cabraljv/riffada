/**
 * Onde a cifra de uma música cai numa gravação. É calculado uma vez por `dev/ligar.html` e guardado no repositório;
 * o áudio fica só no servidor.
 */
export type RecordingLink = {
  /** Nome no servidor e o do arquivo de onde veio. */
  file: string
  source: string
  sha256: string
  seconds: number
  /** Semitons que a gravação soa acima da cifra, e a sobra que não chega a um semitom. */
  shift: number
  detune: number
  /** Parte da gravação em que a cifra vale, de 0 a 1. */
  coverage: number
  /** Segundo de cada batida ouvida. */
  beats: number[]
  /** Trecho da cifra e as meias batidas em que ele começa e acaba. */
  sections: [section: number, from: number, to: number][]
}

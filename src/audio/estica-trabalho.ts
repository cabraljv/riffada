import { estica } from './estica'

export type PedidoEstica = { canais: Float32Array<ArrayBuffer>[]; fator: number; taxa: number }

/** Fora da tela: esticar uma música leva um ou dois segundos, e a pista não pode engasgar. */
onmessage = (e: MessageEvent<PedidoEstica>) => {
  const canais = estica(e.data.canais, e.data.fator, e.data.taxa)
  postMessage(canais, { transfer: canais.map((c) => c.buffer) })
}

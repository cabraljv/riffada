import { stretch } from './stretch'

export type StretchRequest = { channels: Float32Array<ArrayBuffer>[]; factor: number; rate: number }

/** Fora da tela: esticar uma música leva um ou dois segundos, e a pista não pode engasgar. */
onmessage = (e: MessageEvent<StretchRequest>) => {
  const channels = stretch(e.data.channels, e.data.factor, e.data.rate)
  postMessage(channels, { transfer: channels.map((c) => c.buffer) })
}

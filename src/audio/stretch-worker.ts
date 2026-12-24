import { stretch } from './stretch'

export type StretchRequest = { channels: Float32Array<ArrayBuffer>[]; factor: number; rate: number }

/** Off the screen thread: stretching a song takes a second or two, and the highway cannot stutter. */
onmessage = (e: MessageEvent<StretchRequest>) => {
  const channels = stretch(e.data.channels, e.data.factor, e.data.rate)
  postMessage(channels, { transfer: channels.map((c) => c.buffer) })
}

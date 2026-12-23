import type { Tone } from '../types/sound'

function curve(drive: number) {
  const c = new Float32Array(2048)
  for (let i = 0; i < c.length; i++) {
    const x = (i / (c.length - 1)) * 2 - 1
    c[i] = Math.tanh(x * drive + 0.12) - Math.tanh(0.12)
  }
  return c
}

/** Ganho de entrada, distorção, volume de saída e o quanto a caixa corta de agudo. */
const SETTINGS: Record<Tone, { pre: number; drive: number; post: number; dark: number }> = {
  clean: { pre: 0.5, drive: 1, post: 0.75, dark: 6200 },
  crunch: { pre: 0.8, drive: 4, post: 0.34, dark: 4800 },
  metal: { pre: 1.3, drive: 14, post: 0.27, dark: 4300 },
}

/** Amplificador e caixa. Devolve a entrada; a saída vai para `saida`. `aoVivo` troca um pouco de polimento por menos atraso. */
export function amp(ctx: BaseAudioContext, tone: Tone, output: AudioNode, live = false): GainNode {
  const { pre, drive, post, dark } = SETTINGS[tone]
  const input = new GainNode(ctx, { gain: pre })
  input
    .connect(new BiquadFilterNode(ctx, { type: 'highpass', frequency: drive > 6 ? 130 : 70 }))
    .connect(new WaveShaperNode(ctx, { curve: curve(drive), oversample: live ? '2x' : '4x' }))
    .connect(new BiquadFilterNode(ctx, { type: 'peaking', frequency: 520, Q: 0.8, gain: drive > 6 ? -5 : -1 }))
    .connect(new BiquadFilterNode(ctx, { type: 'peaking', frequency: 2300, Q: 0.9, gain: 4 }))
    .connect(new BiquadFilterNode(ctx, { type: 'lowpass', frequency: dark, Q: 0.8 }))
    .connect(new BiquadFilterNode(ctx, { type: 'lowpass', frequency: dark * 1.15, Q: 0.5 }))
    .connect(new GainNode(ctx, { gain: post }))
    .connect(output)
  return input
}

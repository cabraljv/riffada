import type { Tone } from '../music/chart'

function curve(drive: number) {
  const c = new Float32Array(2048)
  for (let i = 0; i < c.length; i++) {
    const x = (i / (c.length - 1)) * 2 - 1
    c[i] = Math.tanh(x * drive + 0.12) - Math.tanh(0.12)
  }
  return c
}

/** Ganho de entrada, distorção, volume de saída e o quanto a caixa corta de agudo. */
const AJUSTE: Record<Tone, { pre: number; drive: number; post: number; escuro: number }> = {
  limpo: { pre: 0.5, drive: 1, post: 0.75, escuro: 6200 },
  crunch: { pre: 0.8, drive: 4, post: 0.34, escuro: 4800 },
  metal: { pre: 1.3, drive: 14, post: 0.27, escuro: 4300 },
}

/** Amplificador e caixa. Devolve a entrada; a saída vai para `saida`. `aoVivo` troca um pouco de polimento por menos atraso. */
export function ampli(ctx: BaseAudioContext, tone: Tone, saida: AudioNode, aoVivo = false): GainNode {
  const { pre, drive, post, escuro } = AJUSTE[tone]
  const entrada = new GainNode(ctx, { gain: pre })
  entrada
    .connect(new BiquadFilterNode(ctx, { type: 'highpass', frequency: drive > 6 ? 130 : 70 }))
    .connect(new WaveShaperNode(ctx, { curve: curve(drive), oversample: aoVivo ? '2x' : '4x' }))
    .connect(new BiquadFilterNode(ctx, { type: 'peaking', frequency: 520, Q: 0.8, gain: drive > 6 ? -5 : -1 }))
    .connect(new BiquadFilterNode(ctx, { type: 'peaking', frequency: 2300, Q: 0.9, gain: 4 }))
    .connect(new BiquadFilterNode(ctx, { type: 'lowpass', frequency: escuro, Q: 0.8 }))
    .connect(new BiquadFilterNode(ctx, { type: 'lowpass', frequency: escuro * 1.15, Q: 0.5 }))
    .connect(new GainNode(ctx, { gain: post }))
    .connect(saida)
  return entrada
}

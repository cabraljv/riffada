import { SONGS } from '../../src/data/songs'
import { reconhece } from './aceita'
import { analisa } from './alinhar'
import { deChart } from './cifra'

onmessage = (e: MessageEvent<{ id: string; mono: Float32Array }>) => {
  const { id, mono } = e.data
  try {
    const s = SONGS.find((x) => x.id === id)!
    const rivais = s.tipo === 'riff' ? SONGS.filter((x) => x.tipo === 'riff' && x.id !== id).map((x) => deChart(x.chart)) : []
    const { ok, pontos, ligacao } = reconhece(analisa(mono), deChart(s.chart), rivais)
    postMessage({ ok, pontos, ligacao })
  } catch (x) {
    postMessage({ erro: String(x) })
  }
}

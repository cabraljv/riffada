import { SONGS } from '../../src/data/songs'
import { recognize } from './accept'
import { analyze } from './align'
import { fromChart } from './sheet'

onmessage = (e: MessageEvent<{ id: string; mono: Float32Array }>) => {
  const { id, mono } = e.data
  try {
    const s = SONGS.find((x) => x.id === id)!
    const rivals = s.type === 'riff' ? SONGS.filter((x) => x.type === 'riff' && x.id !== id).map((x) => fromChart(x.chart)) : []
    const { ok, points, link } = recognize(analyze(mono), fromChart(s.chart), rivals)
    postMessage({ ok, points, link })
  } catch (x) {
    postMessage({ error: String(x) })
  }
}

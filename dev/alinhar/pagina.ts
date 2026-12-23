import { SONGS } from '../../src/data/songs'
import { alinha, analisa, type Casado, type Mapa } from './alinhar'
import { deChart, deTexto } from './cifra'
import { TAXA } from './sinal'

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const [form, audio, musica, bpm, tempos, cifra] = [$<HTMLFormElement>('f'), $<HTMLInputElement>('audio'), $<HTMLSelectElement>('musica'), $<HTMLInputElement>('bpm'), $<HTMLInputElement>('tempos'), $<HTMLTextAreaElement>('cifra')]
for (const s of SONGS) if (s.tipo === 'acordes') musica.add(new Option(`${s.titulo} (${s.artista})`, s.id))
const estado = (t: string) => ($('estado').textContent = t)

let ctx: AudioContext | null = null
let som: AudioBuffer | null = null
let cliques: AudioBuffer | null = null
let mapa: Mapa | null = null
let tocando: { fontes: AudioBufferSourceNode[]; em: number; de: number; ganhos: GainNode[] } | null = null
let parado = 0

const agora = () => (tocando ? Math.max(0, ctx!.currentTime - ctx!.outputLatency - tocando.em) + tocando.de : parado)

function para() {
  if (!tocando) return
  parado = Math.min(agora(), som!.duration)
  tocando.fontes.forEach((f) => { f.onended = null; f.stop() })
  tocando = null
  $('toca').textContent = 'Tocar'
}
function toca(de = parado) {
  para()
  void ctx!.resume()
  const em = ctx!.currentTime + 0.05
  const ganhos = ['vmus', 'vcli'].map((id) => new GainNode(ctx!, { gain: +$<HTMLInputElement>(id).value }))
  const fontes = [som!, cliques!].map((buffer, i) => {
    const f = new AudioBufferSourceNode(ctx!, { buffer })
    f.connect(ganhos[i]).connect(ctx!.destination)
    f.start(em, de)
    return f
  })
  fontes[0].onended = () => { para(); parado = 0 }
  tocando = { fontes, em, de, ganhos }
  $('toca').textContent = 'Parar'
}

/** Batida: clique grave. Troca de acorde: agudo. Tudo numa faixa só, para nunca desviar da música. */
function faixaDeCliques(m: Mapa, taxa: number, n: number): Float32Array<ArrayBuffer> {
  const x = new Float32Array(n)
  const bate = (t: number, hz: number, g: number) => { const a = Math.round(t * taxa); for (let i = 0; i < 0.05 * taxa && a + i < n; i++) x[a + i] += Math.sin((2 * Math.PI * hz * i) / taxa) * g * Math.exp(-i / (0.009 * taxa)) }
  const trocas = m.casados.map((c) => c.de)
  for (const t of m.batidas) if (!trocas.some((d) => Math.abs(d - t) < 0.02)) bate(t, 900, 0.5)
  for (const t of trocas) bate(t, 1900, 0.9)
  return x
}

const cor = (c: Casado) => (c.confianca >= 0.75 ? '#5fae6b' : c.confianca >= 0.4 ? '#d9a53a' : '#c8412f')
function pinta(id: string, de: number, ate: number, texto: boolean) {
  const el = $<HTMLCanvasElement>(id)
  const dpr = devicePixelRatio
  const [w, h] = [el.clientWidth, Number(el.getAttribute('data-h') ?? el.height)]
  el.setAttribute('data-h', String(h))
  if (el.width !== Math.round(w * dpr)) { el.width = Math.round(w * dpr); el.height = h * dpr; el.style.height = `${h}px` }
  const g = el.getContext('2d')!
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
  g.clearRect(0, 0, w, h)
  const px = (t: number) => ((t - de) / (ate - de)) * w
  for (const c of mapa!.casados) {
    if (c.ate < de || c.de > ate) continue
    g.fillStyle = cor(c)
    g.fillRect(px(c.de) + 0.5, texto ? 34 : 6, Math.max(1, px(c.ate) - px(c.de) - 1), h - (texto ? 44 : 12))
    if (texto) { g.fillStyle = '#10131f'; g.font = '700 26px sans-serif'; g.fillText(c.acorde, Math.max(6, px(c.de) + 8), h / 2 + 22) }
  }
  if (texto) for (const b of mapa!.batidas) if (b >= de && b <= ate) { g.fillStyle = '#efe7d2'; g.fillRect(px(b) - 1, 10, 2, 16) }
  g.fillStyle = '#f2c14e'
  g.fillRect(px(agora()) - 1.5, 0, 3, h)
}
function quadro() {
  requestAnimationFrame(quadro)
  if (!mapa || !som) return
  const t = agora()
  const i = mapa.casados.findIndex((c) => c.de <= t && t < c.ate)
  $('agora').textContent = i < 0 ? '–' : mapa.casados[i].acorde
  const prox = mapa.casados.find((c) => c.de > t)
  $('depois').textContent = prox ? `depois ${prox.acorde}` : ''
  pinta('perto', t - 2, t + 10, true)
  pinta('toda', 0, som.duration, false)
}
requestAnimationFrame(quadro)

form.onsubmit = async (e) => {
  e.preventDefault()
  const botao = $<HTMLButtonElement>('vai')
  botao.disabled = true
  try {
    para()
    parado = 0
    const s = SONGS.find((x) => x.id === musica.value)
    const c = s ? deChart(s.chart) : deTexto(cifra.value, +tempos.value || 4)
    if (bpm.value) c.bpm = +bpm.value
    if (!c.trechos.length) throw new Error('Não achei acordes na cifra. Cole uma cifra ou escolha uma música do app.')
    estado('Lendo o áudio...')
    ctx ??= new AudioContext()
    som = await ctx.decodeAudioData(await audio.files![0].arrayBuffer())
    const off = new OfflineAudioContext(1, Math.ceil(som.duration * TAXA), TAXA)
    const f = new AudioBufferSourceNode(off, { buffer: som })
    f.connect(off.destination)
    f.start()
    const mono = (await off.startRendering()).getChannelData(0)
    estado('Procurando batidas e acordes...')
    await new Promise((r) => setTimeout(r, 30))
    const t0 = performance.now()
    mapa = alinha(analisa(mono), c)
    const ms = performance.now() - t0
    cliques = ctx.createBuffer(1, som.length, som.sampleRate)
    cliques.copyToChannel(faixaDeCliques(mapa, som.sampleRate, som.length), 0)
    const coberto = mapa.casados.reduce((a, x) => a + x.ate - x.de, 0)
    const duvida = mapa.casados.filter((x) => x.confianca < 0.75).length
    const tom = mapa.tom ? `${Math.abs(mapa.tom)} semitom(ns) ${mapa.tom > 0 ? 'acima' : 'abaixo'} da cifra` : 'mesmo tom da cifra'
    $('resumo').textContent = `Perto de ${mapa.bpm} bpm, ${tom}. A cifra cobre ${Math.round((100 * coberto) / som.duration)}% da gravação, com ${mapa.casados.length} acordes, ${duvida} deles duvidosos. Calculado em ${(ms / 1000).toFixed(1)} s.`
    $('saida').hidden = false
    estado(coberto < 0.6 * som.duration ? 'A cifra explica menos de 60% da gravação. Pode ser cifra de outra versão ou incompleta: confira de ouvido, mesmo onde está verde.' : '')
  } catch (x) {
    estado(x instanceof Error ? x.message : String(x))
  } finally {
    botao.disabled = false
  }
}
$('toca').onclick = () => (tocando ? para() : toca())
$('toda').onclick = (e) => { const t = (e.offsetX / $('toda').clientWidth) * som!.duration; if (tocando) toca(t); else parado = t }
;['vmus', 'vcli'].forEach((id, i) => ($(id).oninput = () => { if (tocando) tocando.ganhos[i].gain.value = +$<HTMLInputElement>(id).value }))

const baixa = (b: Blob, nome: string) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000) }
const base = () => audio.files![0].name.replace(/\.\w+$/, '')
$('json').onclick = () => baixa(new Blob([JSON.stringify(mapa, null, 1)], { type: 'application/json' }), `${base()}.mapa.json`)
$('wav').onclick = () => {
  const n = som!.length
  const [a, b, k] = [som!.getChannelData(0), som!.getChannelData(som!.numberOfChannels - 1), cliques!.getChannelData(0)]
  const v = new DataView(new ArrayBuffer(44 + n * 2))
  const txt = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)))
  txt(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); txt(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true)
  v.setUint32(24, som!.sampleRate, true); v.setUint32(28, som!.sampleRate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); txt(36, 'data'); v.setUint32(40, n * 2, true)
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, ((a[i] + b[i]) / 2) * 0.6 + k[i] * 0.4)) * 32767, true)
  baixa(new Blob([v]), `${base()} com clique.wav`)
}

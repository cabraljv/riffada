import { SONGS } from '../../src/data/songs'
import { align, analyze, type Matched, type Match } from './align'
import { fromChart, fromText } from './sheet'
import { RATE } from './signal'

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const [form, audio, song, bpm, beats, sheet] = [$<HTMLFormElement>('form'), $<HTMLInputElement>('audio'), $<HTMLSelectElement>('song'), $<HTMLInputElement>('bpm'), $<HTMLInputElement>('beats'), $<HTMLTextAreaElement>('sheet')]
for (const s of SONGS) if (s.type === 'chords') song.add(new Option(`${s.title} (${s.artist})`, s.id))
const say = (t: string) => ($('status').textContent = t)

let ctx: AudioContext | null = null
let sound: AudioBuffer | null = null
let clicks: AudioBuffer | null = null
let map: Match | null = null
let playing: { sources: AudioBufferSourceNode[]; at: number; from: number; gains: GainNode[] } | null = null
let pausedAt = 0

const now = () => (playing ? Math.max(0, ctx!.currentTime - ctx!.outputLatency - playing.at) + playing.from : pausedAt)

function stop() {
  if (!playing) return
  pausedAt = Math.min(now(), sound!.duration)
  playing.sources.forEach((f) => { f.onended = null; f.stop() })
  playing = null
  $('play').textContent = 'Play'
}
function play(from = pausedAt) {
  stop()
  void ctx!.resume()
  const at = ctx!.currentTime + 0.05
  const gains = ['song-volume', 'click-volume'].map((id) => new GainNode(ctx!, { gain: +$<HTMLInputElement>(id).value }))
  const sources = [sound!, clicks!].map((buffer, i) => {
    const f = new AudioBufferSourceNode(ctx!, { buffer })
    f.connect(gains[i]).connect(ctx!.destination)
    f.start(at, from)
    return f
  })
  sources[0].onended = () => { stop(); pausedAt = 0 }
  playing = { sources, at, from, gains }
  $('play').textContent = 'Stop'
}

/** Beat: low click. Chord change: high click. All in a single track, so it never drifts from the song. */
function clickTrack(m: Match, rate: number, n: number): Float32Array<ArrayBuffer> {
  const x = new Float32Array(n)
  const hits = (t: number, hz: number, g: number) => { const a = Math.round(t * rate); for (let i = 0; i < 0.05 * rate && a + i < n; i++) x[a + i] += Math.sin((2 * Math.PI * hz * i) / rate) * g * Math.exp(-i / (0.009 * rate)) }
  const changes = m.matched.map((c) => c.from)
  for (const t of m.beats) if (!changes.some((d) => Math.abs(d - t) < 0.02)) hits(t, 900, 0.5)
  for (const t of changes) hits(t, 1900, 0.9)
  return x
}

const color = (c: Matched) => (c.confidence >= 0.75 ? '#5fae6b' : c.confidence >= 0.4 ? '#d9a53a' : '#c8412f')
function paint(id: string, from: number, to: number, text: boolean) {
  const el = $<HTMLCanvasElement>(id)
  const dpr = devicePixelRatio
  const [w, h] = [el.clientWidth, Number(el.getAttribute('data-h') ?? el.height)]
  el.setAttribute('data-h', String(h))
  if (el.width !== Math.round(w * dpr)) { el.width = Math.round(w * dpr); el.height = h * dpr; el.style.height = `${h}px` }
  const g = el.getContext('2d')!
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
  g.clearRect(0, 0, w, h)
  const px = (t: number) => ((t - from) / (to - from)) * w
  for (const c of map!.matched) {
    if (c.to < from || c.from > to) continue
    g.fillStyle = color(c)
    g.fillRect(px(c.from) + 0.5, text ? 34 : 6, Math.max(1, px(c.to) - px(c.from) - 1), h - (text ? 44 : 12))
    if (text) { g.fillStyle = '#10131f'; g.font = '700 26px sans-serif'; g.fillText(c.chord, Math.max(6, px(c.from) + 8), h / 2 + 22) }
  }
  if (text) for (const b of map!.beats) if (b >= from && b <= to) { g.fillStyle = '#efe7d2'; g.fillRect(px(b) - 1, 10, 2, 16) }
  g.fillStyle = '#f2c14e'
  g.fillRect(px(now()) - 1.5, 0, 3, h)
}
function frame() {
  requestAnimationFrame(frame)
  if (!map || !sound) return
  const t = now()
  const i = map.matched.findIndex((c) => c.from <= t && t < c.to)
  $('now').textContent = i < 0 ? '-' : map.matched[i].chord
  const next = map.matched.find((c) => c.from > t)
  $('next').textContent = next ? `then ${next.chord}` : ''
  paint('near', t - 2, t + 10, true)
  paint('whole', 0, sound.duration, false)
}
requestAnimationFrame(frame)

form.onsubmit = async (e) => {
  e.preventDefault()
  const button = $<HTMLButtonElement>('align')
  button.disabled = true
  try {
    stop()
    pausedAt = 0
    const s = SONGS.find((x) => x.id === song.value)
    const c = s ? fromChart(s.chart) : fromText(sheet.value, +beats.value || 4)
    if (bpm.value) c.bpm = +bpm.value
    if (!c.sections.length) throw new Error('No chords found in the sheet. Paste one or pick a song from the app.')
    say('Reading the audio...')
    ctx ??= new AudioContext()
    sound = await ctx.decodeAudioData(await audio.files![0].arrayBuffer())
    const off = new OfflineAudioContext(1, Math.ceil(sound.duration * RATE), RATE)
    const f = new AudioBufferSourceNode(off, { buffer: sound })
    f.connect(off.destination)
    f.start()
    const mono = (await off.startRendering()).getChannelData(0)
    say('Looking for beats and chords...')
    await new Promise((r) => setTimeout(r, 30))
    const t0 = performance.now()
    map = align(analyze(mono), c)
    const ms = performance.now() - t0
    clicks = ctx.createBuffer(1, sound.length, sound.sampleRate)
    clicks.copyToChannel(clickTrack(map, sound.sampleRate, sound.length), 0)
    const covered = map.matched.reduce((a, x) => a + x.to - x.from, 0)
    const doubt = map.matched.filter((x) => x.confidence < 0.75).length
    const shift = map.shift ? `${Math.abs(map.shift)} semitone(s) ${map.shift > 0 ? 'above' : 'below'} the sheet` : 'same key as the sheet'
    $('summary').textContent = `Around ${map.bpm} bpm, ${shift}. The sheet covers ${Math.round((100 * covered) / sound.duration)}% of the recording, with ${map.matched.length} chords, ${doubt} of them doubtful. Took ${(ms / 1000).toFixed(1)} s.`
    $('output').hidden = false
    say(covered < 0.6 * sound.duration ? 'The sheet explains less than 60% of the recording. It may be incomplete or belong to another version: check by ear, even where it is green.' : '')
  } catch (x) {
    say(x instanceof Error ? x.message : String(x))
  } finally {
    button.disabled = false
  }
}
$('play').onclick = () => (playing ? stop() : play())
$('whole').onclick = (e) => { const t = (e.offsetX / $('whole').clientWidth) * sound!.duration; if (playing) play(t); else pausedAt = t }
;['song-volume', 'click-volume'].forEach((id, i) => ($(id).oninput = () => { if (playing) playing.gains[i].gain.value = +$<HTMLInputElement>(id).value }))

const download = (b: Blob, name: string) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000) }
const fileName = () => audio.files![0].name.replace(/\.\w+$/, '')
$('json').onclick = () => download(new Blob([JSON.stringify(map, null, 1)], { type: 'application/json' }), `${fileName()}.map.json`)
$('wav').onclick = () => {
  const n = sound!.length
  const [a, b, k] = [sound!.getChannelData(0), sound!.getChannelData(sound!.numberOfChannels - 1), clicks!.getChannelData(0)]
  const v = new DataView(new ArrayBuffer(44 + n * 2))
  const txt = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)))
  txt(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); txt(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true)
  v.setUint32(24, sound!.sampleRate, true); v.setUint32(28, sound!.sampleRate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); txt(36, 'data'); v.setUint32(40, n * 2, true)
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, ((a[i] + b[i]) / 2) * 0.6 + k[i] * 0.4)) * 32767, true)
  download(new Blob([v]), `${fileName()} with click.wav`)
}

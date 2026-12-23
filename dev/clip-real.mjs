// Clips the recordings in tests/real from Guitar-TECHS (see tests/real/README.md).
//   node dev/clip-real.mjs <folder with P1_singlenotes, P1_chords, ... and the .wav and .mid files inside>
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const RATE = 48000
const OPEN = [40, 45, 50, 55, 59, 64]
const folder = process.argv[2]
const target = new URL('../tests/real/', import.meta.url)

/** Sound straight from the pickup, 24 bits, first channel only. */
function wav(file) {
  const b = readFileSync(file)
  let channels = 1
  for (let p = 12; ; ) {
    const id = b.toString('latin1', p, p + 4)
    const n = b.readUInt32LE(p + 4)
    p += 8
    if (id === 'fmt ') {
      channels = b.readUInt16LE(p + 2)
      if (b.readUInt32LE(p + 4) !== RATE || b.readUInt16LE(p + 14) !== 24) throw new Error(`${file}: expected 48 kHz and 24 bits`)
    }
    if (id === 'data') return Float32Array.from({ length: Math.floor(Math.min(n, b.length - p) / 3 / channels) }, (_, i) => b.readIntLE(p + i * 3 * channels, 3) / 2 ** 23)
    p += n + (n & 1)
  }
}

/** The notes from the MIDI pickup. The channel gives the string: 0 is the 1st. */
function midi(file) {
  const b = readFileSync(file)
  let p = 8
  const be = (n) => { let v = 0; while (n--) v = v * 256 + b[p++]; return v }
  be(2)
  const tracks = be(2)
  const div = be(2)
  const events = []
  const tempos = []
  const vlq = () => { let v = 0; let c; do { c = b[p++]; v = v * 128 + (c & 127) } while (c & 128); return v }
  for (let t = 0; t < tracks; t++) {
    p += 4
    const end = be(4) + p
    let tick = 0
    let st = 0
    while (p < end) {
      tick += vlq()
      if (b[p] & 128) st = b[p++]
      if (st === 255) {
        const kind = b[p++]
        const n = vlq()
        if (kind === 81) tempos.push([tick, b.readUIntBE(p, 3)])
        p += n
      } else if (st === 240 || st === 247) p += vlq()
      else {
        const m = b[p++]
        const v = st >> 5 === 6 ? 0 : b[p++]
        if (st >> 4 === 8 || st >> 4 === 9) events.push({ tick, on: st >> 4 === 9 && v > 0, m, v, channel: st & 15 })
      }
    }
    p = end
  }
  tempos.sort((a, c) => a[0] - c[0])
  const seconds = (tick) => {
    let [s, from, us] = [0, 0, 500000]
    for (const [t, x] of tempos) {
      if (t >= tick) break
      s += ((t - from) * us) / div / 1e6
      from = t
      us = x
    }
    return s + ((tick - from) * us) / div / 1e6
  }
  events.sort((a, c) => a.tick - c.tick || a.on - c.on)
  const open = new Map()
  const notes = []
  for (const e of events) {
    const k = `${e.channel}:${e.m}`
    const o = open.get(k)
    if (e.on) open.set(k, e)
    else if (o) {
      open.delete(k)
      notes.push({ at: seconds(o.tick), end: seconds(e.tick), m: o.m, v: o.v, string: 5 - o.channel })
    }
  }
  return notes.sort((a, c) => a.at - c.at)
}

/** Joins in one stroke what sounded almost at the same time. The pickup sometimes makes up short and weak notes: they go. */
function strokes(notes, near) {
  const out = []
  for (const n of notes.filter((x) => x.v >= 30 && x.end - x.at > 0.06)) {
    const u = out.at(-1)
    const note = { string: n.string, fret: n.m - OPEN[n.string] }
    if (u && n.at - u.at < near) {
      if (!u.notes.some((x) => x.string === note.string)) u.notes.push(note)
    } else out.push({ at: n.at, notes: [note] })
  }
  return out
}

function write(name, pieces) {
  const total = pieces.reduce((s, p) => s + p.sound.length, RATE / 2)
  const pcm = Buffer.alloc(total * 2)
  const events = []
  // Half a second of silence: the app always listens for a bit before the first note.
  let i = RATE / 2
  for (const { sound, events: es } of pieces) {
    events.push(...es.map((e) => ({ at: +(e.at + i / RATE).toFixed(3), notes: e.notes })))
    sound.forEach((v, k) => {
      const edge = Math.min(1, k / 480, (sound.length - 1 - k) / 480)
      pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v * edge)) * 32767), (i + k) * 2)
    })
    i += sound.length
  }
  const h = Buffer.alloc(44)
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22)
  h.writeUInt32LE(RATE, 24); h.writeUInt32LE(RATE * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40)
  writeFileSync(new URL(`${name}.wav`, target), Buffer.concat([h, pcm]))
  writeFileSync(new URL(`${name}.json`, target), `[\n${events.map((e) => `  ${JSON.stringify(e)}`).join(',\n')}\n]\n`)
  console.log(name, `${(total / RATE).toFixed(1)} s`, events.length, 'strokes')
}

const load = (p, s, near = 0.06) => ({ sound: wav(join(folder, p, `directinput_${s}.wav`)), list: strokes(midi(join(folder, p, `midi_${s}.mid`)), near) })
/** Strokes far apart, each with a little of before and after. */
const single = ({ sound, list }, which, length) => list.filter(which).map((e) => {
  const from = Math.max(0, e.at - 0.2)
  return { sound: sound.subarray(Math.round(from * RATE), Math.round((from + length) * RATE)), events: [{ ...e, at: e.at - from }] }
})
const section = ({ sound, list }, from, to) => [{ sound: sound.subarray(from * RATE, to * RATE), events: list.filter((e) => e.at > from + 0.05 && e.at < to - 0.5).map((e) => ({ ...e, at: e.at - from })) }]
const triad = (e) => e.notes.length === 3 && e.at > 1

// This file goes up fret by fret, string by string, but its MIDI does not say which string: it changes when the note drops.
const one = load('P1_singlenotes', 'allsinglenotes')
let string = 0
let previous = 0
for (const e of one.list) {
  const m = OPEN[e.notes[0].string] + e.notes[0].fret
  if (m < previous) string++
  previous = m
  e.notes = [{ string, fret: m - OPEN[string] }]
}
write('notes', single(one, (e) => [0, 5, 12, 19].includes(e.notes[0].fret), 0.7))
write('chords', [
  ...single(load('P1_chords', 'Set1_maj', 0.25), triad, 0.9).slice(0, 8),
  ...single(load('P2_chords', 'Set1_maj', 0.25), triad, 0.9).slice(0, 8),
])
write('scale', section(load('P1_scales', 'C'), 0, 7.5))
write('fingerpicking', section(load('P3_music', '04'), 0, 10))

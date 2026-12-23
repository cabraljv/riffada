// Recorta as gravações de tests/reais a partir do Guitar-TECHS (ver tests/reais/LEIA.md).
//   node dev/recortar-reais.mjs <pasta com P1_singlenotes, P1_chords, ... e os .wav e .mid dentro>
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const RATE = 48000
const SOLTAS = [40, 45, 50, 55, 59, 64]
const pasta = process.argv[2]
const destino = new URL('../tests/reais/', import.meta.url)

/** Som direto do captador, 24 bits, só o primeiro canal. */
function wav(arquivo) {
  const b = readFileSync(arquivo)
  let canais = 1
  for (let p = 12; ; ) {
    const id = b.toString('latin1', p, p + 4)
    const n = b.readUInt32LE(p + 4)
    p += 8
    if (id === 'fmt ') {
      canais = b.readUInt16LE(p + 2)
      if (b.readUInt32LE(p + 4) !== RATE || b.readUInt16LE(p + 14) !== 24) throw new Error(`${arquivo}: esperava 48 kHz e 24 bits`)
    }
    if (id === 'data') return Float32Array.from({ length: Math.floor(Math.min(n, b.length - p) / 3 / canais) }, (_, i) => b.readIntLE(p + i * 3 * canais, 3) / 2 ** 23)
    p += n + (n & 1)
  }
}

/** As notas do captador MIDI. O canal diz a corda: 0 é a 1ª. */
function midi(arquivo) {
  const b = readFileSync(arquivo)
  let p = 8
  const le = (n) => { let v = 0; while (n--) v = v * 256 + b[p++]; return v }
  le(2)
  const trilhas = le(2)
  const div = le(2)
  const eventos = []
  const tempos = []
  const vlq = () => { let v = 0; let c; do { c = b[p++]; v = v * 128 + (c & 127) } while (c & 128); return v }
  for (let t = 0; t < trilhas; t++) {
    p += 4
    const fim = le(4) + p
    let tick = 0
    let st = 0
    while (p < fim) {
      tick += vlq()
      if (b[p] & 128) st = b[p++]
      if (st === 255) {
        const tipo = b[p++]
        const n = vlq()
        if (tipo === 81) tempos.push([tick, b.readUIntBE(p, 3)])
        p += n
      } else if (st === 240 || st === 247) p += vlq()
      else {
        const m = b[p++]
        const v = st >> 5 === 6 ? 0 : b[p++]
        if (st >> 4 === 8 || st >> 4 === 9) eventos.push({ tick, liga: st >> 4 === 9 && v > 0, m, v, canal: st & 15 })
      }
    }
    p = fim
  }
  tempos.sort((a, c) => a[0] - c[0])
  const segundos = (tick) => {
    let [s, de, us] = [0, 0, 500000]
    for (const [t, x] of tempos) {
      if (t >= tick) break
      s += ((t - de) * us) / div / 1e6
      de = t
      us = x
    }
    return s + ((tick - de) * us) / div / 1e6
  }
  eventos.sort((a, c) => a.tick - c.tick || a.liga - c.liga)
  const abertas = new Map()
  const notas = []
  for (const e of eventos) {
    const k = `${e.canal}:${e.m}`
    const o = abertas.get(k)
    if (e.liga) abertas.set(k, e)
    else if (o) {
      abertas.delete(k)
      notas.push({ at: segundos(o.tick), fim: segundos(e.tick), m: o.m, v: o.v, corda: 5 - o.canal })
    }
  }
  return notas.sort((a, c) => a.at - c.at)
}

/** Junta em uma batida o que soou quase ao mesmo tempo. O captador às vezes inventa notas curtas e fracas: saem. */
function batidas(notas, perto) {
  const out = []
  for (const n of notas.filter((x) => x.v >= 30 && x.fim - x.at > 0.06)) {
    const u = out.at(-1)
    const nota = { string: n.corda, fret: n.m - SOLTAS[n.corda] }
    if (u && n.at - u.at < perto) {
      if (!u.notes.some((x) => x.string === nota.string)) u.notes.push(nota)
    } else out.push({ at: n.at, notes: [nota] })
  }
  return out
}

function grava(nome, pedacos) {
  const total = pedacos.reduce((s, p) => s + p.som.length, RATE / 2)
  const pcm = Buffer.alloc(total * 2)
  const eventos = []
  // Meio segundo de silêncio: o app sempre ouve um pouco antes da primeira nota.
  let i = RATE / 2
  for (const { som, eventos: es } of pedacos) {
    eventos.push(...es.map((e) => ({ at: +(e.at + i / RATE).toFixed(3), notes: e.notes })))
    som.forEach((v, k) => {
      const borda = Math.min(1, k / 480, (som.length - 1 - k) / 480)
      pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v * borda)) * 32767), (i + k) * 2)
    })
    i += som.length
  }
  const h = Buffer.alloc(44)
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22)
  h.writeUInt32LE(RATE, 24); h.writeUInt32LE(RATE * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40)
  writeFileSync(new URL(`${nome}.wav`, destino), Buffer.concat([h, pcm]))
  writeFileSync(new URL(`${nome}.json`, destino), `[\n${eventos.map((e) => `  ${JSON.stringify(e)}`).join(',\n')}\n]\n`)
  console.log(nome, `${(total / RATE).toFixed(1)} s`, eventos.length, 'batidas')
}

const abre = (p, s, perto = 0.06) => ({ som: wav(join(pasta, p, `directinput_${s}.wav`)), lista: batidas(midi(join(pasta, p, `midi_${s}.mid`)), perto) })
/** Batidas espaçadas, cada uma com um pouco de antes e de depois. */
const soltas = ({ som, lista }, quais, dura) => lista.filter(quais).map((e) => {
  const de = Math.max(0, e.at - 0.2)
  return { som: som.subarray(Math.round(de * RATE), Math.round((de + dura) * RATE)), eventos: [{ ...e, at: e.at - de }] }
})
const trecho = ({ som, lista }, de, ate) => [{ som: som.subarray(de * RATE, ate * RATE), eventos: lista.filter((e) => e.at > de + 0.05 && e.at < ate - 0.5).map((e) => ({ ...e, at: e.at - de })) }]
const triade = (e) => e.notes.length === 3 && e.at > 1

// Este arquivo sobe casa por casa, corda por corda, mas o MIDI dele não diz a corda: ela muda quando a nota desce.
const uma = abre('P1_singlenotes', 'allsinglenotes')
let corda = 0
let anterior = 0
for (const e of uma.lista) {
  const m = SOLTAS[e.notes[0].string] + e.notes[0].fret
  if (m < anterior) corda++
  anterior = m
  e.notes = [{ string: corda, fret: m - SOLTAS[corda] }]
}
grava('notas', soltas(uma, (e) => [0, 5, 12, 19].includes(e.notes[0].fret), 0.7))
grava('acordes', [
  ...soltas(abre('P1_chords', 'Set1_maj', 0.25), triade, 0.9).slice(0, 8),
  ...soltas(abre('P2_chords', 'Set1_maj', 0.25), triade, 0.9).slice(0, 8),
])
grava('escala', trecho(abre('P1_scales', 'C'), 0, 7.5))
grava('dedilhado', trecho(abre('P3_music', '04'), 0, 10))

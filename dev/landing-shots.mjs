// Takes the app screenshots shown on the landing page (landing/shots). Run it again when those screens change.
//
//   npm install --no-save puppeteer-core
//   node dev/landing-shots.mjs http://localhost:5173 "C:/Program Files/Google/Chrome/Application/chrome.exe"
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import puppeteer from 'puppeteer-core'

const [, , app, chrome, out = 'landing/shots'] = process.argv
const DAY = 86_400_000
const now = Date.now()
const day = (n) => {
  const d = new Date(now - n * DAY)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Someone who has practised for a couple of weeks: empty screens say little about the app. */
const save = {
  v: 1, comecou: true, fas: 860, avaliar: 'livre', meta: 15, cabo: true,
  retorno: { ligado: true, timbre: 'metal', volume: 0.8, pedais: { drive: 0.6, chorus: 0.4, eco: 0.35 } },
  chords: Object.fromEntries(['Em', 'E', 'Am', 'A', 'D', 'G', 'C'].map((c) => [c, { ultimo: now - DAY, forca: 4 }])),
  dias: Object.fromEntries([0, 1, 2, 3, 4, 6, 7, 9].map((n) => [day(n), n ? 900 + n * 40 : 600])),
  lessons: Object.fromEntries(['conheca', 'afinar', 'postura', 'mapa', 'aranha', 'ler-tab', 'metronomo'].map((id) => [id, { status: 'feita', palhetas: 3, em: now - 8 * DAY }])),
  treinos: { aranha: [60, 65, 70, 70, 75, 80, 85, 90].map((v, i) => ({ em: now - (9 - i) * DAY, v, juiz: 'mic' })) },
}

/** What the browser hears instead of a microphone: the low E string plucked every two seconds, a little flat. */
function flatString() {
  const rate = 48_000
  const seconds = 8
  const wav = Buffer.alloc(44 + rate * seconds * 2)
  wav.write('RIFF', 0)
  wav.writeUInt32LE(36 + rate * seconds * 2, 4)
  wav.write('WAVEfmt ', 8)
  wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20)
  wav.writeUInt16LE(1, 22)
  wav.writeUInt32LE(rate, 24)
  wav.writeUInt32LE(rate * 2, 28)
  wav.writeUInt16LE(2, 32)
  wav.writeUInt16LE(16, 34)
  wav.write('data', 36)
  wav.writeUInt32LE(rate * seconds * 2, 40)
  for (let i = 0; i < rate * seconds; i++) {
    const t = (i / rate) % 2
    let v = 0
    for (let h = 1; h <= 9; h++) v += Math.sin(2 * Math.PI * 81.5 * h * t) * Math.exp(-t * (0.5 + h * 0.25)) / h
    wav.writeInt16LE(Math.round(Math.min(1, t * 200) * v * 9000), 44 + i * 2)
  }
  const path = join(mkdtempSync(join(tmpdir(), 'riffada-')), 'string.wav')
  writeFileSync(path, wav)
  return path
}
const string = flatString()

// The song screen (songs.webp) is taken by hand: it only opens after someone has tuned and played every chord.
const SHOTS = [
  ['practice', '#/treino/aranha', 1800],
  ['tuner', '#/treino/afinador', 5200],
  ['theory', '#/teoria/laboratorio', 1800],
  ['tone', '#/treino/amplificador', 1800],
]

await Promise.all(SHOTS.map(async ([name, route, wait]) => {
  const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${string}`, '--mute-audio'] })
  try {
    const page = await browser.newPage()
    await page.setViewport({ width: 1440, height: 750, deviceScaleFactor: 1600 / 1440 })
    // The tuner's headstock carries the name of a real guitar model, which has no place in promotion.
    await page.evaluateOnNewDocument(() => {
      const write = CanvasRenderingContext2D.prototype.fillText
      CanvasRenderingContext2D.prototype.fillText = function (text, ...rest) {
        if (text !== 'TG-510') write.call(this, text, ...rest)
      }
    })
    // The pedals only show up for a device this browser really has, so the page is opened once just to ask for its id.
    await page.goto(`${app}/icon.svg`)
    await page.evaluate(async (state, tuner) => {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const id = stream.getAudioTracks()[0].getSettings().deviceId
      stream.getTracks().forEach((t) => t.stop())
      localStorage.setItem('guitar-pratice-tracker', JSON.stringify({ version: 3, state: { ...state, entrada: tuner ? { id: '', nome: '' } : { id, nome: 'USB guitar' }, ...(tuner && { retorno: { ...state.retorno, ligado: false } }) } }))
      localStorage.setItem('riffada-convidado', 'demo')
    }, save, name === 'tuner')
    await page.goto(`${app}/${route}`, { waitUntil: 'load' })
    await new Promise((r) => setTimeout(r, wait))
    await page.screenshot({ path: `${out}/${name}.webp`, type: 'webp', quality: 82 })
    console.log(name)
  } finally {
    await browser.close()
  }
}))

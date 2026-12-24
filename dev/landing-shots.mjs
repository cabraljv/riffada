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
  v: 2, started: true, fans: 860, judging: 'free', goal: 15, cable: true,
  monitor: { on: true, tone: 'metal', volume: 0.8, pedals: { drive: 0.6, chorus: 0.4, echo: 0.35 } },
  chords: Object.fromEntries(['Em', 'E', 'Am', 'A', 'D', 'G', 'C'].map((c) => [c, { level: 2, last: now - DAY }])),
  days: Object.fromEntries([0, 1, 2, 3, 4, 6, 7, 9].map((n) => [day(n), n ? 900 + n * 40 : 600])),
  lessons: Object.fromEntries(['meet-guitar', 'tune', 'posture', 'fretboard-map', 'spider', 'read-tab', 'metronome'].map((id) => [id, { status: 'done', picks: 3, at: now - 8 * DAY }])),
  drills: { spider: [60, 65, 70, 70, 75, 80, 85, 90].map((v, i) => ({ at: now - (9 - i) * DAY, v, judgedBy: 'mic' })) },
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
  ['practice', '#/practice/spider', 1800],
  ['tuner', '#/practice/tuner', 5200],
  ['theory', '#/theory/lab', 1800],
  ['tone', '#/practice/amplifier', 1800],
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
      localStorage.setItem('riffada-save', JSON.stringify({ version: 1, state: { ...state, input: tuner ? { id: '', name: '' } : { id, name: 'USB guitar' }, ...(tuner && { monitor: { ...state.monitor, on: false } }) } }))
      localStorage.setItem('riffada-guest', 'demo')
      localStorage.setItem('riffada-language', 'en')
    }, save, name === 'tuner')
    await page.goto(`${app}/${route}`, { waitUntil: 'load' })
    await new Promise((r) => setTimeout(r, wait))
    await page.screenshot({ path: `${out}/${name}.webp`, type: 'webp', quality: 82 })
    console.log(name)
  } finally {
    await browser.close()
  }
}))

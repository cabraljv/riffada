import '@fontsource-variable/grenze-gotisch'
import '@fontsource-variable/sofia-sans'
import { APP_ADDRESS, PAGE_ADDRESS } from '../src/addresses'
import { engine } from '../src/audio/engine'
import { GUITARS } from '../src/data/rewards'
import { LANGUAGE_KEY } from '../src/i18n/languages'
import { chordNotes } from '../src/music/chart'
import { voicingFor } from '../src/music/chords'
import { noteName } from '../src/music/theory'
import type { Marks } from '../src/three/fingers'
import type { IconName } from '../src/types/icon'
import { COPY, fill, type Key, type Language } from './copy'
import { FIRE, HighwayDemo } from './demo'
import { placeOf, type Heard } from './ear'
import type { Layer, Stage, View } from './stage'
import practiceShot from './shots/practice.webp'
import songsShot from './shots/songs.webp'
import theoryShot from './shots/theory.webp'
import toneShot from './shots/tone.webp'
import tunerShot from './shots/tuner.webp'
import { Wave } from './wave'

const $ = <T extends Element = HTMLElement>(q: string) => document.querySelector<T>(q)!
const $$ = <T extends Element = HTMLElement>(q: string) => [...document.querySelectorAll<T>(q)]
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const touch = matchMedia('(hover: none)').matches
const root = document.documentElement

// The app used to live at this address. Links to its screens, and the icon people installed, go on to the new one.

if (location.origin === PAGE_ADDRESS) {
  if (location.hash.startsWith('#/') || matchMedia('(display-mode: standalone)').matches) location.replace(`${APP_ADDRESS}/${location.hash}`)
} else for (const a of $$<HTMLAnchorElement>('[data-app]')) a.href = '../'

// Language

const stored = () => {
  try {
    return localStorage.getItem(LANGUAGE_KEY)
  } catch {
    return null
  }
}
const first = stored() ?? navigator.language
let language: Language = first.startsWith('pt') ? 'pt' : 'en'
const t = (k: Key, values: Record<string, string | number> = {}) => fill(COPY[language][k], values)
/** Pieces that write their own text run again when the language changes. */
const writers: (() => void)[] = []
const write = (f: () => void) => {
  writers.push(f)
  f()
}
function setLanguage(next: Language) {
  language = next
  root.lang = next === 'pt' ? 'pt-BR' : 'en'
  for (const el of $$('[data-t]')) el.textContent = t(el.dataset.t as Key)
  for (const el of $$('[data-t-label]')) el.setAttribute('aria-label', t(el.dataset.tLabel as Key))
  $('meta[name=description]').setAttribute('content', t('description'))
  for (const b of $$('[data-language]')) b.setAttribute('aria-pressed', String(b.dataset.language === next))
  writers.forEach((f) => f())
}
for (const b of $$('[data-language]')) b.addEventListener('click', () => {
  setLanguage(b.dataset.language as Language)
  try {
    localStorage.setItem(LANGUAGE_KEY, language)
  } catch {
    // Not remembered, but it still changes now.
  }
})

// The guitar behind the page. Until it arrives, or without WebGL, the page works as plain text.

let stage: Stage | null = null
let amp = false

/** Where the guitar goes in each section: wide screens and, second, phones. */
const VIEWS: Record<string, [View, View]> = {
  hero: [
    { x0: -2.6, x1: 9.9, y: 0, height: 5.6, pitch: -0.36, yaw: -0.2, roll: -0.5, at: [0.36, 0.06], size: [0.76, 1.1] },
    { x0: -2.6, x1: 9.9, y: 0, height: 5.6, pitch: -0.3, yaw: -0.15, roll: -0.6, at: [0.08, 0.57], size: [1.1, 0.44] },
  ],
  listen: [
    { x0: -0.7, x1: 5.6, y: 0, height: 1, pitch: -0.3, yaw: -0.05, roll: 0.01, at: [0, 0.64], size: [1, 0.36] },
    { x0: -0.35, x1: 2.4, y: 0, height: 1, pitch: -0.36, yaw: 0, roll: 0, at: [0, 0.6], size: [1, 0.6] },
  ],
  chords: [
    { x0: -0.24, x1: 3.5, y: 0, height: 1, pitch: -0.42, yaw: 0.1, roll: -0.04, at: [0, 0.52], size: [0.99, 0.9] },
    { x0: -0.35, x1: 1.75, y: 0, height: 1, pitch: -0.4, yaw: 0, roll: 0, at: [0, 0.46], size: [1, 0.8] },
  ],
  play: [
    { x0: -0.5, x1: 7, y: 0, height: 1, pitch: -0.3, yaw: 0, roll: 0, at: [0, 0.64], size: [1.04, 0.6] },
    { x0: -0.35, x1: 2.1, y: 0, height: 1, pitch: -0.5, yaw: 0, roll: 0, at: [0, 0.68], size: [1.02, 0.6] },
  ],
  tour: [
    { x0: -2.6, x1: 9.9, y: 0, height: 5.6, pitch: -0.5, yaw: -0.25, roll: 0.04, at: [0.16, 0.66], size: [0.84, 0.56] },
    { x0: -2.6, x1: 9.9, y: 0, height: 5.6, pitch: -0.5, yaw: -0.25, roll: 0.04, at: [0, 0.62], size: [1, 0.4] },
  ],
  inside: [
    { x0: -2.8, x1: 0.8, y: -0.1, height: 1.8, pitch: -0.5, yaw: 0.35, roll: 0.2, at: [0.68, 0.78], size: [0.5, 0.42] },
    { x0: -2.8, x1: 0.8, y: -0.1, height: 1.8, pitch: -0.5, yaw: 0.35, roll: 0.2, at: [0.2, 0.62], size: [0.9, 0.42] },
  ],
  open: [
    { x0: -3.2, x1: 10.2, y: 0, height: 6.4, pitch: -0.62, yaw: 0.78, roll: 0, at: [0.26, 0.02], size: [0.66, 0.86] },
    { x0: -3.2, x1: 10.2, y: 0, height: 6.4, pitch: -0.7, yaw: 0.8, roll: 0, at: [-0.06, 0.2], size: [0.8, 0.42] },
  ],
  end: [
    { x0: -2.6, x1: 9.9, y: 0, height: 5.6, pitch: -0.5, yaw: -0.22, roll: -0.08, at: [0, 0.45], size: [0.76, 0.56] },
    { x0: -2.6, x1: 9.9, y: 0, height: 5.6, pitch: -0.45, yaw: -0.2, roll: -0.5, at: [0, 0.42], size: [1.1, 0.5] },
  ],
}
const sections = $$('main > section')
const viewOf = (s: HTMLElement) => VIEWS[s.dataset.view!][innerWidth / innerHeight < 0.85 ? 1 : 0]
const smooth = (x: number) => {
  const c = Math.min(1, Math.max(0, x))
  return c * c * (3 - 2 * c)
}
/** The section that is read right now, and how open the guitar is. */
let current = 'hero'

function follow() {
  const H = innerHeight
  const boxes = sections.map((s) => s.getBoundingClientRect())
  // The camera travels while the border between two sections crosses the middle of the screen, and rests otherwise.
  const i = Math.max(0, boxes.findIndex((b) => b.bottom > H * 0.5))
  const box = boxes[i]
  const arriving = i > 0 ? smooth(1 - (box.top + H * 0.15) / (H * 0.5)) : 1
  const leaving = i < sections.length - 1 ? smooth((H * 0.85 - box.bottom) / (H * 0.5)) : 0
  current = sections[i].dataset.view!
  const open = sections.findIndex((s) => s.dataset.view === 'open')
  const o = boxes[open]
  // It opens as its section scrolls by and closes again on the way out.
  const inside = -o.top / (o.height - H)
  const apart = smooth((inside + 0.05) / 0.45) * (1 - smooth((inside - 0.88) / 0.3))
  root.style.setProperty('--apart', apart.toFixed(3))
  root.classList.toggle('scrolled', scrollY > H * 0.5)
  if (!stage) return
  const [from, to, k] = arriving < 1 && box.top > 0 ? [sections[i - 1], sections[i], 0.5 + arriving / 2] : leaving > 0 ? [sections[i], sections[i + 1], leaving / 2] : [sections[i], sections[i], 0]
  stage.setView(viewOf(from), viewOf(to), k, apart)
}
addEventListener('scroll', follow, { passive: true })
addEventListener('resize', () => {
  stage?.resize()
  follow()
})

function strike(notes: { string: number; fret: number }[], sound: boolean) {
  stage?.strum(notes)
  if (sound && amp) engine.strum(notes, { tone: 'crunch' })
}

import('./stage').then(({ Stage }) => {
  stage = new Stage($<HTMLCanvasElement>('#stage'), viewOf(sections[0]), reduced)
  stage.setGuitar(GUITARS[0])
  stage.onPluck = (string, fret) => {
    stage!.pluck(string, fret)
    if (amp) engine.pluck(string, fret, { vel: 0.55, tone: 'crunch' })
  }
  // A thread from each caption to its layer. Captions stay put, so they never cover each other.
  const captions = $$('[data-layer]').map((el) => ({ el, layer: el.dataset.layer as Layer, thread: $<SVGLineElement>(`#threads [data-thread=${el.dataset.layer}]`) }))
  stage.onFrame = () => {
    if (!root.classList.contains('opening') || innerWidth < 900) return
    for (const { el, layer, thread } of captions) {
      const [x, y] = stage!.anchor(layer)
      const box = el.getBoundingClientRect()
      const from = [Math.min(box.right, Math.max(box.left, x)), y > box.bottom ? box.bottom + 8 : box.top - 6]
      for (const [k, v] of Object.entries({ x1: from[0], y1: from[1], x2: x, y2: y })) thread.setAttribute(k, v.toFixed(1))
    }
  }
  setChord(chord)
  follow()
  root.classList.add('ready')
}).catch(() => root.classList.add('no-3d'))
new IntersectionObserver(([e]) => root.classList.toggle('opening', e.isIntersecting)).observe($('.open'))

const over = (e: PointerEvent) => !(e.target as Element).closest('a, button, .highway, .inside-shot')
addEventListener('pointermove', (e) => stage?.pointer(e.clientX, e.clientY, e.pointerType === 'touch', over(e) && !demo.playing && !hearing), { passive: true })
addEventListener('pointerdown', (e) => e.pointerType === 'touch' && stage?.pointer(e.clientX, e.clientY, true, over(e) && !demo.playing && !hearing), { passive: true })

/** The app's 3D icons, drawn when they are about to show up. */
function mountIcon(canvas: HTMLCanvasElement, name: IconName, owner: HTMLElement) {
  const wait = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return
    wait.disconnect()
    void import('../src/three/icon-renderer').then(({ icons }) => {
      const icon = icons.mount(canvas, name, 190)
      if (!reduced) owner.addEventListener('pointerenter', () => icon.play())
    })
  }, { rootMargin: '400px' })
  wait.observe(canvas)
}

// Amp

const OPENING = chordNotes('Em')
function setAmp(on: boolean) {
  amp = on
  if (on) engine.start()
  $('#amp').setAttribute('aria-checked', String(on))
  writeAmp()
}
const writeAmp = () => {
  $('#amp span').textContent = t(amp ? 'ampOn' : 'ampOff')
  $('#amp-hint').textContent = t(amp ? 'ampHintOn' : touch ? 'ampHintTouch' : 'ampHint')
}
write(writeAmp)
$('#amp').addEventListener('click', () => {
  setAmp(!amp)
  if (amp) {
    stopListening()
    strike(OPENING, true)
  }
  else engine.silence()
})

// Chords

const CHORDS = ['Em', 'G', 'C', 'D', 'Am', 'E5', 'F']
let chord = 'Em'
function marksOf(name: string): Marks {
  return { notes: chordNotes(name), muted: voicingFor(name)!.frets.flatMap((f, i) => (f < 0 ? [i] : [])) }
}
function setChord(name: string) {
  chord = name
  stage?.setMarks(marksOf(name))
  for (const b of $$('#chords button')) {
    b.setAttribute('aria-checked', String(b.textContent === name))
    b.tabIndex = b.textContent === name ? 0 : -1
  }
}
for (const name of CHORDS) {
  const b = Object.assign(document.createElement('button'), { textContent: name })
  b.setAttribute('role', 'radio')
  b.addEventListener('click', () => {
    setChord(name)
    strike(chordNotes(name), true)
  })
  $('#chords').append(b)
}
$('#chords').addEventListener('keydown', (e) => {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
  if (!step) return
  e.preventDefault()
  const b = $$('#chords button')[(CHORDS.indexOf(chord) + step + CHORDS.length) % CHORDS.length]
  b.focus()
  b.click()
})
setChord(chord)

// The visitor's own guitar

const wave = new Wave($<HTMLCanvasElement>('#wave'))
/** Listening, or waiting for permission. */
let hearing = false
let closeInput: (() => void) | null = null
/** Changes every time it starts or stops: a permission that arrives late finds out nobody is waiting any more. */
let listenTurn = 0
let quiet = 0
let listenStatus: () => string = () => t('listenAsk')
const writeListen = () => {
  $('#listen').textContent = t(hearing ? 'listenStop' : 'listenStart')
  $('#listen-status').textContent = listenStatus()
}
write(writeListen)
function stopListening(why: Key = 'listenAsk') {
  listenTurn++
  closeInput?.()
  closeInput = null
  hearing = false
  clearTimeout(quiet)
  wave.show(null)
  $('#heard').textContent = ''
  listenStatus = () => t(why)
  writeListen()
}
/** Written as people write it, with a real sharp sign. */
const pretty = (name: string) => name.replace('#', '♯')
function showHeard(h: Heard) {
  clearTimeout(quiet)
  const name = pretty('chord' in h ? h.chord : noteName(h.midi))
  if ('chord' in h) {
    if (voicingFor(h.chord)) {
      stage?.setMarks(marksOf(h.chord))
      stage?.strum(chordNotes(h.chord))
    }
  } else {
    const place = placeOf(h.midi)
    if (place) {
      stage?.setMarks({ notes: [{ ...place, finger: 1 }] }, name)
      stage?.pluck(place.string, place.fret)
    }
  }
  const big = $('#heard')
  big.textContent = name
  if (!reduced) big.animate([{ transform: 'scale(1.25)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(0.2, 1.4, 0.4, 1)' })
  listenStatus = () => t('listenHeard', { name })
  writeListen()
}
async function startListening() {
  // The page must not hear itself.
  setAmp(false)
  engine.silence()
  if (demo.playing) $('#play').click()
  const turn = ++listenTurn
  const mine = () => turn === listenTurn
  hearing = true
  listenStatus = () => t('listenWait')
  writeListen()
  stage?.setMarks({ notes: [] })
  const { listen } = await import('./listen')
  const close = await listen({
    onFrame: (f) => mine() && wave.show(f.samples),
    onHeard: (h) => mine() && showHeard(h),
    onProblem: (why) => mine() && stopListening(why),
  })
  if (!mine()) return close?.()
  closeInput = close
  listenStatus = () => t('listenReady')
  writeListen()
  quiet = window.setTimeout(() => {
    listenStatus = () => t('listenQuiet')
    writeListen()
  }, 9000)
}
$('#listen').addEventListener('click', () => {
  if (hearing) stopListening()
  else void startListening()
})
// Nobody expects to be heard after scrolling away.
new IntersectionObserver(([e]) => !e.isIntersecting && hearing && stopListening(), { rootMargin: '-15%' }).observe($('.listen'))
for (const canvas of $$<HTMLCanvasElement>('.ways canvas')) mountIcon(canvas, canvas.dataset.icon as IconName, canvas.parentElement!)

// Highway

const intro = () => t('playText')
let status: () => string = intro
const demo = new HighwayDemo($<HTMLCanvasElement>('#highway'), {
  onStrike: (e) => {
    if (current !== 'play') return
    stage?.setMarks({ notes: e.notes })
    stage?.strum(e.notes)
  },
  onScore: ({ streak }) => {
    status = () => (streak > 1 ? t(streak >= FIRE ? 'playFire' : 'playStreak', { n: streak }) : t(touch ? 'playHowTouch' : 'playHow'))
    writePlay()
  },
  onEnd: ({ hits, total }) => {
    status = () => t('playResult', { hits, total })
    played = true
    writePlay()
  },
}, reduced)
let played = false
const writePlay = () => {
  $('#play').textContent = t(demo.playing ? 'playStop' : played ? 'playAgain' : touch ? 'playStartTouch' : 'playStart')
  $('#play-status').textContent = status()
}
write(writePlay)
$('#play').addEventListener('click', () => {
  if (demo.playing) {
    demo.stop()
    status = intro
  } else {
    stopListening()
    setAmp(true)
    demo.play()
    status = () => t(touch ? 'playHowTouch' : 'playHow')
    $('.play').scrollIntoView({ block: 'end', behavior: reduced ? 'auto' : 'smooth' })
  }
  writePlay()
})
$('.highway').addEventListener('pointerdown', () => demo.hit())
// While it plays the space bar is an instrument: it must not scroll the page or press the button that has focus.
for (const type of ['keydown', 'keyup'] as const) addEventListener(type, (e) => {
  if (!demo.playing || (e.code !== 'Space' && e.code !== 'Escape')) return
  e.preventDefault()
  e.stopPropagation()
  if (type === 'keyup') return
  if (e.code === 'Escape') $('#play').click()
  else if (!e.repeat) demo.hit()
}, true)
// Leaving the highway, or what the visitor played, gives the fretboard its chord back.
let was = current
addEventListener('scroll', () => {
  if (was !== current && (was === 'play' || was === 'listen')) {
    setChord(chord)
    if (was === 'play' && !demo.playing) writePlay()
  }
  was = current
}, { passive: true })

// Stages

const STAGES: { name: Key; crowd: Key; goal: Key; icon: IconName; lessons: number; color: string }[] = [
  { name: 'garage', crowd: 'garageCrowd', goal: 'garageGoal', icon: 'garage', lessons: 10, color: '#2cc5a5' },
  { name: 'bar', crowd: 'barCrowd', goal: 'barGoal', icon: 'bar', lessons: 9, color: '#ffc629' },
  { name: 'club', crowd: 'clubCrowd', goal: 'clubGoal', icon: 'club', lessons: 11, color: '#9b6bff' },
  { name: 'theater', crowd: 'theaterCrowd', goal: 'theaterGoal', icon: 'theater', lessons: 8, color: '#f0453a' },
  { name: 'arena', crowd: 'arenaCrowd', goal: 'arenaGoal', icon: 'arena', lessons: 8, color: '#ff8a2a' },
  { name: 'festival', crowd: 'festivalCrowd', goal: 'festivalGoal', icon: 'festival', lessons: 4, color: '#ff5b8a' },
]
for (const s of STAGES) {
  const li = document.createElement('li')
  li.style.setProperty('--patch', s.color)
  const canvas = document.createElement('canvas')
  const [name, crowd, goal, lessons] = ['h3', 'p', 'p', 'small'].map((tag) => document.createElement(tag))
  crowd.className = 'crowd'
  li.append(canvas, name, crowd, goal, lessons)
  $('#stages').append(li)
  write(() => {
    name.textContent = t(s.name)
    crowd.textContent = t(s.crowd)
    goal.textContent = t(s.goal)
    lessons.textContent = t('tourLessons', { n: s.lessons })
  })
  mountIcon(canvas, s.icon, li)
}

// What else is inside

const INSIDE: { name: Key; text: Key; shot: string }[] = [
  { name: 'songs', text: 'songsText', shot: songsShot },
  { name: 'practice', text: 'practiceText', shot: practiceShot },
  { name: 'tuner', text: 'tunerText', shot: tunerShot },
  { name: 'theory', text: 'theoryText', shot: theoryShot },
  { name: 'tone', text: 'toneText', shot: toneShot },
]
let inside = 0
const tabs = INSIDE.map((_, i) => {
  const b = document.createElement('button')
  b.id = `inside-${i}`
  b.setAttribute('role', 'tab')
  b.setAttribute('aria-controls', 'inside-panel')
  b.addEventListener('click', () => show(i))
  $('#inside').append(b)
  return b
})
function show(i: number) {
  inside = i
  tabs.forEach((b, k) => {
    b.setAttribute('aria-selected', String(k === i))
    b.tabIndex = k === i ? 0 : -1
    b.textContent = t(INSIDE[k].name)
  })
  $('#inside-panel').setAttribute('aria-labelledby', `inside-${i}`)
  $('#inside-text').textContent = t(INSIDE[i].text)
  $<HTMLImageElement>('#inside-image').src = INSIDE[i].shot
}
$('#inside').addEventListener('keydown', (e) => {
  const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]
  if (!step) return
  e.preventDefault()
  show((inside + step + INSIDE.length) % INSIDE.length)
  tabs[inside].focus()
})
write(() => show(inside))

setLanguage(language)
follow()

import { useEffect } from 'react'
import { engine } from './audio/engine'
import { surelyCable, guitarIn, inputs, mic } from './audio/mic'
import { startSync, useDoor } from './account/account'
import { useScreenLog } from './ui/useScreenLog'
import { rankFor } from './data/rewards'
import type { AudioInput } from './types/sound'
import type { IconName } from './types/icon'
import { dayKey, streak } from './rules/days'
import { Chords } from './pages/Chords'
import { Entry } from './pages/Entry'
import { LessonPage } from './pages/LessonPage'
import { Onboarding } from './pages/Onboarding'
import { Practice, PracticeTool } from './pages/Practice'
import { ImportSong } from './pages/songs/ImportSong'
import { Songs } from './pages/songs/SongList'
import { MySong } from './pages/songs/MySong'
import { SongPage } from './pages/songs/SongPage'
import { ScaleLab, Theory, TheoryLessonPage } from './pages/Theory'
import { Tour } from './pages/Tour'
import { Vest } from './pages/Vest'
import { t, useLanguage } from './i18n'
import * as say from './i18n/say'
import { href, useRoute } from './router'
import { useStorageStatus } from './state/storage'
import { useStore, type Notice } from './state/store'
import { Icon } from './ui/Icon'
import { InputButton } from './ui/InputPicker'
import { FullscreenButton, useFullscreenKey } from './ui/fullscreen'
import { useMonitor } from './ui/useMonitor'
import { APP_VERSION } from './ui/version'

const NAV: { route: string; page: 'tour' | 'practice' | 'songs' | 'theory' | 'chords' | 'vest'; icon: IconName }[] = [
  { route: '', page: 'tour', icon: 'van' },
  { route: 'practice', page: 'practice', icon: 'metronome' },
  { route: 'songs', page: 'songs', icon: 'vinyl' },
  { route: 'theory', page: 'theory', icon: 'piano' },
  { route: 'chords', page: 'chords', icon: 'neck' },
  { route: 'vest', page: 'vest', icon: 'vest' },
]

function Status() {
  const { fans, days: dayLog, goal } = useStore()
  const r = rankFor(fans)
  const days = streak(dayLog, Date.now())
  const minutes = Math.floor((dayLog[dayKey(Date.now())] ?? 0) / 60)
  const rank = t.rewards.ranks[r.level - 1]
  const x = t.home.status
  return (
    <a className="status" href={href('vest')} aria-label={x.label(rank, fans, days, minutes, goal)}>
      <span className="status-rank"><strong>{rank}</strong><span className="meter"><i style={{ transform: `scaleX(${r.progress})` }} /></span></span>
      <span><Icon name="ticket" size={34} /><b>{say.number(fans)}</b><small>{x.fans(fans)}</small></span>
      <span className={days ? '' : 'cold'}><Icon name="fire" size={34} /><b>{days}</b><small>{x.days(days)}</small></span>
      <span><Icon name="hourglass" size={34} /><b>{minutes}/{goal}</b><small>{x.today}</small></span>
    </a>
  )
}

function noticeText(n: Notice): { icon: IconName; title: string; text: string } {
  const { ranks, guitars, trophies, notices } = t.rewards
  if (n.type === 'trophy') return { icon: n.trophy.icon, title: trophies[n.trophy.id].name, text: notices.trophy }
  if (n.type === 'level') return { icon: 'star', title: ranks[n.level - 1], text: notices.level }
  if (n.type === 'guitar') return { icon: 'guitar', title: guitars[n.guitar], text: notices.guitar }
  return { icon: 'fire', title: notices.goal, text: t.common.fans(String(n.fans)) }
}
function Notices() {
  const first = useStore((s) => s.notices[0])
  const dismiss = useStore((s) => s.dismiss)
  useEffect(() => {
    if (!first) return
    const timer = setTimeout(() => dismiss(first.id), 4200)
    return () => clearTimeout(timer)
  }, [first, dismiss])
  const v = first && noticeText(first)
  const noSpace = useStorageStatus((s) => s.failed)
  return (
    <div className="notices" role="status">
      {noSpace && <a className="notice" href={href('vest')}><Icon name="tape" size={64} /><span><strong>{t.rewards.notices.noSpace.title}</strong><small>{t.rewards.notices.noSpace.text}</small></span></a>}
      {v && <button key={first.id} className="notice" onClick={() => dismiss(first.id)}><Icon name={v.icon} size={64} playOnMount /><span><strong>{v.title}</strong><small>{v.text}</small></span></button>}
    </div>
  )
}

function Page({ route }: { route: string[] }) {
  const [a = '', b, c, d] = route
  if (a === 'practice') return b ? <PracticeTool key={b} tool={b} args={[c, d].filter(Boolean)} /> : <Practice />
  if (a === 'songs') {
    if (!b) return <Songs />
    if (b === 'new') return <ImportSong key="new" />
    if (b === 'edit') return <ImportSong key={c} id={c} />
    if (b === 'mine') return <MySong key={c} id={c} />
    return <SongPage key={b} id={b} />
  }
  if (a === 'theory') return b === 'lab' ? <ScaleLab /> : <Theory />
  if (a === 'chords') return <Chords name={b || undefined} />
  if (a === 'vest') return <Vest />
  return <Tour />
}

/** Changing the language draws the whole app again, so no screen keeps a sentence in the old one. */
export const Root = () => <App key={useLanguage()} />

export function App() {
  const route = useRoute()
  useScreenLog()
  useFullscreenKey()
  useEffect(startSync, [])
  const passed = useDoor((s) => s.passed)
  const started = useStore((s) => s.started)
  const input = useStore((s) => s.input)
  useEffect(() => void mic.select(input.id ? input : null).catch(() => {}), [input])
  // Guitar on a USB interface that is already the system default: it is surely a cable, so nobody has to set it up.
  useEffect(() => {
    const adopt = (a?: AudioInput) => {
      const s = useStore.getState()
      if (a && !s.input.id && a.id && a.id !== 'default' && surelyCable(a.name)) s.set({ input: a, cable: true, judging: 'mic', judgingPractice: 'auto' })
    }
    // Once access is granted the names show up without opening anything: the guitar gets in by itself, even if plugged in later.
    const lookForGuitar = () => void inputs().then((l) => adopt(guitarIn(l)), () => {})
    // Opened without a click (reloading a screen that listens), the input stays silent until the first action.
    const wake = () => engine.ctx?.state === 'suspended' && mic.isOpen && engine.start()
    mic.onOpened = adopt
    lookForGuitar()
    navigator.mediaDevices?.addEventListener?.('devicechange', lookForGuitar)
    addEventListener('pointerdown', wake)
    addEventListener('keydown', wake)
    return () => {
      mic.onOpened = () => {}
      navigator.mediaDevices?.removeEventListener?.('devicechange', lookForGuitar)
      removeEventListener('pointerdown', wake)
      removeEventListener('keydown', wake)
    }
  }, [])
  // After the device is chosen: the guitar has to open on the multi-effects right away, not on the default microphone.
  useMonitor()
  if (!passed) return <main className="bare"><Entry /></main>
  if (!started) return <main className="bare"><Onboarding /></main>
  if (route[0] === 'theory' && route[1] && route[1] !== 'lab') return <><main className="bare"><TheoryLessonPage key={route[1]} id={route[1]} /></main><Notices /></>
  if (route[0] === 'lesson') return <><main className="bare"><LessonPage key={route[1]} id={route[1]} /></main><Notices /></>
  return (
    <div className="shell">
      <nav className="nav" aria-label={t.home.nav.label}>
        {NAV.map((n) => (
          <a key={n.route} href={href(n.route)} aria-current={(route[0] ?? '') === n.route ? 'page' : undefined}>
            <Icon name={n.icon} size={52} /><span>{t.home.nav[n.page]}</span>
          </a>
        ))}
        <FullscreenButton className="round nav-fullscreen" />
        <small className="nav-version" title={t.home.nav.version}>{APP_VERSION}</small>
      </nav>
      <div className="content">
        <header className="top"><InputButton listening={false} /><Status /></header>
        <main><Page route={route} /></main>
      </div>
      <Notices />
    </div>
  )
}

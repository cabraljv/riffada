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
import { href, useRoute } from './router'
import { useStorageStatus } from './state/storage'
import { useStore, type Notice } from './state/store'
import { Icon } from './ui/Icon'
import { InputButton } from './ui/InputPicker'
import { FullscreenButton, useFullscreenKey } from './ui/fullscreen'
import { useMonitor } from './ui/useMonitor'
import { EVENT_VERSION } from './ui/version'

const NAV: { route: string; name: string; icon: IconName }[] = [
  { route: '', name: 'Turnê', icon: 'van' },
  { route: 'practice', name: 'Treino', icon: 'metronome' },
  { route: 'songs', name: 'Músicas', icon: 'vinyl' },
  { route: 'theory', name: 'Teoria', icon: 'piano' },
  { route: 'chords', name: 'Acordes', icon: 'neck' },
  { route: 'vest', name: 'Colete', icon: 'vest' },
]

function Status() {
  const { fans, days: dayLog, goal } = useStore()
  const r = rankFor(fans)
  const days = streak(dayLog, Date.now())
  const minutes = Math.floor((dayLog[dayKey(Date.now())] ?? 0) / 60)
  return (
    <a className="status" href={href('vest')} aria-label={`${r.name}, ${fans} fãs, ${days} dias seguidos, ${minutes} de ${goal} minutos hoje`}>
      <span className="status-rank"><strong>{r.name}</strong><span className="meter"><i style={{ transform: `scaleX(${r.progress})` }} /></span></span>
      <span><Icon name="ticket" size={34} /><b>{fans.toLocaleString('pt-BR')}</b><small>fãs</small></span>
      <span className={days ? '' : 'cold'}><Icon name="fire" size={34} /><b>{days}</b><small>{days === 1 ? 'dia' : 'dias'}</small></span>
      <span><Icon name="hourglass" size={34} /><b>{minutes}/{goal}</b><small>min hoje</small></span>
    </a>
  )
}

function noticeText(n: Notice): { icon: IconName; title: string; text: string } {
  if (n.type === 'trophy') return { icon: n.trophy.icon, title: n.trophy.name, text: 'Troféu novo no colete.' }
  if (n.type === 'level') return { icon: 'star', title: n.name, text: 'Você subiu de nível.' }
  if (n.type === 'guitar') return { icon: 'guitar', title: n.name, text: 'Guitarra nova liberada no colete.' }
  return { icon: 'fire', title: 'Meta do dia batida', text: `Mais ${n.fans} fãs.` }
}
function Notices() {
  const first = useStore((s) => s.notices[0])
  const dismiss = useStore((s) => s.dismiss)
  useEffect(() => {
    if (!first) return
    const t = setTimeout(() => dismiss(first.id), 4200)
    return () => clearTimeout(t)
  }, [first, dismiss])
  const v = first && noticeText(first)
  const filled = useStorageStatus((s) => s.failed)
  return (
    <div className="notices" role="status">
      {filled && <a className="notice" href={href('vest')}><Icon name="tape" size={64} /><span><strong>O navegador está sem espaço</strong><small>O treino de agora não está sendo guardado aqui. Baixe um backup no Colete e apague músicas que não usa.</small></span></a>}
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

export function App() {
  const route = useRoute()
  useScreenLog()
  useFullscreenKey()
  useEffect(startSync, [])
  const passed = useDoor((s) => s.passed)
  const started = useStore((s) => s.started)
  const input = useStore((s) => s.input)
  useEffect(() => void mic.select(input.id ? input : null).catch(() => {}), [input])
  // Guitarra na placa USB que já é o padrão do sistema: dá para saber que é cabo sem a pessoa ir configurar.
  useEffect(() => {
    const adopt = (a?: AudioInput) => {
      const s = useStore.getState()
      if (a && !s.input.id && a.id && a.id !== 'default' && surelyCable(a.name)) s.set({ input: a, cable: true, judging: 'mic' })
    }
    // Com o acesso já liberado os nomes aparecem sem abrir nada: a guitarra entra sozinha, até se for ligada depois.
    const lookForServer = () => void inputs().then((l) => adopt(guitarIn(l)), () => {})
    // Aberta sem clique (recarregar a página numa tela que ouve), a entrada fica muda até a primeira ação.
    const wake = () => engine.ctx?.state === 'suspended' && mic.isOpen && engine.start()
    mic.onOpened = adopt
    lookForServer()
    navigator.mediaDevices?.addEventListener?.('devicechange', lookForServer)
    addEventListener('pointerdown', wake)
    addEventListener('keydown', wake)
    return () => {
      mic.onOpened = () => {}
      navigator.mediaDevices?.removeEventListener?.('devicechange', lookForServer)
      removeEventListener('pointerdown', wake)
      removeEventListener('keydown', wake)
    }
  }, [])
  // Depois da escolha do aparelho: a guitarra precisa abrir já na pedaleira, não no microfone padrão.
  useMonitor()
  if (!passed) return <main className="bare"><Entry /></main>
  if (!started) return <main className="bare"><Onboarding /></main>
  if (route[0] === 'theory' && route[1] && route[1] !== 'lab') return <><main className="bare"><TheoryLessonPage key={route[1]} id={route[1]} /></main><Notices /></>
  if (route[0] === 'lesson') return <><main className="bare"><LessonPage key={route[1]} id={route[1]} /></main><Notices /></>
  return (
    <div className="shell">
      <nav className="nav" aria-label="Principal">
        {NAV.map((n) => (
          <a key={n.route} href={href(n.route)} aria-current={(route[0] ?? '') === n.route ? 'page' : undefined}>
            <Icon name={n.icon} size={52} /><span>{n.name}</span>
          </a>
        ))}
        <FullscreenButton className="round nav-fullscreen" />
        <small className="nav-version" title="Versão do Riffada">{EVENT_VERSION}</small>
      </nav>
      <div className="content">
        <header className="top"><InputButton listening={false} /><Status /></header>
        <main><Page route={route} /></main>
      </div>
      <Notices />
    </div>
  )
}

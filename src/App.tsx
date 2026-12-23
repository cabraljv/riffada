import { useEffect } from 'react'
import { engine } from './audio/engine'
import { comCertezaCabo, guitarraEm, inputs, mic } from './audio/mic'
import { ligar, usePorta } from './conta/conta'
import { useTela } from './ui/useTela'
import { rankFor } from './data/rewards'
import type { AudioInput } from './tipos/som'
import type { IconName } from './tipos/icone'
import { dayKey, streak } from './regras/dias'
import { Chords } from './pages/Chords'
import { Entrada } from './pages/Entrada'
import { LessonPage } from './pages/LessonPage'
import { Onboarding } from './pages/Onboarding'
import { Practice, PracticeTool } from './pages/Practice'
import { ImportSong } from './pages/musicas/Importar'
import { Songs } from './pages/musicas/Lista'
import { MySong } from './pages/musicas/Minha'
import { SongPage } from './pages/musicas/Pronta'
import { ScaleLab, Theory, TheoryLessonPage } from './pages/Theory'
import { Tour } from './pages/Tour'
import { Vest } from './pages/Vest'
import { href, useRoute } from './router'
import { useGravacao } from './state/gravacao'
import { useStore, type Notice } from './state/store'
import { Icon } from './ui/Icon'
import { InputButton } from './ui/InputPicker'
import { BotaoTelaCheia, useTeclaTelaCheia } from './ui/telaCheia'
import { useRetorno } from './ui/useRetorno'
import { VERSAO } from './ui/versao'

const NAV: { rota: string; nome: string; icon: IconName }[] = [
  { rota: '', nome: 'Turnê', icon: 'van' },
  { rota: 'treino', nome: 'Treino', icon: 'metronomo' },
  { rota: 'musicas', nome: 'Músicas', icon: 'vinil' },
  { rota: 'teoria', nome: 'Teoria', icon: 'piano' },
  { rota: 'acordes', nome: 'Acordes', icon: 'braco' },
  { rota: 'colete', nome: 'Colete', icon: 'colete' },
]

function Status() {
  const { fas, dias, meta } = useStore()
  const r = rankFor(fas)
  const days = streak(dias, Date.now())
  const minutes = Math.floor((dias[dayKey(Date.now())] ?? 0) / 60)
  return (
    <a className="status" href={href('colete')} aria-label={`${r.nome}, ${fas} fãs, ${days} dias seguidos, ${minutes} de ${meta} minutos hoje`}>
      <span className="status-rank"><strong>{r.nome}</strong><span className="meter"><i style={{ transform: `scaleX(${r.progress})` }} /></span></span>
      <span><Icon name="ingresso" size={34} /><b>{fas.toLocaleString('pt-BR')}</b><small>fãs</small></span>
      <span className={days ? '' : 'cold'}><Icon name="fogo" size={34} /><b>{days}</b><small>{days === 1 ? 'dia' : 'dias'}</small></span>
      <span><Icon name="ampulheta" size={34} /><b>{minutes}/{meta}</b><small>min hoje</small></span>
    </a>
  )
}

function noticeText(n: Notice): { icon: IconName; titulo: string; texto: string } {
  if (n.tipo === 'trofeu') return { icon: n.trofeu.icon, titulo: n.trofeu.nome, texto: 'Troféu novo no colete.' }
  if (n.tipo === 'nivel') return { icon: 'estrela', titulo: n.nome, texto: 'Você subiu de nível.' }
  if (n.tipo === 'guitarra') return { icon: 'guitarra', titulo: n.nome, texto: 'Guitarra nova liberada no colete.' }
  return { icon: 'fogo', titulo: 'Meta do dia batida', texto: `Mais ${n.fas} fãs.` }
}
function Notices() {
  const first = useStore((s) => s.avisos[0])
  const dismiss = useStore((s) => s.dismiss)
  useEffect(() => {
    if (!first) return
    const t = setTimeout(() => dismiss(first.id), 4200)
    return () => clearTimeout(t)
  }, [first, dismiss])
  const v = first && noticeText(first)
  const cheio = useGravacao((s) => s.falhou)
  return (
    <div className="notices" role="status">
      {cheio && <a className="notice" href={href('colete')}><Icon name="fita" size={64} /><span><strong>O navegador está sem espaço</strong><small>O treino de agora não está sendo guardado aqui. Baixe um backup no Colete e apague músicas que não usa.</small></span></a>}
      {v && <button key={first.id} className="notice" onClick={() => dismiss(first.id)}><Icon name={v.icon} size={64} playOnMount /><span><strong>{v.titulo}</strong><small>{v.texto}</small></span></button>}
    </div>
  )
}

function Page({ route }: { route: string[] }) {
  const [a = '', b, c, d] = route
  if (a === 'treino') return b ? <PracticeTool key={b} tool={b} args={[c, d].filter(Boolean)} /> : <Practice />
  if (a === 'musicas') {
    if (!b) return <Songs />
    if (b === 'nova') return <ImportSong key="nova" />
    if (b === 'editar') return <ImportSong key={c} id={c} />
    if (b === 'minha') return <MySong key={c} id={c} />
    return <SongPage key={b} id={b} />
  }
  if (a === 'teoria') return b === 'laboratorio' ? <ScaleLab /> : <Theory />
  if (a === 'acordes') return <Chords name={b || undefined} />
  if (a === 'colete') return <Vest />
  return <Tour />
}

export function App() {
  const route = useRoute()
  useTela()
  useTeclaTelaCheia()
  useEffect(ligar, [])
  const passou = usePorta((s) => s.passou)
  const started = useStore((s) => s.comecou)
  const input = useStore((s) => s.entrada)
  useEffect(() => void mic.select(input.id ? input : null).catch(() => {}), [input])
  // Guitarra na placa USB que já é o padrão do sistema: dá para saber que é cabo sem a pessoa ir configurar.
  useEffect(() => {
    const adota = (a?: AudioInput) => {
      const s = useStore.getState()
      if (a && !s.entrada.id && a.id && a.id !== 'default' && comCertezaCabo(a.nome)) s.set({ entrada: a, cabo: true, avaliar: 'mic', avaliarTreino: 'auto' })
    }
    // Com o acesso já liberado os nomes aparecem sem abrir nada: a guitarra entra sozinha, até se for ligada depois.
    const procura = () => void inputs().then((l) => adota(guitarraEm(l)), () => {})
    // Aberta sem clique (recarregar a página numa tela que ouve), a entrada fica muda até a primeira ação.
    const acorda = () => engine.ctx?.state === 'suspended' && mic.aberto && engine.start()
    mic.onAberto = adota
    procura()
    navigator.mediaDevices?.addEventListener?.('devicechange', procura)
    addEventListener('pointerdown', acorda)
    addEventListener('keydown', acorda)
    return () => {
      mic.onAberto = () => {}
      navigator.mediaDevices?.removeEventListener?.('devicechange', procura)
      removeEventListener('pointerdown', acorda)
      removeEventListener('keydown', acorda)
    }
  }, [])
  // Depois da escolha do aparelho: a guitarra precisa abrir já na pedaleira, não no microfone padrão.
  useRetorno()
  if (!passou) return <main className="bare"><Entrada /></main>
  if (!started) return <main className="bare"><Onboarding /></main>
  if (route[0] === 'teoria' && route[1] && route[1] !== 'laboratorio') return <><main className="bare"><TheoryLessonPage key={route[1]} id={route[1]} /></main><Notices /></>
  if (route[0] === 'licao') return <><main className="bare"><LessonPage key={route[1]} id={route[1]} /></main><Notices /></>
  return (
    <div className="shell">
      <nav className="nav" aria-label="Principal">
        {NAV.map((n) => (
          <a key={n.rota} href={href(n.rota)} aria-current={(route[0] ?? '') === n.rota ? 'page' : undefined}>
            <Icon name={n.icon} size={52} /><span>{n.nome}</span>
          </a>
        ))}
        <BotaoTelaCheia className="round nav-tela" />
        <small className="nav-versao" title="Versão do Riffada">{VERSAO}</small>
      </nav>
      <div className="content">
        <header className="topo"><InputButton listening={false} /><Status /></header>
        <main><Page route={route} /></main>
      </div>
      <Notices />
    </div>
  )
}

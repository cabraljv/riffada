import { useMemo, useRef, useState } from 'react'
import { LESSONS, STAGES } from '../data/curriculum'
import { GUITARS, rankFor, TROPHIES } from '../data/rewards'
import { clearHere, useAccount } from '../account/account'
import { href } from '../router'
import { readBackup } from '../state/progress'
import { getSave, useStore } from '../state/store'
import { Confirm, type Ask } from '../ui/Confirm'
import { TrainingData } from '../ui/WeakSpots'
import { AccountPanel } from '../ui/AccountPanel'
import { InputSheet } from '../ui/InputPicker'
import { Guitar3D } from '../ui/Guitar3D'
import { HighwaySettingsPanel } from '../ui/hud/HighwaySettings'
import { Icon } from '../ui/Icon'
import { Patch } from '../ui/Patch'
import { dayKey, shiftDay, streak, totalSeconds } from '../rules/days'
import { EVENT_VERSION } from '../ui/version'

const WEEKS = 16
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'ten']

function Calendar({ practiceDays }: { practiceDays: Record<string, number> }) {
  const goal = useStore((s) => s.goal)
  const now = Date.now()
  const back = (WEEKS - 1) * 7 + new Date(now).getDay()
  const days = Array.from({ length: back + 1 }, (_, i) => shiftDay(now, i - back))
  const level = (t: number) => {
    const m = (practiceDays[dayKey(t)] ?? 0) / 60
    return m < 1 ? 0 : m < goal / 2 ? 1 : m < goal ? 2 : 3
  }
  const active = days.filter((d) => level(d) > 0).length
  return (
    <figure className="calendar">
      <div role="img" aria-label={`${active} dias de treino nas últimas ${WEEKS} semanas`}>
        {days.map((d) => {
          const x = new Date(d)
          return <i key={d} className={`l${level(d)}`} title={`${x.getDate()} ${MONTHS[x.getMonth()]}: ${Math.floor((practiceDays[dayKey(d)] ?? 0) / 60)} min`} />
        })}
      </div>
      <figcaption className="muted">Cada ponto é um dia, cada coluna uma semana. Ponto cheio é meta batida.</figcaption>
    </figure>
  )
}

export function Vest() {
  const s = useStore()
  const account = useAccount((c) => c.name)
  const file = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  const [ask, setAsk] = useState<Ask | null>(null)
  const [audio, setAudio] = useState(false)
  const [show, setShow] = useState(s.guitar)
  const rank = rankFor(s.fans)
  const sewn = LESSONS.filter((l) => s.lessons[l.id])
  const hours = totalSeconds(s) / 3600
  const guitar = useMemo(() => GUITARS.find((g) => g.id === show)!, [show])
  const owned = s.fans >= guitar.fans

  const download = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(getSave(), null, 2)], { type: 'application/json' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: `guitar-${dayKey(Date.now())}.json` })
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
  }
  const load = async (f?: File) => {
    if (!f) return
    try {
      const save = readBackup(await f.text())
      setAsk({ title: 'Restaurar backup?', text: `O progresso ${account ? 'da sua conta, em todos os aparelhos,' : 'deste navegador'} será trocado pelo do arquivo.`, yes: 'Restaurar', act: () => { s.restore(save); setMsg('Progresso restaurado.') } })
    } catch {
      setMsg('Esse arquivo não é um backup deste app. Escolha o .json que você baixou aqui.')
    }
  }

  return (
    <div className="page">
      <header className="page-head with-icon">
        <Icon name="vest" size={120} playOnMount />
        <div>
          <h1>{rank.name}</h1>
          <p>{s.fans.toLocaleString('pt-BR')} fãs. {rank.next ? `Faltam ${(rank.next.fans - s.fans).toLocaleString('pt-BR')} para virar ${rank.next.name}.` : 'Não há palco maior que o seu.'}</p>
          <div className="meter meter-big"><i style={{ transform: `scaleX(${rank.progress})` }} /></div>
        </div>
      </header>

      <section className="vest" aria-labelledby="h-patches">
        <h2 id="h-patches">Seus patches</h2>
        {sewn.length === 0 ? <p>O colete ainda está liso. Cada lição aprendida vira um patch aqui. <a href={href('')}>Ir para a turnê</a></p> : (
          <div className="vest-patches">
            {STAGES.flatMap((st) => st.lessons.filter((l) => s.lessons[l.id]).map((l) => (
              <a key={l.id} href={href('lesson', l.id)} aria-label={l.title} title={l.title}><Patch icon={l.icon} shape={l.patch} color={st.color} state={s.lessons[l.id].status} size={92} /></a>
            )))}
          </div>
        )}
      </section>

      <section>
        <h2>Diário de treino</h2>
        <dl className="facts">
          <div data-icon-host><Icon name="fire" size={64} /><dt>Dias seguidos</dt><dd>{streak(s.days, Date.now())}</dd></div>
          <div data-icon-host><Icon name="hourglass" size={64} /><dt>Tempo total</dt><dd>{hours < 1 ? `${Math.floor(hours * 60)} min` : `${hours.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} h`}</dd></div>
          <div data-icon-host><Icon name="horns" size={64} /><dt>Acordes</dt><dd>{Object.keys(s.chords).length}</dd></div>
          <div data-icon-host><Icon name="bolt" size={64} /><dt>Recorde de trocas</dt><dd>{Math.max(0, ...Object.values(s.changes))}</dd></div>
        </dl>
        <Calendar practiceDays={s.days} />
      </section>

      <section>
        <h2>Suas guitarras</h2>
        <div className="rack">
          <div className="rack-stage"><Guitar3D guitar={show} spot="whole" guides={false} label={`Guitarra ${guitar.name}`} /></div>
          <div className="rack-list">
            {GUITARS.map((g) => (
              <button key={g.id} aria-pressed={show === g.id} onClick={() => { setShow(g.id); if (s.fans >= g.fans) s.set({ guitar: g.id }) }}>
                <i style={{ background: g.color, borderColor: g.edge }} />
                <span><strong>{g.name}</strong><small>{s.guitar === g.id ? 'Em uso' : s.fans >= g.fans ? 'Tocar com esta' : `Com ${g.fans.toLocaleString('pt-BR')} fãs`}</small></span>
                {s.fans < g.fans && <Icon name="padlock" size={36} />}
              </button>
            ))}
          </div>
          {!owned && <p className="muted">Você pode olhar, mas só leva quando tiver {guitar.fans.toLocaleString('pt-BR')} fãs.</p>}
        </div>
      </section>

      <section>
        <h2>Troféus</h2>
        <ul className="trophies">
          {TROPHIES.map((t) => (
            <li key={t.id} className={s.trophies[t.id] ? 'won' : ''} data-icon-host>
              <Icon name={t.icon} size={72} /><strong>{t.name}</strong><small>{t.how}</small>
            </li>
          ))}
        </ul>
      </section>

      <AccountPanel />
      <TrainingData />

      <section className="settings">
        <h2>Ajustes</h2>
        <label className="switch"><input type="checkbox" checked={s.leftHanded} onChange={(e) => s.set({ leftHanded: e.target.checked })} /> Sou canhoto (espelha a guitarra)</label>
        <label className="switch"><input type="checkbox" checked={s.capo} onChange={(e) => s.set({ capo: e.target.checked })} /> Tenho capotraste</label>
        <HighwaySettingsPanel />
        <button data-precisa="device" className="btn btn-line" onClick={() => setAudio(true)}>Entrada da guitarra: {s.input.name || 'microphone'}</button>
        <label>Meta por dia
          <select value={s.goal} onChange={(e) => s.set({ goal: +e.target.value })}>{[5, 10, 15, 20, 30, 45, 60].map((m) => <option key={m} value={m}>{m} minutos</option>)}</select>
        </label>
        <p data-precisa="device">O backup é um arquivo com lições, recordes e músicas, para guardar ou levar para outro aparelho.</p>
        <div className="row">
          <button data-precisa="device" className="btn btn-line" onClick={download}>Baixar backup</button>
          <button data-precisa="device" className="btn btn-line" onClick={() => file.current?.click()}>Restaurar backup</button>
          <button data-precisa="device" className="link danger" onClick={() => setAsk({ title: 'Apagar tudo?', text: account ? 'Lições, recordes e músicas somem deste navegador, e você sai da conta. O que está no servidor continua lá.' : 'Lições, recordes e músicas deste navegador somem. Isso não tem volta.', yes: 'Apagar tudo', act: () => void clearHere().then(() => { location.hash = '' }) })}>Apagar tudo</button>
        </div>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { void load(e.target.files?.[0]); e.target.value = '' }} />
        {msg && <p role="status">{msg}</p>}
        <p className="muted">Riffada {EVENT_VERSION}</p>
        {ask && <Confirm ask={ask} onClose={() => setAsk(null)} />}
        {audio && <InputSheet onClose={() => setAudio(false)} />}
      </section>
    </div>
  )
}

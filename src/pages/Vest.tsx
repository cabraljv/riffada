import { useMemo, useRef, useState } from 'react'
import { LESSONS, STAGES } from '../data/curriculum'
import { GUITARS, rankFor, TROPHIES } from '../data/rewards'
import { clearHere, useAccount } from '../account/account'
import { t } from '../i18n'
import * as say from '../i18n/say'
import { href } from '../router'
import { readBackup } from '../state/progress'
import { getSave, useStore } from '../state/store'
import { Confirm, type Ask } from '../ui/Confirm'
import { TrainingData } from '../ui/WeakSpots'
import { AccountPanel } from '../ui/AccountPanel'
import * as content from '../ui/content'
import { InputSheet } from '../ui/InputPicker'
import { Guitar3D } from '../ui/Guitar3D'
import { HighwaySettingsPanel } from '../ui/hud/HighwaySettings'
import { Icon } from '../ui/Icon'
import { LanguagePicker } from '../ui/LanguagePicker'
import { Patch } from '../ui/Patch'
import { dayKey, shiftDay, streak, totalSeconds } from '../rules/days'
import { APP_VERSION, SOURCE_URL } from '../ui/version'

const WEEKS = 16

function Calendar({ practiceDays }: { practiceDays: Record<string, number> }) {
  const goal = useStore((s) => s.goal)
  const now = Date.now()
  const back = (WEEKS - 1) * 7 + new Date(now).getDay()
  const days = Array.from({ length: back + 1 }, (_, i) => shiftDay(now, i - back))
  const level = (day: number) => {
    const m = (practiceDays[dayKey(day)] ?? 0) / 60
    return m < 1 ? 0 : m < goal / 2 ? 1 : m < goal ? 2 : 3
  }
  const active = days.filter((d) => level(d) > 0).length
  const x = t.home.vest
  return (
    <figure className="calendar">
      <div role="img" aria-label={x.calendar(active, WEEKS)}>
        {days.map((d) => {
          const date = new Date(d)
          return <i key={d} className={`l${level(d)}`} title={x.day(date.getDate(), date.getMonth(), Math.floor((practiceDays[dayKey(d)] ?? 0) / 60))} />
        })}
      </div>
      <figcaption className="muted">{x.calendarText}</figcaption>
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
  const x = t.home.vest
  const set = t.home.settings
  const { ranks, guitars, trophies } = t.rewards

  const download = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(getSave(), null, 2)], { type: 'application/json' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: `riffada-${dayKey(Date.now())}.json` })
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
  }
  const load = async (f?: File) => {
    if (!f) return
    try {
      const save = readBackup(await f.text())
      setAsk({ title: set.restoreAsk.title, text: account ? set.restoreAsk.account : set.restoreAsk.here, yes: set.restoreAsk.yes, act: () => { s.restore(save); setMsg(set.restored) } })
    } catch {
      setMsg(set.notBackup)
    }
  }

  return (
    <div className="page">
      <header className="page-head with-icon">
        <Icon name="vest" size={120} playOnMount />
        <div>
          <h1>{ranks[rank.level - 1]}</h1>
          <p>{x.fans(say.number(s.fans))} {rank.next ? x.toNext(say.number(rank.next - s.fans), ranks[rank.level]) : x.top}</p>
          <div className="meter meter-big"><i style={{ transform: `scaleX(${rank.progress})` }} /></div>
        </div>
      </header>

      <section className="vest" aria-labelledby="h-patches">
        <h2 id="h-patches">{x.patches}</h2>
        {sewn.length === 0 ? <p>{x.empty} <a href={href('')}>{x.toTour}</a></p> : (
          <div className="vest-patches">
            {STAGES.flatMap((st) => st.lessons.filter((l) => s.lessons[l.id]).map((l) => {
              const { title } = content.lesson(l.id)
              return <a key={l.id} href={href('lesson', l.id)} aria-label={title} title={title}><Patch icon={l.icon} shape={l.patch} color={st.color} state={s.lessons[l.id].status} size={92} /></a>
            }))}
          </div>
        )}
      </section>

      <section>
        <h2>{x.diary}</h2>
        <dl className="facts">
          <div data-icon-host><Icon name="fire" size={64} /><dt>{x.streak}</dt><dd>{streak(s.days, Date.now())}</dd></div>
          <div data-icon-host><Icon name="hourglass" size={64} /><dt>{x.time}</dt><dd>{hours < 1 ? `${Math.floor(hours * 60)} min` : `${say.number(hours, 1)} h`}</dd></div>
          <div data-icon-host><Icon name="horns" size={64} /><dt>{x.chords}</dt><dd>{Object.keys(s.chords).length}</dd></div>
          <div data-icon-host><Icon name="bolt" size={64} /><dt>{x.changes}</dt><dd>{Math.max(0, ...Object.values(s.changes))}</dd></div>
        </dl>
        <Calendar practiceDays={s.days} />
      </section>

      <section>
        <h2>{x.guitars}</h2>
        <div className="rack">
          <div className="rack-stage"><Guitar3D guitar={show} spot="whole" guides={false} label={x.guitar(guitars[guitar.id])} /></div>
          <div className="rack-list">
            {GUITARS.map((g) => (
              <button key={g.id} aria-pressed={show === g.id} onClick={() => { setShow(g.id); if (s.fans >= g.fans) s.set({ guitar: g.id }) }}>
                <i style={{ background: g.color, borderColor: g.edge }} />
                <span><strong>{guitars[g.id]}</strong><small>{s.guitar === g.id ? x.inUse : s.fans >= g.fans ? x.use : x.unlocksAt(say.number(g.fans))}</small></span>
                {s.fans < g.fans && <Icon name="padlock" size={36} />}
              </button>
            ))}
          </div>
          {!owned && <p className="muted">{x.locked(say.number(guitar.fans))}</p>}
        </div>
      </section>

      <section>
        <h2>{x.trophies}</h2>
        <ul className="trophies">
          {TROPHIES.map(({ id, icon }) => (
            <li key={id} className={s.trophies[id] ? 'won' : ''} data-icon-host>
              <Icon name={icon} size={72} /><strong>{trophies[id].name}</strong><small>{trophies[id].how}</small>
            </li>
          ))}
        </ul>
      </section>

      <AccountPanel />
      <TrainingData />

      <section className="settings">
        <h2>{set.title}</h2>
        <label>{t.home.language}<LanguagePicker /></label>
        <label className="switch"><input type="checkbox" checked={s.leftHanded} onChange={(e) => s.set({ leftHanded: e.target.checked })} /> {set.leftHanded}</label>
        <label className="switch"><input type="checkbox" checked={s.capo} onChange={(e) => s.set({ capo: e.target.checked })} /> {set.capo}</label>
        <HighwaySettingsPanel />
        <button data-needs="device" className="btn btn-line" onClick={() => setAudio(true)}>{set.input(s.input.name)}</button>
        <label>{set.goal}
          <select value={s.goal} onChange={(e) => s.set({ goal: +e.target.value })}>{[5, 10, 15, 20, 30, 45, 60].map((m) => <option key={m} value={m}>{set.minutes(m)}</option>)}</select>
        </label>
        <p data-needs="device">{set.backup}</p>
        <div className="row">
          <button data-needs="device" className="btn btn-line" onClick={download}>{set.download}</button>
          <button data-needs="device" className="btn btn-line" onClick={() => file.current?.click()}>{set.restore}</button>
          <button data-needs="device" className="link danger" onClick={() => setAsk({ title: set.eraseAsk.title, text: account ? set.eraseAsk.account : set.eraseAsk.here, yes: set.erase, act: () => void clearHere().then(() => { location.hash = '' }) })}>{set.erase}</button>
        </div>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { void load(e.target.files?.[0]); e.target.value = '' }} />
        {msg && <p role="status">{msg}</p>}
        <p className="muted">Riffada {APP_VERSION}. {set.license} <a href={SOURCE_URL} target="_blank" rel="noreferrer">{set.source}</a></p>
        {ask && <Confirm ask={ask} onClose={() => setAsk(null)} />}
        {audio && <InputSheet onClose={() => setAudio(false)} />}
      </section>
    </div>
  )
}

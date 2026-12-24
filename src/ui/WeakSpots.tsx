import { useEffect, useState } from 'react'
import { accountSkills, useAccount } from '../account/account'
import { t } from '../i18n'
import * as say from '../i18n/say'
import { practiceRoute, weakSpots, recentRate, type Skill } from '../log/events'
import { log } from '../log/log'
import { href } from '../router'
import * as content from './content'

function useSkills() {
  const [all, setAll] = useState<Skill[] | null>(null)
  const account = useAccount((s) => s.name)
  useEffect(() => {
    let alive = true
    // First what is here. With an account, the server completes it with what was played on the other devices.
    const show = (h: Skill[] | null) => alive && h && setAll(h)
    void log.skills().then(show).then(() => (account && alive ? accountSkills().then(show) : undefined))
    return () => {
      alive = false
    }
  }, [account])
  return all
}

const skillName = (h: Skill) => {
  const rest = h.k.slice(h.k.indexOf(':') + 1)
  const p = t.practice.weak
  if (h.k.startsWith('chord:')) return p.chord(say.chord(rest), say.spokenChord(rest))
  if (h.k.startsWith('change:')) {
    const [from, to] = rest.split('>')
    return p.change(say.chord(from), say.chord(to))
  }
  if (h.k.startsWith('note:')) return p.note(rest.split('/')[1], t.music.string(Number(rest[0])))
  return content.theoryLesson(rest.split('#')[0])?.title ?? rest
}
/** The most useful detail: what rings instead, or whether it is a matter of timing. */
function why(h: Skill): string {
  const p = t.practice.weak
  const [heardAs, times] = Object.entries(h.heard).sort((a, b) => b[1] - a[1])[0] ?? []
  if (heardAs && times! >= 3) return p.soundsLike(say.chord(heardAs))
  const { late = 0, early = 0, silence = 0, partial = 0 } = h.reasons
  const worst = Math.max(late, early, silence, partial)
  if (worst < 3) return p.tries(h.n)
  if (worst === partial) return p.partial
  return worst === silence ? p.silence : worst === late ? p.late : p.early
}

/** Where the person slips the most, with a shortcut to practice it. Hidden while there is not enough to go by. */
export function WeakSpots({ title = t.practice.weak.title, max = 6 }: { title?: string; max?: number }) {
  const all = useSkills()
  if (!all) return null
  const list = [...weakSpots(all, 'chord'), ...weakSpots(all, 'change'), ...weakSpots(all, 'note', 5), ...weakSpots(all, 'theory', 5, 0.7)].sort((a, b) => recentRate(a) - recentRate(b)).slice(0, max)
  if (!list.length) return null
  return (
    <section>
      <h2>{title}</h2>
      <p className="muted">{t.practice.weak.about}</p>
      <div className="weak">
        {list.map((h) => {
          const to = practiceRoute(h.k)
          return to && <a key={h.k} href={href(...to)}><b>{Math.round(recentRate(h) * 100)}%</b><strong>{skillName(h)}</strong><small>{t.practice.weak.practice(why(h))}</small></a>
        })}
      </div>
    </section>
  )
}

/** What is stored, with a way out for analysis. */
export function TrainingData() {
  const account = useAccount((s) => s.name)
  const p = t.practice.data
  const [total, setTotal] = useState<number | null>(null)
  useEffect(() => void log.total().then(setTotal), [])
  const download = async () => {
    const url = URL.createObjectURL(await log.export())
    Object.assign(document.createElement('a'), { href: url, download: `practice-${new Date().toISOString().slice(0, 10)}.jsonl` }).click()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
  }
  return (
    <>
      <WeakSpots />
      <section className="settings">
        <h2>{p.title}</h2>
        <p>{p.about} {account ? p.withAccount : p.noAccount}</p>
        {total !== null && <p className="muted">{p.records(total, say.number(total))}</p>}
        <button data-needs="device" className="btn btn-line" disabled={!total} onClick={() => void download()}>{p.download}</button>
      </section>
    </>
  )
}

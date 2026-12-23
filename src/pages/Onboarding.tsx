import { useState } from 'react'
import { STAGES } from '../data/curriculum'
import { t } from '../i18n'
import { useStore } from '../state/store'
import * as content from '../ui/content'
import { Icon } from '../ui/Icon'
import { Patch } from '../ui/Patch'

/** First visit, right after the entry: the person marks what they already know and the tour starts from there. */
export function Onboarding() {
  const begin = useStore((s) => s.begin)
  const [known, setKnown] = useState<string[]>([])
  const flip = (id: string) => setKnown((k) => (k.includes(id) ? k.filter((x) => x !== id) : [...k, id]))
  const x = t.home.onboarding
  return (
    <div className="page intro-pick">
      <header className="page-head with-icon">
        <Icon name="vest" size={120} playOnMount />
        <div>
          <h1>{x.title}</h1>
          <p>{x.text}</p>
        </div>
      </header>
      {STAGES.map((s) => {
        const ids = s.lessons.map((l) => l.id)
        const all = ids.every((i) => known.includes(i))
        return (
          <section key={s.id}>
            <h2>{t.lessons[s.id].name}</h2>
            <button className="link" onClick={() => setKnown((k) => (all ? k.filter((x) => !ids.includes(x)) : [...new Set([...k, ...ids])]))}>{all ? x.none : x.all}</button>
            <div className="pick-grid">
              {s.lessons.map((l) => {
                const on = known.includes(l.id)
                return (
                  <button key={l.id} aria-pressed={on} onClick={() => flip(l.id)}>
                    <Patch icon={l.icon} shape={l.patch} color={s.color} state={on ? 'done' : 'future'} size={84} />
                    <span>{content.lesson(l.id).title}</span>
                  </button>
                )
              })}
            </div>
          </section>
        )
      })}
      <footer className="intro-go">
        <button className="btn btn-big" onClick={() => begin(known)}>{x.begin(known.length)}</button>
      </footer>
    </div>
  )
}

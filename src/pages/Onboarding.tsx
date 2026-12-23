import { useMemo, useState } from 'react'
import { STAGES } from '../data/curriculum'
import { useStore } from '../state/store'
import { chordMarks, Guitar3D } from '../ui/Guitar3D'
import { Icon } from '../ui/Icon'
import { Patch } from '../ui/Patch'

/** Primeira visita: a pessoa marca o que já sabe e o roadmap começa dali. */
export function Onboarding() {
  const begin = useStore((s) => s.begin)
  const [known, setKnown] = useState<string[]>([])
  const [step, setStep] = useState(0)
  const marks = useMemo(() => chordMarks('Em'), [])
  const flip = (id: string) => setKnown((k) => (k.includes(id) ? k.filter((x) => x !== id) : [...k, id]))
  if (step === 0)
    return (
      <div className="intro">
        <div className="intro-guitar"><Guitar3D marks={marks} spot="capa" guides={false} label="Guitarra vermelha em V, com o acorde Mi menor marcado" /></div>
        <div className="intro-text">
          <h1>Da garagem ao festival</h1>
          <p>Um roadmap de guitarra para rock e metal. Cada coisa que você aprende vira um patch no seu colete.</p>
          <p>Passe o dedo nas cordas. Ela já está ligada.</p>
          <button className="btn btn-big" onClick={() => setStep(1)}>Montar meu roadmap</button>
        </div>
      </div>
    )
  return (
    <div className="page intro-pick">
      <header className="page-head with-icon">
        <Icon name="colete" size={120} playOnMount />
        <div>
          <h1>O que você já toca?</h1>
          <p>Marque o que já sai sem pensar. Na dúvida, deixe em branco: dá para mudar depois, em cada lição.</p>
        </div>
      </header>
      {STAGES.map((s) => {
        const ids = s.lessons.map((l) => l.id)
        const all = ids.every((i) => known.includes(i))
        return (
          <section key={s.id}>
            <h2>{s.nome}</h2>
            <button className="link" onClick={() => setKnown((k) => (all ? k.filter((x) => !ids.includes(x)) : [...new Set([...k, ...ids])]))}>{all ? 'Desmarcar todas' : 'Já sei todas'}</button>
            <div className="pick-grid">
              {s.lessons.map((l) => {
                const on = known.includes(l.id)
                return (
                  <button key={l.id} aria-pressed={on} onClick={() => flip(l.id)}>
                    <Patch icon={l.icon} shape={l.patch} color={s.cor} state={on ? 'feita' : 'futura'} size={84} />
                    <span>{l.titulo}</span>
                  </button>
                )
              })}
            </div>
          </section>
        )
      })}
      <footer className="intro-go">
        <button className="btn btn-big" onClick={() => begin(known)}>{known.length ? `Começar com ${known.length} ${known.length === 1 ? 'patch' : 'patches'}` : 'Começar do zero'}</button>
      </footer>
    </div>
  )
}

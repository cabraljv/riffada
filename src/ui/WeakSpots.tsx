import { useEffect, useState } from 'react'
import { accountSkills, useAccount } from '../account/account'
import { theoryById } from '../data/theory'
import { practiceRoute, weakSpots, recentRate, type Skill } from '../log/events'
import { log } from '../log/log'
import { spokenChord } from '../music/theory'
import { href } from '../router'

function useSkills() {
  const [all, setAll] = useState<Skill[] | null>(null)
  const skillName = useAccount((s) => s.name)
  useEffect(() => {
    let alive = true
    // Primeiro o que está aqui. Com conta, o servidor completa com o que foi tocado nos outros aparelhos.
    const show = (h: Skill[] | null) => alive && h && setAll(h)
    void log.skills().then(show).then(() => (skillName && alive ? accountSkills().then(show) : undefined))
    return () => {
      alive = false
    }
  }, [skillName])
  return all
}

const skillName = (h: Skill) => {
  const rest = h.k.slice(h.k.indexOf(':') + 1)
  if (h.k.startsWith('chord:')) return `${rest}, ${spokenChord(rest)}`
  if (h.k.startsWith('change:')) return `Troca de ${rest.replace('>', ' para ')}`
  if (h.k.startsWith('note:')) return `${rest.split('/')[1]} na ${rest[0]}ª corda`
  return theoryById(rest.split('#')[0])?.title ?? rest
}
/** O detalhe mais útil: o que soa no lugar, ou se é questão de tempo. */
function why(h: Skill): string {
  const [heardAs, times] = Object.entries(h.heard).sort((a, b) => b[1] - a[1])[0] ?? []
  if (heardAs && times! >= 3) return `Costuma soar ${heardAs}`
  const { late = 0, early = 0, silence = 0, partial = 0 } = h.reasons
  const worst = Math.max(late, early, silence, partial)
  if (worst < 3) return `${h.n} tentativas`
  if (worst === partial) return 'Costuma falhar uma corda'
  return worst === silence ? 'Muitas vezes não soa' : worst === late ? 'Costuma atrasar' : 'Costuma adiantar'
}

/** Onde a pessoa mais erra, com atalho para treinar. Some enquanto não há amostra. */
export function WeakSpots({ title = 'Onde você mais erra', max = 6 }: { title?: string; max?: number }) {
  const all = useSkills()
  if (!all) return null
  const list = [...weakSpots(all, 'chord'), ...weakSpots(all, 'change'), ...weakSpots(all, 'note', 5), ...weakSpots(all, 'theory', 5, 0.7)].sort((a, b) => recentRate(a) - recentRate(b)).slice(0, max)
  if (!list.length) return null
  return (
    <section>
      <h2>{title}</h2>
      <p className="muted">Só conta o que o app ouviu ou corrigiu. O número é o acerto nas últimas vezes.</p>
      <div className="weak">
        {list.map((h) => {
          const to = practiceRoute(h.k)
          return to && <a key={h.k} href={href(...to)}><b>{Math.round(recentRate(h) * 100)}%</b><strong>{skillName(h)}</strong><small>{why(h)}. Treinar agora</small></a>
        })}
      </div>
    </section>
  )
}

/** O que está guardado, com saída para análise. */
export function TrainingData() {
  const skillName = useAccount((s) => s.name)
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
        <h2>Dados de treino</h2>
        <p>O app anota cada nota certa ou errada, o tempo, o acorde e a sessão para mostrar onde melhorar. {skillName ? 'Vai para a sua conta no servidor e fica aqui também.' : 'Sem conta, tudo fica só neste navegador.'}</p>
        {total !== null && <p className="muted">{total.toLocaleString('pt-BR')} {total === 1 ? 'registro guardado' : 'registros guardados'}.</p>}
        <button data-precisa="device" className="btn btn-line" disabled={!total} onClick={() => void download()}>Baixar registros</button>
      </section>
    </>
  )
}

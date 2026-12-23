import { useEffect, useState } from 'react'
import { habilidadesDaConta, useConta } from '../conta/conta'
import { theoryById } from '../data/teoria'
import { destino, fracos, recente, type Habilidade } from '../log/eventos'
import { log } from '../log/log'
import { spokenChord } from '../music/theory'
import { href } from '../router'

function useHabilidades() {
  const [all, setAll] = useState<Habilidade[] | null>(null)
  const nome = useConta((s) => s.nome)
  useEffect(() => {
    let vivo = true
    // Primeiro o que está aqui. Com conta, o servidor completa com o que foi tocado nos outros aparelhos.
    const mostra = (h: Habilidade[] | null) => vivo && h && setAll(h)
    void log.habilidades().then(mostra).then(() => (nome && vivo ? habilidadesDaConta().then(mostra) : undefined))
    return () => {
      vivo = false
    }
  }, [nome])
  return all
}

const nome = (h: Habilidade) => {
  const resto = h.k.slice(h.k.indexOf(':') + 1)
  if (h.k.startsWith('acorde:')) return `${resto}, ${spokenChord(resto)}`
  if (h.k.startsWith('troca:')) return `Troca de ${resto.replace('>', ' para ')}`
  if (h.k.startsWith('nota:')) return `${resto.split('/')[1]} na ${resto[0]}ª corda`
  return theoryById(resto.split('#')[0])?.titulo ?? resto
}
/** O detalhe mais útil: o que soa no lugar, ou se é questão de tempo. */
function porque(h: Habilidade): string {
  const [soou, vezes] = Object.entries(h.soou).sort((a, b) => b[1] - a[1])[0] ?? []
  if (soou && vezes! >= 3) return `Costuma soar ${soou}`
  const { atrasado = 0, adiantado = 0, silencio = 0, parcial = 0 } = h.motivos
  const pior = Math.max(atrasado, adiantado, silencio, parcial)
  if (pior < 3) return `${h.n} tentativas`
  if (pior === parcial) return 'Costuma falhar uma corda'
  return pior === silencio ? 'Muitas vezes não soa' : pior === atrasado ? 'Costuma atrasar' : 'Costuma adiantar'
}

/** Onde a pessoa mais erra, com atalho para treinar. Some enquanto não há amostra. */
export function PontosFracos({ titulo = 'Onde você mais erra', max = 6 }: { titulo?: string; max?: number }) {
  const all = useHabilidades()
  if (!all) return null
  const lista = [...fracos(all, 'acorde'), ...fracos(all, 'troca'), ...fracos(all, 'nota', 5), ...fracos(all, 'teoria', 5, 0.7)].sort((a, b) => recente(a) - recente(b)).slice(0, max)
  if (!lista.length) return null
  return (
    <section>
      <h2>{titulo}</h2>
      <p className="muted">Só conta o que o app ouviu ou corrigiu. O número é o acerto nas últimas vezes.</p>
      <div className="weak">
        {lista.map((h) => {
          const para = destino(h.k)
          return para && <a key={h.k} href={href(...para)}><b>{Math.round(recente(h) * 100)}%</b><strong>{nome(h)}</strong><small>{porque(h)}. Treinar agora</small></a>
        })}
      </div>
    </section>
  )
}

/** O que está guardado, com saída para análise. */
export function DadosDeTreino() {
  const nome = useConta((s) => s.nome)
  const [total, setTotal] = useState<number | null>(null)
  useEffect(() => void log.total().then(setTotal), [])
  const baixar = async () => {
    const url = URL.createObjectURL(await log.exportar())
    Object.assign(document.createElement('a'), { href: url, download: `treino-${new Date().toISOString().slice(0, 10)}.jsonl` }).click()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
  }
  return (
    <>
      <PontosFracos />
      <section className="settings">
        <h2>Dados de treino</h2>
        <p>O app anota cada nota certa ou errada, o tempo, o acorde e a sessão para mostrar onde melhorar. {nome ? 'Vai para a sua conta no servidor e fica aqui também.' : 'Sem conta, tudo fica só neste navegador.'}</p>
        {total !== null && <p className="muted">{total.toLocaleString('pt-BR')} {total === 1 ? 'registro guardado' : 'registros guardados'}.</p>}
        <button data-precisa="aparelho" className="btn btn-line" disabled={!total} onClick={() => void baixar()}>Baixar registros</button>
      </section>
    </>
  )
}

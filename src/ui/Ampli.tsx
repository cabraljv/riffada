import { useEffect, useState } from 'react'
import { retorno } from '../audio/retorno'
import { PEDAIS, pedaleiraDe, PEDALEIRAS } from '../data/pedaleiras'
import { useStore } from '../state/store'
import type { Ajuste, Pedais, Pedal, Timbre, Tone } from '../tipos/som'
import { Glyph } from './Glyph'
import { Sheet } from './Sheet'
import { podeRetornar } from './useRetorno'

const NOME: Record<Tone | 'direto', string> = { limpo: 'Limpo', crunch: 'Crunch', metal: 'Metal', direto: 'Sem efeito' }
const TIMBRES: [Timbre, string][] = [['auto', 'Da música'], ['limpo', NOME.limpo], ['crunch', NOME.crunch], ['metal', NOME.metal], ['direto', NOME.direto]]
const SOBRE: Record<Timbre, string> = {
  auto: 'O app troca o som junto com a música.',
  limpo: 'Para dedilhado, balada e acorde aberto.',
  crunch: 'Um pouco de sujeira: rock clássico e punk.',
  metal: 'Muita distorção e grave firme.',
  direto: 'Para quando a sua pedaleira já manda o som pronto.',
}

const ler = () => ({ atraso: retorno.atraso, timbre: retorno.timbre, erro: retorno.erro })
/** Isto muda fora do React: confere de vez em quando. */
function useAgora() {
  const [agora, setAgora] = useState(ler)
  useEffect(() => {
    const id = setInterval(() => setAgora((a) => {
      const b = ler()
      return a.atraso === b.atraso && a.timbre === b.timbre && a.erro === b.erro ? a : b
    }), 500)
    return () => clearInterval(id)
  }, [])
  return agora
}

/** Os pedais em ordem, cada um com o seu botão de quanto. */
function Pedaleira({ pedais, muda }: { pedais: Pedais; muda: (p: Pedais) => void }) {
  const pisa = (id: Pedal) => {
    const { [id]: ligado, ...resto } = pedais
    muda(ligado === undefined ? { ...pedais, [id]: 0.5 } : resto)
  }
  return (
    <div className="pedais" role="group" aria-label="Pedais">
      {PEDAIS.map(({ id, nome, sobre }) => {
        const quanto = pedais[id]
        return (
          <div key={id} className="pedal">
            <button aria-pressed={quanto !== undefined} onClick={() => pisa(id)}><strong>{nome}</strong><small>{sobre}</small></button>
            <input type="range" min={0} max={1} step={0.05} value={quanto ?? 0.5} disabled={quanto === undefined} aria-label={`Quanto de ${nome}`} onChange={(e) => muda({ ...pedais, [id]: +e.target.value })} />
          </div>
        )
      })}
    </div>
  )
}

/** O som da guitarra no fone do computador: liga, escolhe o timbre e o volume. `pedaleira` mostra também os pedais e os sons prontos. */
export function Ampli({ pedaleira = false }: { pedaleira?: boolean }) {
  const ajuste = useStore((s) => s.retorno)
  const { ligado, timbre, volume, pedais = {} } = ajuste
  const pode = useStore(podeRetornar)
  const set = useStore((s) => s.set)
  const agora = useAgora()
  const muda = (p: Partial<Ajuste>) => set({ retorno: { ...ajuste, ...p } })
  const pronta = pedaleiraDe(timbre, pedais)
  return (
    <div className={pedaleira ? 'ampli ampli-largo' : 'ampli'}>
      <label className="switch"><input type="checkbox" checked={ligado && pode} disabled={!pode} onChange={(e) => muda({ ligado: e.target.checked })} /> Ouvir minha guitarra no fone do computador</label>
      {!pode ? <p className="muted">Escolha a pedaleira ou a placa na entrada e marque que a guitarra chega por cabo. No microfone daria microfonia.</p> : ligado && (
        <>
          {pedaleira && (
            <>
              <h3>Pedaleiras prontas</h3>
              <div className="prontas" role="group" aria-label="Pedaleiras prontas">
                {PEDALEIRAS.map((p) => <button key={p.nome} aria-pressed={p === pronta} onClick={() => muda({ timbre: p.timbre, pedais: p.pedais })}>{p.nome}</button>)}
              </div>
              <p className="muted">{pronta?.sobre ?? 'Escolha uma ou monte a sua embaixo.'}</p>
              <h3>Amplificador</h3>
            </>
          )}
          <div className="segmented" role="radiogroup" aria-label="Amplificador">
            {TIMBRES.map(([t, nome]) => <button key={t} role="radio" aria-checked={timbre === t} onClick={() => muda({ timbre: t })}>{nome}</button>)}
          </div>
          <p className="muted">{SOBRE[timbre]}{timbre === 'auto' && ` Agora: ${NOME[agora.timbre]}.`}</p>
          {pedaleira && (
            <>
              <h3>Pedais</h3>
              <Pedaleira pedais={pedais} muda={(p) => muda({ pedais: p })} />
              <button className="link" disabled={!Object.keys(pedais).length} onClick={() => muda({ pedais: {} })}>Desligar todos os pedais</button>
            </>
          )}
          <label>Volume da guitarra<input type="range" min={0} max={1.5} step={0.05} value={volume} onChange={(e) => muda({ volume: +e.target.value })} /></label>
          {agora.erro && <p className="error" role="alert">{agora.erro}</p>}
          {agora.atraso !== null && <p className="muted">Atraso aproximado: {agora.atraso} ms.{agora.atraso > 30 && ' Dá para sentir. Fone com fio e outros programas de áudio fechados ajudam.'}</p>}
        </>
      )}
    </div>
  )
}

/** O som em poucas palavras: a pedaleira pronta ou o amplificador e quantos pedais. */
function resumo(real: Tone | 'direto', timbre: Timbre, pedais: Pedais = {}) {
  const n = Object.keys(pedais).length
  return pedaleiraDe(timbre, pedais)?.nome ?? `${NOME[real]}${n ? ` + ${n} ${n === 1 ? 'pedal' : 'pedais'}` : ''}`
}

/** Mostra o som que está valendo e abre os ajustes. */
export function BotaoAmpli() {
  const { ligado, timbre, pedais } = useStore((s) => s.retorno)
  const pode = useStore(podeRetornar)
  const nome = resumo(useAgora().timbre, timbre, pedais)
  const [open, setOpen] = useState(false)
  if (!pode) return null
  return (
    <>
      <button className="input-button" onClick={() => setOpen(true)} aria-label={ligado ? `Som no fone: ${nome}. Trocar` : 'Ouvir a guitarra no fone'}>
        <Glyph name="som" size={20} />
        <span>{ligado ? `Fone: ${nome}` : 'Som no fone'}</span>
      </button>
      {open && <Sheet onClose={() => setOpen(false)} label="Som da guitarra"><div className="input-sheet"><h2>Som da guitarra</h2><Ampli pedaleira /><button className="btn" onClick={() => setOpen(false)}>Pronto</button></div></Sheet>}
    </>
  )
}

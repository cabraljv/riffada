import { useEffect, useState } from 'react'
import { retorno, type Timbre } from '../audio/retorno'
import type { Tone } from '../music/chart'
import { useStore } from '../state/store'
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
  direto: 'Para quando a pedaleira já manda o som pronto.',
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

/** O som da guitarra no fone do computador: liga, escolhe o timbre e o volume. */
export function Ampli() {
  const { ligado, timbre, volume } = useStore((s) => s.retorno)
  const pode = useStore(podeRetornar)
  const set = useStore((s) => s.set)
  const agora = useAgora()
  const muda = (p: Partial<{ ligado: boolean; timbre: Timbre; volume: number }>) => set({ retorno: { ligado, timbre, volume, ...p } })
  return (
    <div className="ampli">
      <label className="switch"><input type="checkbox" checked={ligado && pode} disabled={!pode} onChange={(e) => muda({ ligado: e.target.checked })} /> Ouvir minha guitarra no fone do computador</label>
      {!pode ? <p className="muted">Escolha a pedaleira ou a placa na entrada e marque que a guitarra chega por cabo. No microfone daria microfonia.</p> : ligado && (
        <>
          <div className="segmented" role="radiogroup" aria-label="Som da guitarra">
            {TIMBRES.map(([t, nome]) => <button key={t} role="radio" aria-checked={timbre === t} onClick={() => muda({ timbre: t })}>{nome}</button>)}
          </div>
          <p className="muted">{SOBRE[timbre]}{timbre === 'auto' && ` Agora: ${NOME[agora.timbre]}.`}</p>
          <label>Volume da guitarra<input type="range" min={0} max={1.5} step={0.05} value={volume} onChange={(e) => muda({ volume: +e.target.value })} /></label>
          {agora.erro && <p className="error" role="alert">{agora.erro}</p>}
          {agora.atraso !== null && <p className="muted">Atraso aproximado: {agora.atraso} ms.{agora.atraso > 30 && ' Dá para sentir. Fone com fio e outros programas de áudio fechados ajudam.'}</p>}
        </>
      )}
    </div>
  )
}

/** Mostra o som que está valendo e abre os ajustes. */
export function BotaoAmpli() {
  const ligado = useStore((s) => s.retorno.ligado)
  const pode = useStore(podeRetornar)
  const { timbre } = useAgora()
  const [open, setOpen] = useState(false)
  if (!pode) return null
  return (
    <>
      <button className="input-button" onClick={() => setOpen(true)} aria-label={ligado ? `Som no fone: ${NOME[timbre]}. Trocar` : 'Ouvir a guitarra no fone'}>
        <Glyph name="som" size={20} />
        <span>{ligado ? `Fone: ${NOME[timbre]}` : 'Som no fone'}</span>
      </button>
      {open && <Sheet onClose={() => setOpen(false)} label="Som da guitarra"><div className="input-sheet"><h2>Som da guitarra</h2><Ampli /><button className="btn" onClick={() => setOpen(false)}>Pronto</button></div></Sheet>}
    </>
  )
}

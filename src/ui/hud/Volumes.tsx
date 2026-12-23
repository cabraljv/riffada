import { useEffect, useRef, useState } from 'react'
import { EMPTY } from '../../state/progress'
import { useStore } from '../../state/store'
import type { Volumes } from '../../tipos/som'
import { Glyph } from '../Glyph'
import { podeRetornar } from '../useRetorno'

function Volume({ nome, valor, muda, desligado }: { nome: string; valor: number; muda: (v: number) => void; desligado?: boolean }) {
  return (
    <label className={desligado ? 'desligado' : ''}>
      <span>{nome}{desligado && <small> não está tocando</small>}</span>
      {/* Solto o controle, a barra de espaço volta a ser da música. */}
      <input type="range" min={0} max={1.5} step={0.05} value={valor} onChange={(e) => muda(+e.target.value)} onPointerUp={(e) => e.currentTarget.blur()} />
      <output>{Math.round(valor * 100)}%</output>
    </label>
  )
}

/** Volume de cada som, separado. Abre por cima da barra, sem cobrir a pista, para ajustar tocando. */
export function BotaoVolumes({ gravacao, guia, bateria, clique }: { /** Se cada som está ligado; sem gravação nesta música, não vem. */ gravacao?: boolean; guia: boolean; bateria: boolean; clique: boolean }) {
  const [open, setOpen] = useState(false)
  const caixa = useRef<HTMLDivElement>(null)
  const volumes = useStore((s) => s.volumes)
  const retorno = useStore((s) => s.retorno)
  const noFone = useStore(podeRetornar) && retorno.ligado
  const set = useStore((s) => s.set)
  const muda = (k: keyof Volumes) => (v: number) => set({ volumes: { ...volumes, [k]: v } })
  useEffect(() => {
    if (!open) return
    const fora = (e: PointerEvent) => !caixa.current?.contains(e.target as Node) && setOpen(false)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    addEventListener('pointerdown', fora)
    addEventListener('keydown', esc)
    return () => {
      removeEventListener('pointerdown', fora)
      removeEventListener('keydown', esc)
    }
  }, [open])
  return (
    <div className="volumes" ref={caixa}>
      <button className="round" onClick={() => setOpen(!open)} aria-expanded={open} title="Volumes" aria-label="Volumes"><Glyph name="som" /></button>
      {open && (
        <div className="volumes-painel" role="group" aria-label="Volume de cada som">
          {gravacao !== undefined && <Volume nome="Gravação" valor={volumes.gravacao} muda={muda('gravacao')} desligado={!gravacao} />}
          <Volume nome="Guitarra-guia" valor={volumes.guia} muda={muda('guia')} desligado={!guia} />
          <Volume nome="Bateria" valor={volumes.bateria} muda={muda('bateria')} desligado={!bateria} />
          <Volume nome="Metrônomo" valor={volumes.clique} muda={muda('clique')} desligado={!clique} />
          {noFone && <Volume nome="Minha guitarra" valor={retorno.volume} muda={(volume) => set({ retorno: { ...retorno, volume } })} />}
          <button className="link" onClick={() => set({ volumes: EMPTY.volumes })}>Voltar ao normal</button>
        </div>
      )}
    </div>
  )
}

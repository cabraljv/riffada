import { useEffect, useRef, type ReactNode } from 'react'
import { Glyph } from './Glyph'
import { useLatest } from './hooks'

/** Janela modal: sobe de baixo no celular, fica no centro no computador. */
export function Sheet({ children, onClose, label }: { children: ReactNode; onClose: () => void; label: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  const close = useLatest(onClose)
  useEffect(() => {
    const d = ref.current!
    if (!d.open) d.showModal()
    const f = () => close.current()
    d.addEventListener('close', f)
    return () => d.removeEventListener('close', f)
  }, [close])
  return (
    <dialog ref={ref} className="sheet" aria-label={label} onClick={(e) => e.target === e.currentTarget && ref.current?.close()}>
      <div className="sheet-body">
        <button className="round sheet-close" onClick={() => ref.current?.close()} aria-label="Fechar"><Glyph name="fechar" /></button>
        {children}
      </div>
    </dialog>
  )
}

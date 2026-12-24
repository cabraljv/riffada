import { useEffect, useRef, type ReactNode } from 'react'
import { t } from '../i18n'
import { Glyph } from './Glyph'
import { useLatest } from './hooks'

/** Modal window: it comes up from the bottom on a phone and sits in the center on a computer. */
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
        <button className="round sheet-close" onClick={() => ref.current?.close()} aria-label={t.common.close}><Glyph name="close" /></button>
        {children}
      </div>
    </dialog>
  )
}

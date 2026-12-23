import type { ImportedSong } from '../state/progress'

/** Favorito que lê a cifra aberta no Cifra Club e abre aqui, já preenchida. */
export const bookmarklet = () => {
  const app = JSON.stringify(location.href.split('#')[0])
  return `javascript:(()=>{const p=document.querySelector('pre');if(!p)return alert('Abra a página de uma cifra primeiro.');const v=n=>{const e=[...document.querySelectorAll('p')].find(e=>e.textContent.trim()===n);return e?e.parentElement.parentElement.textContent.replace(n,'').trim():''};const t=document.title.split(' - ');const x='Tom: '+v('Tom')+'\\nCapotraste: '+v('Capotraste')+'\\n\\n'+p.textContent;open(${app}+'#/musicas/nova/'+encodeURIComponent(JSON.stringify({t:t[0],a:t[1],x})))})()`
}
export function readShared(raw?: string): Partial<ImportedSong> {
  if (!raw) return {}
  try {
    const d = JSON.parse(raw) as Record<string, unknown>
    const text = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '')
    return { titulo: text(d.t, 120), artista: text(d.a, 120), texto: text(d.x, 200_000) }
  } catch {
    return {}
  }
}

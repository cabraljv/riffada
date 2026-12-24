import type { ImportedSong } from '../types/save'

/**
 * Bookmark that reads the chord sheet open on Cifra Club and opens it here, already filled in. The page is in
 * Portuguese, so the labels it looks for are too.
 */
export const bookmarklet = (warning: string) => {
  const app = JSON.stringify(location.href.split('#')[0])
  return `javascript:(()=>{const p=document.querySelector('pre');if(!p)return alert(${JSON.stringify(warning)});const v=n=>{const e=[...document.querySelectorAll('p')].find(e=>e.textContent.trim()===n);return e?e.parentElement.parentElement.textContent.replace(n,'').trim():''};const t=document.title.split(' - ');const x='Tom: '+v('Tom')+'\\nCapotraste: '+v('Capotraste')+'\\n\\n'+p.textContent;open(${app}+'#/songs/new/'+encodeURIComponent(JSON.stringify({t:t[0],a:t[1],x})))})()`
}
export function readShared(raw?: string): Partial<ImportedSong> {
  if (!raw) return {}
  try {
    const d = JSON.parse(raw) as Record<string, unknown>
    const text = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '')
    return { title: text(d.t, 120), artist: text(d.a, 120), text: text(d.x, 200_000) }
  } catch {
    return {}
  }
}

import { useEffect, useMemo, useRef, useState } from 'react'
import { log } from '../../log/log'
import { STRUMS } from '../../music/chart'
import { parseSheet } from '../../music/cifra'
import { bookmarklet, readShared } from '../../music/cifraclub'
import { arrange } from '../../music/simplify'
import { go, href, useRoute } from '../../router'
import type { ImportedSong } from '../../state/progress'
import { useStore } from '../../state/store'
import { Glyph } from '../../ui/Glyph'
import { ChordStrip } from './partes'

const SAMPLE = `[Intro] Am  F  C  G

[Verso]
Am              F
Escreva a letra aqui embaixo
C               G
e os acordes na linha de cima

[Solo]
e|-----------------|
B|-----5-8-5-------|
G|-5-7-------7-5---|
D|---------------7-|
A|-----------------|
E|-----------------|`

function CifraClub({ busca, onPaste }: { busca: string; onPaste: (t: string) => void }) {
  const link = useRef<HTMLAnchorElement>(null)
  const [msg, setMsg] = useState('')
  // O React bloqueia endereços javascript:, então o favorito é escrito direto no elemento.
  useEffect(() => link.current?.setAttribute('href', bookmarklet()), [])
  const paste = async () => {
    try {
      const t = await navigator.clipboard.readText()
      if (t.trim()) onPaste(t)
      else setMsg('Não há nada copiado ainda.')
    } catch {
      setMsg('O navegador não deixou ler a área de transferência. Clique na caixa e cole com Ctrl+V.')
    }
  }
  return (
    <section className="cifraclub">
      <h2>Do Cifra Club para cá</h2>
      <ol>
        <li><span>Ache a música.</span> <a className="btn btn-line" target="_blank" rel="noreferrer" href={`https://www.cifraclub.com.br/?q=${encodeURIComponent(busca)}`}>Procurar no Cifra Club</a></li>
        <li><span>Selecione a cifra, copie e volte.</span> <button type="button" data-precisa="aparelho" className="btn btn-line" onClick={() => void paste()}>Colar o que copiei</button></li>
      </ol>
      {msg && <p role="status">{msg}</p>}
      <p className="only-mouse" data-precisa="aparelho">No computador tem um atalho: arraste <a ref={link} className="chip" onClick={(e) => { e.preventDefault(); setMsg('Arraste este botão para a barra de favoritos. Depois é só clicar nele com a cifra aberta.') }}>Tocar no Guitar Tracker</a> para a barra de favoritos e clique nele com a cifra aberta.</p>
    </section>
  )
}

export function ImportSong({ id }: { id?: string }) {
  const shared = useRoute()[2]
  const old = useStore((s) => s.musicas.find((m) => m.id === id))
  const save = useStore((s) => s.saveSong)
  const known = Object.keys(useStore((s) => s.chords))
  const capo = useStore((s) => s.capo)
  const [f, setF] = useState<ImportedSong>(() => old ?? { id: crypto.randomUUID?.() ?? String(Date.now()), titulo: '', artista: '', texto: '', bpm: 90, batida: 'baixo4', tempos: 4, em: Date.now(), ...(id ? {} : readShared(shared)) })
  // A cifra que veio pelo favorito já está no formulário; tira ela do endereço.
  useEffect(() => {
    if (shared && !id) history.replaceState(null, '', href('musicas', 'nova'))
  }, [shared, id])
  const sheet = useMemo(() => parseSheet(f.texto), [f.texto])
  const easy = useMemo(() => arrange(sheet.chords, 'facil', { known, useCapo: capo, sheetCapo: sheet.capo }), [sheet, capo, known.join()]) // eslint-disable-line react-hooks/exhaustive-deps
  const ok = sheet.chords.length > 0 || sheet.tabs.length > 0
  const set = (p: Partial<ImportedSong>) => setF((x) => ({ ...x, ...p }))
  return (
    <div className="page page-import">
      <header className="tool-head">
        <a className="round" href={href('musicas')} aria-label="Voltar para as músicas"><Glyph name="voltar" /></a>
        <h1>{old ? 'Editar música' : 'Música nova'}</h1>
      </header>
      <form onSubmit={(e) => { e.preventDefault(); if (ok) { log.ev({ tipo: 'musica', acao: old ? 'editou' : 'adicionou', id: f.id, titulo: f.titulo, artista: f.artista, acordes: sheet.chords }); save({ ...f, titulo: f.titulo.trim() || 'Sem título' }); go('musicas', 'minha', f.id) } }}>
        <div className="fields">
          <label>Nome da música<input value={f.titulo} onChange={(e) => set({ titulo: e.target.value })} /></label>
          <label>Artista<input value={f.artista} onChange={(e) => set({ artista: e.target.value })} /></label>
        </div>
        {!old && <CifraClub busca={`${f.titulo} ${f.artista}`.trim()} onPaste={(texto) => set({ texto })} />}
        <label className="paste">Cifra ou tablatura
          <textarea rows={14} spellCheck={false} placeholder={SAMPLE} value={f.texto} onChange={(e) => set({ texto: e.target.value })} />
        </label>
        <div className="import-result" aria-live="polite">
          {!f.texto.trim() ? <p>Sem uma cifra à mão? <button type="button" className="link" onClick={() => set({ texto: SAMPLE, titulo: f.titulo || 'Exemplo' })}>Usar um exemplo</button></p>
          : !ok ? <p className="error">Não achei acordes nem tablatura nesse texto. Os acordes precisam ficar numa linha só deles, acima da letra.</p>
          : (
            <>
              <p>
                {sheet.chords.length > 0 && <>Achei {sheet.chords.length} {sheet.chords.length === 1 ? 'acorde' : 'acordes'}: {sheet.chords.join(', ')}. </>}
                {sheet.tabs.length > 0 && <>{sheet.tabs.length === 1 ? 'Achei 1 tablatura. ' : `Achei ${sheet.tabs.length} tablaturas. `}</>}
                {sheet.capo > 0 && <>Capotraste na casa {sheet.capo}. </>}
              </p>
              {sheet.chords.length > 0 && <><p>Na versão fácil você só precisa de:</p><ChordStrip shapes={easy.shapes} known={known} /></>}
            </>
          )}
        </div>
        <details className="more-fields">
          <summary>Andamento e batida</summary>
          <div className="fields">
            <label>Andamento (bpm)<input type="number" min={40} max={220} value={f.bpm} onChange={(e) => set({ bpm: +e.target.value })} onBlur={() => set({ bpm: Math.min(220, Math.max(40, f.bpm || 90)) })} /></label>
            <label>Batida
              <select value={f.batida} onChange={(e) => set({ batida: e.target.value })}>
                {Object.entries(STRUMS).filter(([, s]) => s.meter === 4).map(([k, s]) => <option key={k} value={k}>{s.nome}</option>)}
              </select>
            </label>
            <label>Duração de cada acorde
              <select value={f.tempos} onChange={(e) => set({ tempos: +e.target.value })}>
                <option value={2}>Meio compasso</option><option value={4}>Um compasso</option><option value={8}>Dois compassos</option>
              </select>
            </label>
          </div>
        </details>
        <button className="btn btn-big" disabled={!ok}>{old ? 'Salvar mudanças' : 'Salvar e abrir'}</button>
      </form>
    </div>
  )
}

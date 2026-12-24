import { useEffect, useMemo, useRef, useState } from 'react'
import { t } from '../../i18n'
import * as say from '../../i18n/say'
import { log } from '../../log/log'
import { STRUMS, type StrumId } from '../../music/chart'
import { parseSheet } from '../../music/sheet'
import { bookmarklet, readShared } from '../../music/cifraclub'
import { arrange } from '../../music/simplify'
import { go, href, useRoute } from '../../router'
import { useStore } from '../../state/store'
import type { ImportedSong } from '../../types/save'
import { Glyph } from '../../ui/Glyph'
import { ChordStrip } from './parts'

function CifraClub({ search, onPaste }: { search: string; onPaste: (text: string) => void }) {
  const p = t.songs.cifraClub
  const link = useRef<HTMLAnchorElement>(null)
  const [msg, setMsg] = useState('')
  // React blocks javascript: addresses, so the bookmark is written straight on the element.
  useEffect(() => link.current?.setAttribute('href', bookmarklet(p.openSheetFirst)), [p])
  const paste = async () => {
    try {
      const copied = await navigator.clipboard.readText()
      if (copied.trim()) onPaste(copied)
      else setMsg(p.nothingCopied)
    } catch {
      setMsg(p.clipboardBlocked)
    }
  }
  return (
    <section className="cifraclub">
      <h2>{p.title}</h2>
      <ol>
        <li><span>{p.find}</span> <a className="btn btn-line" target="_blank" rel="noreferrer" href={`https://www.cifraclub.com.br/?q=${encodeURIComponent(search)}`}>{p.search}</a></li>
        <li><span>{p.copy}</span> <button type="button" data-needs="device" className="btn btn-line" onClick={() => void paste()}>{p.paste}</button></li>
      </ol>
      {msg && <p role="status">{msg}</p>}
      <p className="only-mouse" data-needs="device">{p.shortcutBefore} <a ref={link} className="chip" onClick={(e) => { e.preventDefault(); setMsg(p.dragIt) }}>{p.shortcut}</a> {p.shortcutAfter}</p>
    </section>
  )
}

export function ImportSong({ id }: { id?: string }) {
  const shared = useRoute()[2]
  const old = useStore((s) => s.songs.find((m) => m.id === id))
  const save = useStore((s) => s.saveSong)
  const known = Object.keys(useStore((s) => s.chords))
  const capo = useStore((s) => s.capo)
  const [f, setF] = useState<ImportedSong>(() => old ?? { id: crypto.randomUUID?.() ?? String(Date.now()), title: '', artist: '', text: '', bpm: 90, strum: 'down4', beats: 4, at: Date.now(), ...(id ? {} : readShared(shared)) })
  // The sheet that came through the bookmark is already in the form; take it out of the address.
  useEffect(() => {
    if (shared && !id) history.replaceState(null, '', href('songs', 'new'))
  }, [shared, id])
  const sheet = useMemo(() => parseSheet(f.text), [f.text])
  const easy = useMemo(() => arrange(sheet.chords, 'easy', { known, useCapo: capo, sheetCapo: sheet.capo }), [sheet, capo, known.join()]) // eslint-disable-line react-hooks/exhaustive-deps
  const ok = sheet.chords.length > 0 || sheet.tabs.length > 0
  const set = (change: Partial<ImportedSong>) => setF((x) => ({ ...x, ...change }))
  const p = t.songs.add
  return (
    <div className="page page-import">
      <header className="tool-head">
        <a className="round" href={href('songs')} aria-label={t.songs.back}><Glyph name="back" /></a>
        <h1>{old ? p.editSong : p.newSong}</h1>
      </header>
      <form onSubmit={(e) => { e.preventDefault(); if (ok) { log.add({ type: 'song', action: old ? 'edited' : 'added', id: f.id, title: f.title, artist: f.artist, chords: sheet.chords }); save({ ...f, title: f.title.trim() || p.untitled }); go('songs', 'mine', f.id) } }}>
        <div className="fields">
          <label>{p.name}<input value={f.title} onChange={(e) => set({ title: e.target.value })} /></label>
          <label>{p.artist}<input value={f.artist} onChange={(e) => set({ artist: e.target.value })} /></label>
        </div>
        {!old && <CifraClub search={`${f.title} ${f.artist}`.trim()} onPaste={(text) => set({ text })} />}
        <label className="paste">{p.sheet}
          <textarea rows={14} spellCheck={false} placeholder={p.sample} value={f.text} onChange={(e) => set({ text: e.target.value })} />
        </label>
        <div className="import-result" aria-live="polite">
          {!f.text.trim() ? <p>{p.noSheet} <button type="button" className="link" onClick={() => set({ text: p.sample, title: f.title || p.sampleTitle })}>{p.useSample}</button></p>
          : !ok ? <p className="error">{p.nothingFound}</p>
          : (
            <>
              <p>
                {sheet.chords.length > 0 && `${p.foundChords(sheet.chords.map(say.chord))} `}
                {sheet.tabs.length > 0 && `${p.foundTabs(sheet.tabs.length)} `}
                {sheet.capo > 0 && `${p.capoAt(sheet.capo)} `}
              </p>
              {sheet.chords.length > 0 && <><p>{p.easyNeeds}</p><ChordStrip shapes={easy.shapes} known={known} /></>}
            </>
          )}
        </div>
        <details className="more-fields">
          <summary>{p.more}</summary>
          <div className="fields">
            <label>{p.tempo}<input type="number" min={40} max={220} value={f.bpm} onChange={(e) => set({ bpm: +e.target.value })} onBlur={() => set({ bpm: Math.min(220, Math.max(40, f.bpm || 90)) })} /></label>
            <label>{p.strum}
              <select value={f.strum} onChange={(e) => set({ strum: e.target.value })}>
                {Object.entries(STRUMS).filter(([, s]) => s.meter === 4).map(([k]) => <option key={k} value={k}>{t.music.strums[k as StrumId]}</option>)}
              </select>
            </label>
            <label>{p.chordLength}
              <select value={f.beats} onChange={(e) => set({ beats: +e.target.value })}>
                <option value={2}>{p.halfBar}</option><option value={4}>{p.oneBar}</option><option value={8}>{p.twoBars}</option>
              </select>
            </label>
          </div>
        </details>
        <button className="btn btn-big" disabled={!ok}>{old ? p.save : p.saveAndOpen}</button>
      </form>
    </div>
  )
}

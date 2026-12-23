import { useEffect, useRef, useState } from 'react'
import { playNow, analyser, streak, player } from '../../audio/theory-sounds'
import type { Demo } from '../../data/theory'
import { chordClip, KEYS } from '../../data/theory/helpers'
import { DEGREES, harmonicField, mod12, pitch, SHARPS, spellChord, spellScale, type ChordTail } from '../../music/scales'
import { Clock } from '../Clock'
import { useLatest } from '../hooks'
import { Piano } from '../Piano'
import { Glyph } from '../Glyph'
import { Canvas, trace } from './Canvas'
import { Choices, snippetId, toMarks, script, spell, PlayButton, useSnippet, type DemoProps } from './parts'
import { tone, playChord, playBand, playNote, useMotion, usePulse, useFrames, usePlayingId } from './playback'

type Of<T extends Demo['t']> = DemoProps<Extract<Demo, { t: T }>>
const tail = (c: string) => [/^[A-G][♯♭]*/.exec(c)![0], c.replace(/^[A-G][♯♭]*/, '')] as [string, ChordTail]

export function ChordGrid({ d, id, snippets }: Of<'grid'>) {
  const { snippet, playing } = useSnippet(id, snippets)
  const [struck, hits] = usePulse(700)
  const all = d.rows.flatMap((l) => l.chords)
  const now = playing ? (playing.i < 0 ? null : snippet.clip.length === all.length ? playing.i : all.indexOf(snippet.names?.[playing.i] ?? '')) : null
  let n = -1
  return (
    <dl className={`chord-table ${d.common ? 'families' : ''}`}>
      {d.rows.map((l) => {
        const voices = l.chords.map((c) => spellChord(...tail(c)))
        const common = d.common ? voices[0].filter((x) => voices.every((v) => v.includes(x))) : []
        return (
          <div key={l.name}>
            <dt>{l.name}{common.length > 0 && <small> em comum: {common.join(' e ')}</small>}</dt>
            {l.chords.map((a, i) => {
              n++
              const ownId = n
              const on = now === ownId || struck[0] === ownId
              return (
                <dd key={i}>
                  <button type="button" className={on ? 'on' : ''} onClick={() => { hits([ownId]); playChord(chordClip(a)) }} aria-label={`Ouvir ${a}`}>
                    <strong>{a}</strong>
                    {d.common && <small>{voices[i].map((x) => <b key={x} className={common.includes(x) ? 'on' : ''}>{x}</b>)}</small>}
                  </button>
                </dd>
              )
            })}
          </div>
        )
      })}
    </dl>
  )
}

const [VW, VH] = [900, 430]
/** De cada nota do acorde sai um fio até a mais próxima do seguinte. O baixo anda sozinho. */
const threads = (a: number[], b: number[]) => [
  [a[0], b[0]] as const,
  ...a.slice(1).map((m) => [m, b.slice(1).reduce((x, y) => (Math.abs(y - m) < Math.abs(x - m) || (Math.abs(y - m) === Math.abs(x - m) && y < x) ? y : x))] as const),
]
const MODES = ['Só o baixo', 'Acordes', 'Banda']
/** Acordes em fila, com as vozes ligadas. Fio grosso é passo de um semitom: é ele que empurra. */
export function VoiceLeading({ d, id, snippets }: Of<'voices'>) {
  const { snippet, n, playing } = useSnippet(id, snippets)
  const [mode, setMode] = useState(d.bass ? 0 : 2)
  const [struck, hits] = usePulse(700)
  const needle = useRef<SVGLineElement>(null)
  useFrames(!!playing, () => {
    const p = player.position()
    // O trecho solto deixa o último acorde morrer; a agulha para no fim dele.
    const usable = mode === 2 ? player.duration : player.duration - 0.9
    if (needle.current && p !== null) needle.current.style.transform = `translateX(${Math.min(1, Math.max(0, p / usable)) * VW}px)`
  })
  const { clip, names = [] } = snippet
  const w = VW / clip.length
  const all = clip.flat()
  const [lo, hi] = [Math.min(...all), Math.max(...all)]
  const y = (m: number) => VH - 34 - ((m - lo) / (hi - lo)) * (VH - 68)
  const x = (i: number) => (i + 0.5) * w
  const play = (i: number, m: number) => {
    const t = snippets[i]
    const ownId = snippetId(id, i)
    if (m === 2) return player.play(script(ownId, { ...t, band: t.band ?? {} }))
    player.play(streak(ownId, { name: '', clip: m ? t.clip : t.clip.map((c) => [c[0]]), step: t.step ?? 0.8 }, tone.current))
  }
  const silent = (g: number) => mode === 0 && g > 0
  return (
    <>
      <div className="row center">
        <Choices label="O que tocar" names={d.bass ? MODES : MODES.slice(1)} current={d.bass ? mode : mode - 1} onChoose={(i) => { const m = d.bass ? i : i + 1; setMode(m); if (playing) play(n, m) }} />
      </div>
      <div className="voices">
        <svg viewBox={`0 0 ${VW} ${VH}`} role="img" aria-label={`Acordes ${names.join(', ')}, com as notas ligadas`}>
          {playing && playing.i >= 0 && <rect className="voices-now" x={playing.i * w} width={w} height={VH} rx="16" />}
          {clip.slice(1).map((b, i) => threads(clip[i], b).map(([from, to], g) => {
            const step = Math.abs(from - to)
            return <line key={`${n}-${i}-${g}`} x1={x(i)} y1={y(from)} x2={x(i + 1)} y2={y(to)} pathLength={1} className={`${step === 1 ? 'semi' : ''} ${g === 0 ? 'low' : ''} ${silent(g) ? 'silent' : ''}`} style={{ animationDelay: `${i * 90}ms` }} />
          }))}
          {clip.map((c, i) => c.map((m, g) => {
            const on = playing?.i === i || struck[0] === i
            return <g key={`${n}-${i}-${g}`} className={`voice ${on ? 'on' : ''} ${g === 0 ? 'low' : ''} ${silent(g) ? 'silent' : ''}`} style={{ transform: `translate(${x(i)}px, ${y(m)}px)` }}><circle r="19" /><text y="7">{spell(m, names[i]) ?? SHARPS[mod12(m)]}</text></g>
          }))}
          {playing && <line ref={needle} className="voices-needle" y1="0" y2={VH} />}
        </svg>
        <div className="voices-names" style={{ gridTemplateColumns: `repeat(${clip.length}, minmax(0, 1fr))` }}>
          {clip.map((c, i) => <button key={i} type="button" className={playing?.i === i || struck[0] === i ? 'on' : ''} onClick={() => { hits([i]); playChord(mode ? c : [c[0]]) }} aria-label={`Ouvir ${names[i]}`}>{names[i]}</button>)}
        </div>
      </div>
      <div className="tracks" role="group" aria-label="Ouvir">{snippets.map((t, i) => <PlayButton key={t.name} id={snippetId(id, i)} act={() => (player.state?.id === snippetId(id, i) ? player.stop() : play(i, mode))}>{t.name}</PlayButton>)}</div>
    </>
  )
}
const BOX_SHAPES = 4
/** Os sete acordes do tom. Os últimos quatro que você tocar viram uma roda com banda. */
export function ChordField({ id }: DemoProps<unknown>) {
  const [k, setK] = useState(1)
  const [wheel, setWheel] = useState<number[]>([])
  const [struck, hits] = usePulse(900)
  const key = KEYS[k]
  const field = harmonicField(key)
  const scale = spellScale(key, 'major').map(pitch)
  const [climbId, wheelId] = [`${id}:field`, `${id}:wheel`]
  const rising = usePlayingId(climbId)
  const running = usePlayingId(wheelId)
  const now = rising ? rising.i : running ? wheel[running.i] : struck[0]
  const lit = rising?.notes ?? running?.notes ?? (now === undefined || now < 0 ? [] : chordClip(field[now]))
  const put = (i: number) => {
    player.stop()
    hits([i])
    playChord(chordClip(field[i]))
    setWheel([...wheel, i].slice(-BOX_SHAPES))
  }
  const change = (n: number) => { player.stop(); setK((k + n + KEYS.length) % KEYS.length) }
  return (
    <>
      <div className="row center">
        <button type="button" className="round" onClick={() => change(-1)} aria-label="Tom anterior"><Glyph name="minus" /></button>
        <strong className="current-key">{key} maior</strong>
        <button type="button" className="round" onClick={() => change(1)} aria-label="Próximo tom"><Glyph name="plus" /></button>
      </div>
      <Clock marks={toMarks(scale, pitch(key))} path={scale} lit={lit} onSound={playNote} label={`Escala de ${key} maior com o acorde da vez`} />
      <div className="chord-field" role="group" aria-label={`Campo harmônico de ${key}`}>
        {field.map((c, i) => <button key={c} type="button" className={`${[0, 3, 4].includes(i) ? 'major' : i === 6 ? 'dim' : 'minor'} ${now === i ? 'on' : ''}`} onClick={() => put(i)}><small>{DEGREES[i]}</small><strong>{c}</strong></button>)}
      </div>
      <div className="wheel">
        <ol aria-label="Sua roda de acordes">{Array.from({ length: BOX_SHAPES }, (_, i) => <li key={i} className={running?.i === i ? 'on' : ''}>{wheel[i] === undefined ? '' : field[wheel[i]]}</li>)}</ol>
        <PlayButton id={wheelId} quiet={false} act={() => (wheel.length ? playBand(wheelId, wheel.map((i) => chordClip(field[i]))) : put(0))}>{wheel.length ? 'Tocar com banda' : 'Escolha um acorde'}</PlayButton>
        <PlayButton id={climbId} act={() => (rising ? player.stop() : player.play(streak(climbId, { name: '', clip: field.map(chordClip), step: 0.62 }, tone.current)))}>Subir os sete</PlayButton>
      </div>
    </>
  )
}

/** Uma banda em roda e só as notas certas na mão. Também pelas teclas 1, 2, 3… */
export function Improv({ d, id }: Of<'improv'>) {
  const mine = `${id}:improv`
  const playing = usePlayingId(mine)
  const [sounding, hits] = usePulse(260)
  const moves = useMotion()
  const base = () => player.play(script(mine, { clip: d.base, band: d.band }))
  const letGo = (m: number) => {
    if (!player.state) base()
    hits([m])
    playNow([m], 'crunch', { dur: 0.7, vel: 0.95 })
  }
  const key = useLatest((e: KeyboardEvent) => {
    const i = Number(e.key) - 1
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !(i >= 0 && i < d.notes.length)) return
    letGo(d.notes[i])
  })
  useEffect(() => {
    const f = (e: KeyboardEvent) => key.current(e)
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [key])
  return (
    <>
      <Canvas className="live-wave" label="Som da banda e do seu solo" wake={`${!!playing}-${sounding}`} draw={({ g, w, h, color }) => {
        const a = analyser()
        g.lineWidth = 3
        g.strokeStyle = color(sounding.length ? 'sulfur' : 'purple')
        if (!playing || !a || !moves) {
          trace(g, w, h / 2, 0, () => 0)
          return false
        }
        const s = new Float32Array(1024)
        a.getFloatTimeDomainData(s)
        trace(g, w, h / 2, h * 0.9, (x) => Math.max(-0.5, Math.min(0.5, s[Math.min(1023, Math.floor(x * 1023))])))
        return true
      }} />
      <div className="solo" role="group" aria-label="Notas para improvisar">
        {d.notes.map((m, i) => (
          <button key={m} type="button" className={sounding[0] === m ? 'on' : ''} onPointerDown={(e) => { e.preventDefault(); letGo(m) }} onClick={(e) => { if (e.detail === 0) letGo(m) }}>
            <strong>{d.names[i]}</strong><kbd>{i + 1}</kbd>
          </button>
        ))}
      </div>
      {d.piano && <Piano marks={toMarks(d.notes)} labels={Object.fromEntries(d.notes.map((m, i) => [mod12(m), d.names[i]]))} lit={sounding} onSound={letGo} label="As notas da pentatônica no teclado" />}
      <PlayButton id={mine} quiet={false} act={() => (playing ? player.stop() : base())}>{playing ? 'Parar a banda' : 'Chamar a banda'}</PlayButton>
      <p className="muted">Toque sem medo, em qualquer ordem. No teclado do computador, use as teclas de 1 a {d.notes.length}.</p>
    </>
  )
}

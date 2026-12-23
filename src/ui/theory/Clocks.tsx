import { useState } from 'react'
import { streak, soundNotes, player, type Script } from '../../audio/theory-sounds'
import type { Demo } from '../../data/theory'
import { accidentals, chordOffsets, FIFTHS, FLATS, INTERVALS, mod12, pitch, SCALES, scalePitches, SHARPS, spellChord, spellScale, type ChordTail, type ScaleId } from '../../music/scales'
import { Clock } from '../Clock'
import { Glyph } from '../Glyph'
import { Choices, toMarks, PlayButton, useTurn, useSnippet, type DemoProps } from './parts'
import { tone, playTrack, playNote, usePlayingId, useNowPlaying } from './playback'

type Of<T extends Demo['t']> = DemoProps<Extract<Demo, { t: T }>>
/** Grafia da tônica depois de girar: maior prefere bemol, menor prefere sustenido onde é mais comum. */
const MINOR = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B']
const isMinor = (id: ScaleId) => mod12(scalePitches(0, id)[2]) === 3 || id === 'penta-minor' || id === 'blues'
/** Tônica entre Mi e Mi bemol, na região do meio da guitarra. */
const lowPitch = (p: number) => 52 + mod12(p - 4)
const run = (root: number, id: ScaleId) => {
  let m = root
  return [[m], ...SCALES[id].steps.map((s) => [(m += s)])]
}
/** A escala subindo por cima da tônica e da quinta seguras: é o chão que dá a cor de cada modo. */
export function scaleOverRoot(id: string, tonic: number, scale: ScaleId, ground = true): Script {
  const m = lowPitch(tonic)
  const voice = tone.current
  const r = streak(id, { name: '', clip: run(m, scale), step: 0.3 }, voice)
  // No lócrio a quinta é diminuta: o chão fica só na tônica.
  const base = SCALES[scale].steps.length === 7 && scalePitches(0, scale)[4] !== 7 ? [m - 12] : [m - 12, m - 5]
  return ground ? { ...r, sounds: [{ at: 0, play: (at, tap) => soundNotes(base, voice, at, tap(voice), { dur: r.duration, vel: 0.5 }) }, ...r.sounds] } : r
}

export function ClockDemo({ d, id, snippets }: Of<'clock'>) {
  const { snippet, playing } = useSnippet(id, snippets)
  const loose = useNowPlaying()
  const drawing = playing && snippet?.draws
  const path = drawing ? snippet.clip.slice(0, playing.i + 1).map((g) => mod12(g[0])) : d.start ? d.notes : []
  return <Clock marks={drawing ? toMarks(path, path[0]) : toMarks(d.notes, d.notes[0])} path={path} closed={!drawing} draw={!drawing} lit={playing?.notes ?? loose?.notes} onSound={playNote} label="Notas em destaque no relógio" />
}

/** Régua da escala: notas com o tamanho de cada passo entre elas. */
export function Ruler({ root, id, lit = [], end }: { root: string; id: ScaleId; lit?: number[]; end?: boolean }) {
  const names = spellScale(root, id)
  const on = new Set(lit.map(mod12))
  return (
    <div className="steps" aria-label={`${names.join(', ')}. Passos ${SCALES[id].steps.join(', ')}`} role="img">
      {names.map((n, i) => (
        <span key={i} style={{ flexGrow: SCALES[id].steps[i] }}><b className={on.has(pitch(n)) && !(end && i === 0) ? 'on' : ''}>{n}</b><i className={SCALES[id].steps[i] === 1 ? 'short' : ''}>{SCALES[id].steps[i]}</i></span>
      ))}
      <span className="end"><b className={end ? 'on' : ''}>{names[0]}</b></span>
    </div>
  )
}

export function ScaleSteps({ d, id, snippets }: Of<'steps'>) {
  const list = d.compare ?? [d.scale]
  const [which, setWhich] = useState<ScaleId>(d.scale)
  const [turn, turnBy] = useTurn()
  const { snippet, playing } = useSnippet(id, snippets)
  const mine = `${id}:steps`
  const stepBy = usePlayingId(mine)
  // Um trecho gravado está no tom do cartão: enquanto ele toca, o desenho volta para lá.
  const g = playing ? turn - mod12(turn) : turn
  const scale = (playing && snippet?.scale) || which
  const p = mod12(pitch(d.tonic) + g)
  const root = mod12(g) === 0 ? d.tonic : (isMinor(scale) ? MINOR : FLATS)[p]
  const pcs = scalePitches(p, scale)
  const lit = (playing ?? stepBy)?.notes ?? []
  const play = (e: ScaleId, tonicPitch: number) => player.play(scaleOverRoot(mine, tonicPitch, e, !!d.compare))
  const turnCard = (n: number) => { turnBy(n); play(which, p + n) }
  return (
    <>
      {d.compare && <Choices label="Escala" names={list.map((e) => SCALES[e].name)} current={list.indexOf(scale)} onChoose={(i) => { setWhich(list[i]); play(list[i], p) }} />}
      <Clock marks={toMarks(pcs, p)} path={pcs} turn={g} draw lit={lit} onSound={playNote} label="A escala no relógio" />
      <Ruler root={root} id={scale} lit={lit} end={stepBy?.i === pcs.length} />
      {d.mood && <p className="line">{SCALES[scale].mood}</p>}
      <div className="row center">
        <button type="button" className="round" onClick={() => turnCard(-1)} aria-label="Girar um semitom para trás"><Glyph name="minus" /></button>
        <PlayButton id={mine} act={() => (stepBy ? player.stop() : play(which, p))}>{`${root} ${SCALES[scale].name.toLowerCase()}`}</PlayButton>
        <button type="button" className="round" onClick={() => turnCard(1)} aria-label="Girar um semitom para a frente"><Glyph name="plus" /></button>
      </div>
    </>
  )
}

/** Escolha de onde sair e quanto andar. O ponteiro conta um por um e passa pelo 12. */
export function ClockSum({ d, id }: Of<'sum'>) {
  const [from, setDe] = useState(d.from)
  const [n, setN] = useState(d.advance)
  const mine = `${id}:sum`
  const playing = usePlayingId(mine)
  const total = from + n
  const arrival = mod12(total)
  const steps = playing && playing.i >= 0 ? Math.min(n, playing.i) : null
  const stepBy = (a: number, q: number) => player.play(streak(mine, { name: '', clip: [...Array.from({ length: q + 1 }, (_, i) => [60 + a + i]), [], [60 + a], [60 + a + q], [60 + a, 60 + a + q]], step: 0.24 }, tone.current))
  return (
    <>
      <Clock marks={{ [arrival]: 'sel', [from]: 'given' }} lit={playing?.notes} onSound={playNote} onPick={(p) => { setDe(p); stepBy(p, n) }} label="Escolha a nota de saída" />
      <p className="reading" aria-live="polite">
        <strong>{steps !== null && steps < n ? `${from} + ${steps} = ${from + steps}${from + steps > 11 ? `, que é ${mod12(from + steps)}` : ''}` : total > 11 ? `${from} + ${n} = ${total}, e ${total} − 12 = ${arrival}` : `${from} + ${n} = ${total}`}</strong>
        <span>De {SHARPS[from]} a {SHARPS[arrival]}: {INTERVALS[n]}.</span>
      </p>
      <label className="slip">Andar {n} {n === 1 ? 'semitom' : 'semitons'}<input type="range" min={1} max={12} value={n} onChange={(e) => { setN(+e.target.value); playNote(60 + from + +e.target.value) }} /></label>
      <PlayButton id={mine} act={() => (playing ? player.stop() : stepBy(from, n))}>Andar no relógio</PlayButton>
    </>
  )
}

const CHARACTER = ['', 'Aperta. Dá medo.', 'Um passo de escala, sem susto.', 'Triste.', 'Alegre.', 'Chama, abre caminho.', 'Incomoda. O som do perigo.', 'Sólida. É o power chord.', 'Dramática.', 'Doce, de canção.', 'Quer andar. Cheira a blues.', 'Arde: falta um para fechar.', 'A mesma nota, mais aguda.']
export function Intervals({ id }: DemoProps<unknown>) {
  const [n, setN] = useState(7)
  const mine = `${id}:interval`
  const playing = usePlayingId(mine)
  const play = (k: number) => { setN(k); player.play(streak(mine, { name: '', clip: [[52], [52 + k], [52, 52 + k], []], step: 0.5 }, tone.current)) }
  // A conta sai de Mi, a corda mais grave da guitarra.
  return (
    <div className="side-by-side">
      <Clock marks={{ 4: 'given', [mod12(4 + n)]: n === 12 ? 'given' : 'sel' }} path={n === 12 ? [] : [4, mod12(4 + n)]} closed={false} draw lit={playing?.notes} onSound={playNote} label="Intervalo a partir de Mi" />
      <div className="intervals">
        <p className="reading"><strong>{INTERVALS[n]}</strong><span>{CHARACTER[n]}</span></p>
        <div className="intervals-list" role="group" aria-label="Intervalos">
          {INTERVALS.slice(1).map((name, i) => <button key={name} type="button" aria-pressed={n === i + 1} onClick={() => play(i + 1)}><b>{i + 1}</b><span>{name}</span></button>)}
        </div>
      </div>
    </div>
  )
}

const MODES = ['Jônio', 'Dórico', 'Frígio', 'Lídio', 'Mixolídio', 'Eólio', 'Lócrio']
const MODE_ID: ScaleId[] = ['major', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'minor', 'locrian']
/** As notas ficam onde estão. A casa muda, e a receita dá a volta junto. */
export function HomeNote({ d, id }: Of<'home'>) {
  const [k, setK] = useState(0)
  const mine = `${id}:home`
  const playing = usePlayingId(mine)
  const notes = spellScale(d.tonic, d.scale)
  const pcs = notes.map(pitch)
  const degree = d.degrees[k]
  const { steps } = SCALES[d.scale]
  const seek = (i: number) => { setK(i); player.play(scaleOverRoot(mine, pcs[d.degrees[i]], MODE_ID[d.degrees[i]])) }
  const pair = d.degrees.length === 2
  return (
    <>
      <Choices label="Casa" names={d.degrees.map((g) => (pair ? `Casa em ${notes[g]}` : `${notes[g]} ${MODES[g].toLowerCase()}`))} current={k} onChoose={seek} />
      <Clock marks={toMarks(pcs, pcs[degree])} path={pcs} draw lit={playing?.notes} onSound={playNote} label={`Notas de ${d.tonic} maior com a casa em ${notes[degree]}`} />
      <div className="recipe" role="img" aria-label={`Passos ${[...steps.slice(degree), ...steps.slice(0, degree)].join(' ')}`}>
        {steps.map((p, i) => <span key={i} className={p === 1 ? 'short' : ''} style={{ transform: `translateX(${mod7(i - degree) * 100}%)` }}><b>{p}</b></span>)}
      </div>
      <p className="line">{notes[degree]} {pair ? (degree ? 'menor' : 'maior') : MODES[degree].toLowerCase()}: {[...notes.slice(degree), ...notes.slice(0, degree)].join(' ')}</p>
      <div className="row center">
        <PlayButton id={mine} act={() => (playing ? player.stop() : seek(k))}>Ouvir desta casa</PlayButton>
        <button type="button" className="btn" onClick={() => seek((k + 1) % d.degrees.length)}><Glyph name="rotate" size={20} /> {pair ? 'Mudar de casa' : 'Girar'}</button>
      </div>
    </>
  )
}
const mod7 = (n: number) => ((n % 7) + 7) % 7

const inFifths = (p: number) => mod12(p * 7)
const KEY = Array.from({ length: 12 }, (_, p) => FIFTHS.slice(1).find((k) => pitch(k) === p)!)
export function Fifths({ id }: DemoProps<unknown>) {
  const [p, setP] = useState(0)
  const mine = `${id}:fifths`
  const playing = usePlayingId(mine)
  const tonicPitch = KEY[p]
  const scale = spellScale(tonicPitch, 'major')
  const n = accidentals(tonicPitch)
  const seek = (x: number) => { setP(x); const m = lowPitch(x); player.play(streak(mine, { name: '', clip: [[m - 12, m, m + 4, m + 7], [], ...run(m, 'major')], step: 0.24 }, tone.current)) }
  // Na ordem do círculo, as sete notas do tom são vizinhas.
  const slice = Array.from({ length: 7 }, (_, i) => mod12(p + 7 * (i - 1)))
  return (
    <>
      <div className="fifths">
        <Clock order={inFifths} names={(x) => KEY[x]} marks={toMarks(slice, p)} path={slice} closed={false} draw lit={playing?.notes} onSound={() => {}} onPick={seek} label="Círculo das quintas. Escolha um tom" />
      </div>
      <p className="reading" aria-live="polite"><strong>{tonicPitch} maior: {n === 0 ? 'nenhum acidente' : `${Math.abs(n)} ${n > 0 ? (n === 1 ? 'sustenido' : 'sustenidos') : n === -1 ? 'bemol' : 'bemóis'}`}</strong><span className="accidentals">{scale.map((x) => <b key={x} className={x.length > 1 ? 'on' : ''}>{x}</b>)}</span></p>
      <div className="row center">
        <button type="button" className="btn btn-line" onClick={() => seek(mod12(p - 7))}>Uma quinta para a esquerda</button>
        <button type="button" className="btn btn-line" onClick={() => (playing ? player.stop() : seek(p))} aria-label={`Ouvir ${tonicPitch} maior`}><Glyph name={playing ? 'stop' : 'play'} size={18} /></button>
        <button type="button" className="btn btn-line" onClick={() => seek(mod12(p + 7))}>Uma quinta para a direita</button>
      </div>
    </>
  )
}

/** Riff de três power chords, no tom que a pessoa girar. */
const DEGREE_ANGLES = [0, 5, 7]
const RIFF = [0, 5, 7, -1, 0, 5, 7, 5]
export function Transpose({ id }: DemoProps<unknown>) {
  const [turn, turnBy] = useTurn()
  const mine = `${id}:transpose`
  const playing = usePlayingId(mine)
  const s = mod12(turn)
  const play = (g: number) => {
    const r = lowPitch(g) - 12
    player.play(streak(mine, { name: '', clip: RIFF.map((x) => (x < 0 ? [] : [r + x, r + x + 7, r + x + 12])), step: 0.44, voice: 'crunch', drums: 'rock' }, 'crunch'))
  }
  const turnCard = (n: number) => { turnBy(n); play(turn + n) }
  const pcs = DEGREE_ANGLES.map((x) => mod12(x + s))
  const now = playing && playing.i >= 0 ? mod12(playing.notes[0]) : null
  return (
    <>
      <Clock marks={toMarks(pcs, pcs[0])} path={pcs} turn={turn} lit={now === null ? [] : [60 + now]} onSound={playNote} label="Três acordes no relógio" />
      <div className="sum-tones" aria-live="polite">
        {DEGREE_ANGLES.map((x) => <span key={x} className={now === mod12(x + s) ? 'on' : ''}><small>{FLATS[x]}</small><i>+{s}</i><strong>{FLATS[mod12(x + s)]}</strong></span>)}
      </div>
      <div className="row center">
        <button type="button" className="btn btn-line" onClick={() => turnCard(-1)}>Um semitom abaixo</button>
        <PlayButton id={mine} act={() => (playing ? player.stop() : play(turn))}>Tocar o riff</PlayButton>
        <button type="button" className="btn btn-line" onClick={() => turnCard(1)}>Um semitom acima</button>
      </div>
      <p className="muted">{s === 0 ? 'Este é o tom original.' : `Com capotraste na casa ${s} e as formas de C F G, soa ${pcs.map((p) => FLATS[p]).join(' ')}.`}</p>
    </>
  )
}

/** O aumentado sobe a quinta: a letra é a mesma, com um degrau a mais. */
const spelling = (root: string, tail: ChordTail | '+') => {
  if (tail !== '+') return spellChord(root, tail)
  const [a, b, c] = spellChord(root, '')
  return [a, b, c.endsWith('♭') ? c.slice(0, -1) : `${c}♯`]
}
const distances = (tail: ChordTail | '+') => (tail === '+' ? [0, 4, 8] : chordOffsets(tail))
export function ThirdStack({ d, id }: Of<'stack'>) {
  const [k, setK] = useState(0)
  const [turn, turnBy] = useTurn()
  const mine = `${id}:stack`
  const playing = usePlayingId(mine)
  const o = d.options[k]
  const root = FLATS[mod12(turn)]
  const pitches = distances(o.tail)
  const names = spelling(root, o.tail)
  const play = (i: number, g: number) => {
    const m = lowPitch(g) + (mod12(g - 4) > 7 ? 0 : 12)
    const c = distances(d.options[i].tail).map((x) => m + x)
    player.play(streak(mine, { name: '', clip: [c, [], ...c.map((x) => [x]), c, []], step: 0.36 }, tone.current))
  }
  const turnCard = (n: number) => { turnBy(n); play(k, turn + n) }
  const pcs = pitches.map((x) => mod12(x + turn))
  const on = new Set((playing?.notes ?? []).map(mod12))
  return (
    <>
      <Choices label="Acorde" names={d.options.map((x) => x.name)} current={k} onChoose={(i) => { setK(i); play(i, turn) }} />
      <div className="side-by-side">
        <Clock marks={toMarks(pcs, pcs[0])} path={pcs} turn={turn} draw lit={playing && playing.notes.length === 1 ? playing.notes : []} onSound={playNote} label={`${o.name}: ${names.join(' ')}`} />
        <div className="stack" role="img" aria-label={`Pilha: ${names.join(', ')}`}>
          {names.map((n, i) => (
            <div key={i} className={`stack-note ${on.has(pcs[i]) ? 'on' : ''}`} style={{ bottom: `${(pitches[i] / 12) * 100}%` }}>
              <b>{n}</b>
            </div>
          ))}
          {pitches.slice(1).map((a, i) => <span key={i} className={a - pitches[i] === 3 ? 'three' : 'four'} style={{ bottom: `${(pitches[i] / 12) * 100}%`, height: `${((a - pitches[i]) / 12) * 100}%` }}>{a - pitches[i]}</span>)}
        </div>
      </div>
      <p className="reading" aria-live="polite"><strong>{names.join(' ')}</strong><span>{o.line}</span></p>
      <div className="row center">
        <button type="button" className="round" onClick={() => turnCard(-1)} aria-label="Girar um semitom para trás"><Glyph name="minus" /></button>
        <PlayButton id={mine} act={() => (playing ? player.stop() : play(k, turn))}>{`Ouvir em ${root}`}</PlayButton>
        <button type="button" className="round" onClick={() => turnCard(1)} aria-label="Girar um semitom para a frente"><Glyph name="plus" /></button>
      </div>
    </>
  )
}

const FORMS = [
  { sheet: 'C', name: 'Posição fundamental', line: 'Tônica embaixo: firme, chão.' },
  { sheet: 'C/E', name: '1ª inversão', line: 'Terça embaixo: mais leve, pedindo para andar.' },
  { sheet: 'C/G', name: '2ª inversão', line: 'Quinta embaixo: suspensa, esperando pousar.' },
]
const DO = [{ n: 'C', m: 60 }, { n: 'E', m: 64 }, { n: 'G', m: 67 }]
/** Tire a nota de baixo e ponha em cima. O triângulo não se mexe. */
export function Inversion({ id }: DemoProps<unknown>) {
  const [k, setK] = useState(0)
  const mine = `${id}:inversion`
  const playing = usePlayingId(mine)
  const from = (i: number) => DO.map((x, j) => x.m + (j < i ? 12 : 0)).sort((a, b) => a - b)
  const seek = (i: number) => { setK(i); const c = from(i); playTrack(mine, { name: '', clip: [c, [], ...c.map((x) => [x]), c, []], step: 0.36 }) }
  const change = (i: number) => { player.stop(); seek(i) }
  const on = new Set(playing?.notes ?? [])
  const bass = mod12(DO[k].m)
  const f = FORMS[k]
  return (
    <>
      <Choices label="Inversão" names={FORMS.map((x) => x.name)} current={k} onChoose={change} />
      <div className="side-by-side">
        <Clock marks={toMarks([0, 4, 7], bass)} path={[0, 4, 7]} lit={playing && playing.notes.length === 1 ? playing.notes : []} onSound={playNote} label="Dó maior no relógio" />
        <div className="stack open" role="img" aria-label={`De baixo para cima: ${from(k).map((m) => SHARPS[mod12(m)]).join(', ')}`}>
          {DO.map((x, j) => {
            const m = x.m + (j < k ? 12 : 0)
            return <div key={x.n} className={`stack-note ${on.has(m) ? 'on' : ''} ${j === k ? 'bass' : ''}`} style={{ bottom: `${((m - 60) / 17) * 100}%` }}><b>{x.n}</b>{j === k && <small>baixo</small>}</div>
          })}
        </div>
      </div>
      <p className="reading" aria-live="polite"><strong>{f.sheet}</strong><span>{f.line}</span></p>
      <div className="row center">
        <PlayButton id={mine} act={() => seek(k)}>Ouvir</PlayButton>
        <button type="button" className="btn" onClick={() => change((k + 1) % 3)}><Glyph name={k === 2 ? 'repeat' : 'up'} size={20} /> {k === 2 ? 'Voltar ao começo' : 'Passar a de baixo para cima'}</button>
      </div>
    </>
  )
}

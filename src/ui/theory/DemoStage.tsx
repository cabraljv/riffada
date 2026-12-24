import type { Card } from '../../data/theory'
import { t } from '../../i18n'
import { mod12 } from '../../music/scales'
import { VibratingString } from '../VibratingString'
import { Piano } from '../Piano'
import { Pulses } from '../Pulses'
import { ChordField, Improv, ChordGrid, VoiceLeading } from './Chords'
import { StringRuler } from './StringRuler'
import { SemitoneSteps, Distortion, WaveFit, Wave } from './Waves'
import { Tracks, toMarks, Melody, TonePicker, useSnippet } from './parts'
import { HomeNote, Intervals, Inversion, ScaleSteps, ThirdStack, Fifths, ClockDemo, ClockSum, Transpose } from './Clocks'
import { Tempo, NoteValues, TimeSignature, Claps, Dotted } from './Rhythms'
import { playNote } from './playback'

type P = { c: Card; id: string }

function Keyboard({ c, id }: P) {
  const { playing } = useSnippet(id, c.listen ?? [])
  const d = c.demo
  if (d.t !== 'piano') return null
  return <Piano marks={toMarks(d.notes)} labels={d.labels && Object.fromEntries(d.notes.map((p, i) => [mod12(p), d.labels![i]]))} lit={playing?.notes} onSound={playNote} label={t.theoryUi.keyboard.marked} />
}
function MelodyDemo({ c, id }: P) {
  const { snippet, playing } = useSnippet(id, c.listen!)
  return <Melody key={snippet.name} clip={snippet.clip} i={playing?.i ?? -1} names={snippet.names} label={t.theoryUi.melody(snippet.name)} />
}

/** Demos where the tone changes nothing: the sound is already part of the explanation. */
const NO_TONE = new Set(['distortion', 'pulses', 'values', 'dot', 'tempo', 'claps', 'time-signature', 'improv', 'transpose'])
/** The live side of the card: the drawing, the snippets to listen to and the tone. */
export function DemoStage({ c, id }: P) {
  const { demo: d } = c
  const snippets = c.listen ?? []
  const p = { id, snippets }
  const demo = () => {
    switch (d.t) {
      case 'piano': return <Keyboard c={c} id={id} />
      case 'clock': return <ClockDemo d={d} {...p} />
      case 'wave': return <Wave d={d} {...p} />
      case 'steps': return <ScaleSteps d={d} {...p} />
      case 'values': return <NoteValues d={d} {...p} />
      case 'string': return <VibratingString id={id} />
      case 'pulses': return <Pulses d={d} id={id} />
      case 'grid': return <ChordGrid d={d} {...p} />
      case 'semitones': return <SemitoneSteps d={d} {...p} />
      case 'frets': return <StringRuler d={d} {...p} />
      case 'sum': return <ClockSum d={d} {...p} />
      case 'intervals': return <Intervals d={d} {...p} />
      case 'wave-fit': return <WaveFit d={d} {...p} />
      case 'distortion': return <Distortion d={d} {...p} />
      case 'home': return <HomeNote d={d} {...p} />
      case 'improv': return <Improv d={d} {...p} />
      case 'fifths': return <Fifths d={d} {...p} />
      case 'transpose': return <Transpose d={d} {...p} />
      case 'stack': return <ThirdStack d={d} {...p} />
      case 'inversion': return <Inversion d={d} {...p} />
      case 'field': return <ChordField d={d} {...p} />
      case 'voices': return <VoiceLeading d={d} {...p} />
      case 'melody': return <MelodyDemo c={c} id={id} />
      case 'dot': return <Dotted d={d} {...p} />
      case 'tempo': return <Tempo d={d} {...p} />
      case 'claps': return <Claps d={d} {...p} />
      case 'time-signature': return <TimeSignature d={d} {...p} />
    }
  }
  return (
    <div className={`theory-demo demo-${d.t}`}>
      {!NO_TONE.has(d.t) && <TonePicker />}
      <div className="demo-body">{demo()}</div>
      {snippets.length > 0 && d.t !== 'voices' && <Tracks id={id} snippets={snippets} />}
    </div>
  )
}

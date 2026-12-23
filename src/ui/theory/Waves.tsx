import { Formula } from './Formula'
import { useRef, useState } from 'react'
import { analyser, soundNotes, player, type Script } from '../../audio/theory-sounds'
import { frequency, FLATS, mod12, SHARPS } from '../../music/scales'
import { Canvas, trace } from './Canvas'
import { Choices, PlayButton, useSnippet, type DemoProps } from './parts'
import { toggle, tone, playTrack, playNote, useMotion, usePlayingId } from './playback'

const number = (n: number, decimals = 1) => n.toLocaleString('pt-BR', { maximumFractionDigits: decimals })
const now = () => performance.now() / 1000

/** Mexa no número de semitons e veja a frequência e a onda mudarem. */
export function Wave({ id, snippets }: DemoProps<unknown>) {
  const [n, setN] = useState(0)
  const moves = useMotion()
  const until = useRef(0)
  const { playing } = useSnippet(id, snippets)
  // Tocando um trecho, a conta acompanha a nota da vez.
  const v = playing?.notes.length ? playing.notes[playing.notes.length - 1] - 69 : n
  const f = frequency(v)
  const changes = (v: number) => {
    player.stop()
    setN(v)
    until.current = now() + 1.6
    playNote(69 + v, { dur: 0.7 })
  }
  const notes = playing?.notes.length ? playing.notes : [69 + n]
  return (
    <div className="wave">
      <Canvas className="wave-canvas" label={`Onda de ${Math.round(f)} hertz sobre a de 440`} wake={`${n}-${playing?.i}`} draw={({ g, w, h, t, color }) => {
        const alive = moves && (!!playing || t < until.current)
        const runs = alive ? t * 0.9 : 0
        g.lineWidth = 2
        g.strokeStyle = color('giz')
        g.globalAlpha = 0.45
        trace(g, w, h / 2, h * 0.36, (x) => Math.sin((x * 4 - runs) * Math.PI * 2))
        g.globalAlpha = 1
        g.lineWidth = 4
        notes.forEach((m, i) => {
          g.strokeStyle = color(i ? 'purple' : 'sulfur')
          trace(g, w, h / 2, h * 0.36, (x) => Math.sin((x * 4 * 2 ** ((m - 69) / 12) - runs) * Math.PI * 2))
        })
        return alive
      }} />
      <p><strong><Formula tex={String.raw`440 \times 2^{\frac{${v}}{12}} = \dest{${number(f)}}\,\text{ Hz}`} />, {FLATS[mod12(9 + v)]}</strong></p>
      <label>Semitons acima do Lá 440: {n}<input type="range" min={-12} max={12} value={n} onChange={(e) => changes(+e.target.value)} /></label>
      <Choices label="Atalhos" names={['Metade: 220', 'Lá 440', 'Dobro: 880']} current={[-12, 0, 12].indexOf(n)} onChoose={(i) => changes([-12, 0, 12][i])} />
    </div>
  )
}

const A = 57
/** Treze barras do Lá 220 ao Lá 440: cada uma é a anterior vezes o mesmo número. */
export function SemitoneSteps({ id }: DemoProps<unknown>) {
  const mine = `${id}:steps`
  const playing = usePlayingId(mine)
  const [k, setK] = useState(0)
  const n = playing && playing.i >= 0 ? playing.i : k
  return (
    <div className="steps-demo">
      <div className="steps" role="group" aria-label="Doze passos de Lá 220 a Lá 440">
        <span className="steps-double">o dobro</span>
        {Array.from({ length: 13 }, (_, i) => (
          <button key={i} type="button" className={i === n ? 'on' : i < n ? 'gone' : ''} aria-label={`${SHARPS[mod12(9 + i)]}, ${number(220 * 2 ** (i / 12))} hertz`} onClick={() => { player.stop(); setK(i); playNote(A + i) }}>
            <i style={{ height: `${50 * 2 ** (i / 12)}%`, animationDelay: `${i * 40}ms` }} /><span>{SHARPS[mod12(9 + i)]}</span>
          </button>
        ))}
      </div>
      <p className="reading" aria-live="off"><strong><Formula tex={String.raw`220 \times 1,0595^{${n}} = \dest{${number(220 * 2 ** (n / 12))}}\,\text{ Hz}`} /></strong><span>{n === 12 ? 'Doze passos depois, exatamente o dobro.' : n === 0 ? 'O ponto de partida.' : `Vezes ${number(2 ** (n / 12), 3)} desde o começo.`}</span></p>
      <PlayButton id={mine} act={() => { setK(12); playTrack(mine, { name: '', clip: Array.from({ length: 13 }, (_, i) => [A + i]), step: 0.26 }) }}>Subir os doze</PlayButton>
    </div>
  )
}

const PAIRS = [
  { name: 'Oitava', n: 12, ratioText: '2 para 1', line: 'Encaixa em toda volta: soa como uma nota só.' },
  { name: 'Quinta', n: 7, ratioText: 'quase 3 para 2', line: 'Encaixa a cada duas voltas da grave. Firme.' },
  { name: 'Terça maior', n: 4, ratioText: 'quase 5 para 4', line: 'Encaixa a cada quatro voltas. Doce, menos firme.' },
  { name: 'Trítono', n: 6, ratioText: 'raiz de 2 para 1', line: 'Os picos nunca se acertam. É o que incomoda.' },
  { name: 'Segunda menor', n: 1, ratioText: '1,06 para 1', line: 'Quase iguais: uma atropela a outra e o som treme.' },
]
const CYCLES = 8
/** As duas ondas na mesma régua. A luz acende onde as duas recomeçam juntas. */
export function WaveFit({ id }: DemoProps<unknown>) {
  const [k, setK] = useState(1)
  const moves = useMotion()
  const mine = `${id}:fit`
  const on = usePlayingId(mine) !== null
  const p = PAIRS[k]
  const ratio = 2 ** (p.n / 12)
  const hear = (i: number): Script => {
    const voice = tone.current
    const pair = [45, 45 + PAIRS[i].n]
    return { id: mine, duration: 3, cues: [{ at: 0, notes: pair }], sounds: [{ at: 0, play: (at, tap) => soundNotes(pair, voice, at, tap(voice), { dur: 2.6, shared: true }) }] }
  }
  return (
    <div className="fit">
      <Choices label="Par de notas" names={PAIRS.map((x) => x.name)} current={k} onChoose={(i) => { setK(i); player.play(hear(i)) }} />
      <Canvas label={`${p.name}: ${p.ratioText}. ${p.line}`} wake={`${k}-${on}`} draw={({ g, w, h, t, color }) => {
        const advance = on && moves ? Math.max(0, player.position() ?? 0) * 0.7 : 0
        const [m1, m2, a] = [h * 0.27, h * 0.78, h * 0.2]
        // Pontos em que a aguda também fechou uma volta inteira.
        for (let v = 0; v < CYCLES + 4; v++) {
          const x = ((v - advance) / CYCLES) * w
          const leftover = Math.abs(v * ratio - Math.round(v * ratio))
          if (x < 0 || x > w || leftover > 0.045) continue
          g.fillStyle = color('green')
          g.globalAlpha = 0.28
          g.fillRect(x - 5, 0, 10, h)
          g.globalAlpha = 1
          g.beginPath()
          g.arc(x, m1, 7, 0, 7)
          g.fill()
        }
        const [f1, f2] = [(x: number) => Math.sin((x * CYCLES + advance) * Math.PI * 2), (x: number) => Math.sin((x * CYCLES + advance) * ratio * Math.PI * 2)]
        g.lineWidth = 3.5
        g.strokeStyle = color('purple')
        trace(g, w, m1, a, f1)
        g.strokeStyle = color('sulfur')
        trace(g, w, m1, a, f2)
        g.strokeStyle = color('bone')
        g.lineWidth = 3
        const jitter = on && moves ? 1 + Math.sin(t * 40) * 0.03 : 1
        trace(g, w, m2, a * 0.5 * jitter, (x) => f1(x) + f2(x))
        return on && moves
      }} />
      <ul className="legend"><li className="purple">Grave</li><li className="sulfur">Aguda</li><li className="bone">As duas somadas</li><li className="green">Recomeçam juntas</li></ul>
      <p className="reading"><strong>{p.name}: {p.ratioText}</strong><span>{p.line}</span></p>
      <PlayButton id={mine} act={() => toggle(mine, () => hear(k))}>Ouvir as duas juntas</PlayButton>
    </div>
  )
}

const DYADS = [
  { name: 'Quinta', notes: [57, 64], line: 'Nasce um som em 110 Hz: o mesmo Lá, uma oitava abaixo.' },
  { name: 'Terça maior', notes: [57, 61], line: 'Nasce um som perto de 57 Hz, que não combina com o acorde e embola.' },
]
const CEILING = 760
/** O espectro que sai do amplificador, ao vivo. */
export function Distortion({ id }: DemoProps<unknown>) {
  const [k, setK] = useState(0)
  const [dirty, setDirty] = useState(true)
  const moves = useMotion()
  const data = useRef<Uint8Array<ArrayBuffer>>(null)
  const mine = `${id}:distortion`
  const on = usePlayingId(mine) !== null
  const { notes, line } = DYADS[k]
  const [f1, f2] = notes.map((m) => 440 * 2 ** ((m - 69) / 12))
  const diff = f2 - f1
  const hear = (i: number, s: boolean) => {
    const voice = s ? 'metal' : 'clean'
    player.play({ id: mine, duration: 3.4, cues: [{ at: 0, notes: DYADS[i].notes }], sounds: [0, 1.6].map((at) => ({ at, play: (at, tap) => soundNotes(DYADS[i].notes, voice, at, tap(voice), { dur: 1.5, vel: 0.95, shared: true }) })) })
  }
  return (
    <div className="fit">
      <div className="row center">
        <Choices label="Notas" names={DYADS.map((x) => x.name)} current={k} onChoose={(i) => { setK(i); hear(i, dirty) }} />
        <Choices label="Som" names={['Limpo', 'Distorção']} current={+dirty} onChoose={(i) => { setDirty(!!i); hear(k, !!i) }} />
      </div>
      <Canvas label={`Frequências de ${Math.round(f1)} e ${Math.round(f2)} hertz${dirty ? `, mais ${Math.round(diff)} criada pela distorção` : ''}`} wake={`${k}-${dirty}-${on}`} draw={({ g, w, h, color }) => {
        const x = (f: number) => (f / CEILING) * w
        const ground = h - 34
        const a = analyser()
        g.fillStyle = color('jeans-3')
        g.fillRect(0, ground, w, 2)
        if (on && a && moves) {
          const d = (data.current ??= new Uint8Array(a.frequencyBinCount))
          a.getByteFrequencyData(d)
          const step = a.context.sampleRate / a.fftSize
          const n = Math.floor(CEILING / step)
          for (let i = 3; i < n; i++) {
            const v = Math.max(0, d[i] / 255 - 0.45) / 0.55
            g.fillStyle = Math.abs(i * step - diff) < 9 ? color('blood') : color('sulfur')
            g.fillRect(x(i * step), ground - v * (ground - 40), Math.max(2, x(step) - 1), v * (ground - 40))
          }
        } else {
          for (const [f, c, v] of [[f1, 'sulfur', 0.7], [f2, 'sulfur', 0.7], ...(dirty ? [[diff, 'blood', 0.5]] : [])] as [number, string, number][]) {
            g.fillStyle = color(c)
            g.fillRect(x(f) - 5, ground - v * (ground - 40), 10, v * (ground - 40))
          }
        }
        g.font = `700 ${w < 420 ? 12 : 15}px ${getComputedStyle(g.canvas).fontFamily}`
        g.textAlign = 'center'
        for (const [f, c] of [[f1, 'bone'], [f2, 'bone'], ...(dirty ? [[diff, 'blood']] : [])] as [number, string][]) {
          g.fillStyle = color(c)
          // Terça e tônica ficam perto: o rótulo da aguda vai um pouco para o lado.
          g.fillText(`${Math.round(f)} Hz`, x(f) + (f === f2 && f2 - f1 < 80 ? 18 : f === f1 && f2 - f1 < 80 ? -18 : 0), h - 12)
        }
        return on && moves
      }} />
      <p className="reading"><strong><Formula tex={String.raw`${Math.round(f2)} - ${Math.round(f1)} = \dest{${Math.round(diff)}}\,\text{ Hz}`} /></strong><span>{dirty ? line : 'Limpo, só aparecem as duas notas e os harmônicos delas. Agora ligue a distorção.'}</span></p>
      <PlayButton id={mine} act={() => (on ? player.stop() : hear(k, dirty))}>Ouvir</PlayButton>
    </div>
  )
}

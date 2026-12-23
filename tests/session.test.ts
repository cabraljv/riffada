import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { MicFrame } from '../src/audio/mic'
import type { LogEvent } from '../src/log/events'
import { chordChart, type ChartEvent } from '../src/music/chart'
import { Session, type PlaySettings, type World } from '../src/play/session'
import { listenTo, recordTape } from './guitarist'

/** Uma volta inteira em Node: sem tela, sem navegador e sem trocar módulo nenhum. O relógio é o de mentira do Vitest. */
const chart = chordChart('Em|G|D|C', 'down4', { bpm: 75 })
const PLAY_SETTINGS: PlaySettings = { mode: 'mic', cable: false, speed: 0.8, loop: false, guide: true, drums: true, click: false }
/** Um compasso de contagem, a um tempo por segundo, mais a folga do agendamento. */
const COUNT_IN = 4.12

type Touch = Pick<ChartEvent, 'beat' | 'notes'>
function assemble() {
  const zero = Date.now()
  const now = () => (Date.now() - zero) / 1000
  const x = {
    now, events: [] as LogEvent[], notices: [] as string[], sounds: [] as string[], volume: 0, openStrings: 0,
    hear: null as ((f: MicFrame) => void) | null, closeInput: () => {}, refuses: null as unknown,
  }
  const sound = (name: string) => () => void x.sounds.push(name)
  let n = 0
  const outside: World = {
    engine: {
      get now() { return now() },
      latency: 0, tone: 'crunch', start: () => null as never, silence() {}, setDrumVolume: (v) => void (x.volume = v),
      click: sound('click'), drum: sound('drums'), strum: sound('guide'),
    },
    input: {
      listen: async (hear, loss) => {
        if (x.refuses) throw x.refuses
        Object.assign(x, { hear, closeInput: loss })
        x.openStrings++
        return () => {
          x.hear = null
          x.openStrings--
        }
      },
    },
    log: { add: (e) => void x.events.push(e), newAttempt: () => `t${++n}` },
    now: Date.now,
    inputName: () => 'Linha',
    notices: {
      started: () => void x.notices.push('started'), activity() {}, mode: (m) => void x.notices.push(`mode:${m}`),
      event: (i) => void x.notices.push(`event:${i}`), play() {}, markMiss: (string, fret) => void x.notices.push(`miss:${string}/${fret}`),
    },
  }
  return { ...x, x, s: new Session(outside, chart) }
}
/** Deixa o tempo passar, com a banda agendando e a tela contando os quadros. */
const advanceTimer = (s: Session, seconds: number, frames = true) => {
  for (let t = 0; t < seconds * 1000 - 0.5; t += 20) {
    vi.advanceTimersByTime(20)
    if (frames) s.frame()
  }
}
/** A pessoa toca `toques` desde a contagem, e a entrada entrega o som na hora em que ele acontece. */
const play = ({ s, x }: ReturnType<typeof assemble>, strokes: Touch[], seconds: number, frames = true) => {
  const zero = x.now()
  listenTo(recordTape(strokes.map((e) => ({ at: COUNT_IN + e.beat, notes: e.notes })), seconds), (f) => {
    vi.advanceTimersByTime(Math.round((zero + f.at - x.now()) * 1000))
    if (frames) s.frame()
    x.hear?.({ ...f, at: zero + f.at, level: 0.1 })
  })
}

beforeEach(() => void vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'], now: 1e12 }))
afterEach(() => void vi.useRealTimers())

describe('uma volta com a guitarra', () => {
  it('tudo certo: conta, acompanha, dá a nota cheia, registra e fecha a entrada', async () => {
    const m = assemble()
    await m.s.begin(PLAY_SETTINGS)
    expect(m.s.read()).toMatchObject({ playing: true, index: -1, result: null, attempt: 't1' })
    play(m, chart.events, 22)
    expect(m.s.read()).toMatchObject({ playing: false, countIn: 0, index: -1, error: '', result: { score: 1, spot: null, silent: false, skipped: 0 } })
    expect(m.s.read().tally).toMatchObject({ perfect: 16, good: 0, miss: 0, best: 16 })
    expect(m.s.read().crowd).toBe(1)
    expect(m.events.map((e) => e.type)).toEqual(['attempt', ...Array(16).fill('note'), 'end'])
    expect(m.events.at(-1)).toMatchObject({ tid: 't1', complete: true, score: 1, perfect: 16, streak: 16 })
    expect(m.notices.slice(0, 17)).toEqual(['started', ...chart.events.map((_, i) => `event:${i}`)])
    expect(m.x.openStrings).toBe(0)
  })
  it('acorde trocado e acorde esquecido viram erro, com o motivo e o trecho para treinar', async () => {
    const m = assemble()
    const firstNotes = chart.events[0].notes
    await m.s.begin(PLAY_SETTINGS)
    // No compasso do Sol sai Mi menor, e no do Ré só a primeira batida.
    play(m, chart.events.flatMap((e) => (e.beat >= 4 && e.beat < 8 ? [{ ...e, notes: firstNotes }] : e.beat > 8 && e.beat < 12 ? [] : [e])), 22)
    const { answers, result } = m.s.read()
    expect(answers.slice(0, 4).every((o) => o?.v === 'perfect')).toBe(true)
    expect(answers.slice(4, 8)).toMatchObject(Array(4).fill({ v: 'miss', reason: 'note', heardAs: 'Em' }))
    expect(answers.slice(9, 12)).toMatchObject(Array(3).fill({ v: 'miss', reason: 'silence' }))
    expect(result).toMatchObject({ silent: false, spot: { from: 1, to: 3, misses: 7 } })
  })
  it('a nota não depende de a tela contar os quadros', async () => {
    const m = assemble()
    await m.s.begin(PLAY_SETTINGS)
    play(m, chart.events, 22, false)
    expect(m.s.read().result?.score).toBe(1)
  })
  it('sem som nenhum a volta não vale', async () => {
    const m = assemble()
    await m.s.begin(PLAY_SETTINGS)
    play(m, [], 22)
    expect(m.s.read().result).toMatchObject({ silent: true })
    expect(m.events.at(-1)).toMatchObject({ type: 'end', complete: true, score: null })
  })
  it('pelo microfone a guia fica muda e a banda baixa; pelo cabo, não', async () => {
    const m = assemble()
    await m.s.begin(PLAY_SETTINGS)
    advanceTimer(m.s, 6)
    expect([m.x.volume, m.sounds.includes('guide'), m.sounds.includes('drums')]).toEqual([0.4, false, true])
    await m.s.begin({ ...PLAY_SETTINGS, cable: true })
    advanceTimer(m.s, 6)
    expect([m.x.volume, m.sounds.includes('guide')]).toEqual([0.75, true])
    expect(m.events.filter((e) => e.type === 'attempt')).toMatchObject([{ input: '', guide: false }, { input: 'Linha', guide: true }])
  })
})

describe('entrada de áudio', () => {
  it('cabo solto no meio para a música e avisa; tocar de novo limpa o aviso', async () => {
    const m = assemble()
    await m.s.begin(PLAY_SETTINGS)
    advanceTimer(m.s, 6)
    m.x.closeInput()
    expect(m.s.read()).toMatchObject({ playing: false, result: null })
    expect(m.s.read().error).toContain('desconectada')
    expect(m.x.openStrings).toBe(0)
    const oldSave = m.x.closeInput
    await m.s.begin(PLAY_SETTINGS)
    // Aviso atrasado da vez anterior não derruba esta.
    oldSave()
    expect(m.s.read()).toMatchObject({ playing: true, error: '' })
  })
  it('entrada que não abre: sem cabo segue sem avaliar, com cabo não começa', async () => {
    const m = assemble()
    m.x.refuses = new DOMException('', 'NotFoundError')
    await m.s.begin(PLAY_SETTINGS)
    expect([m.s.read().playing, m.notices]).toEqual([true, ['mode:free', 'started']])
    advanceTimer(m.s, 22)
    expect(m.s.read().result).toMatchObject({ score: null })
    await m.s.begin({ ...PLAY_SETTINGS, cable: true })
    expect(m.s.read().playing).toBe(false)
    expect(m.s.read().error).toContain('Não achei')
    expect(m.events.filter((e) => e.type === 'attempt')).toHaveLength(1)
  })
  it('dois começos seguidos deixam uma banda e uma entrada só', async () => {
    const m = assemble()
    await Promise.all([m.s.begin(PLAY_SETTINGS), m.s.begin(PLAY_SETTINGS)])
    expect(m.x.openStrings).toBe(1)
    expect(m.events.map((e) => e.type)).toEqual(['attempt'])
    m.s.interrupt()
    expect([m.x.openStrings, vi.getTimerCount()]).toEqual([0, 0])
  })
})

describe('sem ouvir', () => {
  it('batendo no ritmo, o que falta tocar depois de um pulo não é erro', async () => {
    const m = assemble()
    await m.s.begin({ ...PLAY_SETTINGS, mode: 'tap' })
    advanceTimer(m.s, COUNT_IN)
    m.s.hits()
    expect(m.s.read().tally.perfect).toBe(1)
    m.s.seek(12)
    advanceTimer(m.s, 1)
    expect([m.s.read().countIn, m.s.position.last?.[1]]).toEqual([1, 12])
    advanceTimer(m.s, 12)
    expect(m.s.read().result).toMatchObject({ skipped: 11 })
    expect(m.s.read().tally).toMatchObject({ perfect: 1, miss: 4 })
  })
  it('em loop dá a volta e só acaba quando a pessoa termina', async () => {
    const m = assemble()
    await m.s.begin({ ...PLAY_SETTINGS, mode: 'free', loop: true })
    advanceTimer(m.s, COUNT_IN + 17)
    expect(m.notices.filter((a) => a === 'event:0')).toHaveLength(2)
    m.s.finish()
    expect(m.s.read()).toMatchObject({ playing: false, result: { score: null, spot: null } })
    expect(m.events.at(-1)).toMatchObject({ type: 'end', complete: false })
  })
  it('a tela só é avisada quando algo mudou', async () => {
    const m = assemble()
    let notices = 0
    m.s.subscribe(() => notices++)
    await m.s.begin({ ...PLAY_SETTINGS, mode: 'free' })
    notices = 0
    // Quatro números da contagem e o fim dela, junto com quatro eventos.
    advanceTimer(m.s, COUNT_IN + 3.5)
    expect(notices).toBeLessThanOrEqual(10)
  })
})

describe('com a gravação', () => {
  // A gravação começa em 75 bpm e acaba mais devagar.
  const logged = { ...chart, beatTimes: Array.from({ length: chart.beats + 1 }, (_, i) => i * 0.8 + (i > 8 ? (i - 8) * 0.1 : 0)) }
  /** `libera` termina o preparo que estiver esperando. */
  const track = () => {
    const f = { asked: [] as number[], strokes: [] as number[][], muted: 0, ducked: false, releaseInput: (_ok: boolean) => {}, breaks: (_e: Error) => {} }
    return {
      f,
      g: {
        prepare: (v: number) => { f.asked.push(v); return new Promise<boolean>((yes, no) => Object.assign(f, { releaseInput: yes, breaks: no })) },
        play: (...a: number[]) => void f.strokes.push(a), silence: () => void f.muted++, muted: (s: boolean) => void (f.ducked = s),
      },
    }
  }
  const free: PlaySettings = { ...PLAY_SETTINGS, mode: 'free', speed: 1 }
  const resolve = async () => { for (let i = 0; i < 6; i++) await Promise.resolve() }

  it('só larga quando ela está pronta, na velocidade que a pessoa quer por último', async () => {
    const { s } = assemble()
    const { f, g } = track()
    s.change(logged, g)
    s.adjust(free)
    void s.begin(free)
    expect(s.read()).toMatchObject({ preparing: true, playing: false })
    s.adjust({ ...free, speed: 0.5 })
    f.releaseInput(true)
    await resolve()
    expect([f.asked, s.read().playing]).toEqual([[1, 0.5], false])
    f.releaseInput(true)
    await resolve()
    expect(s.read()).toMatchObject({ preparing: false, playing: true })
    expect(f.strokes).toHaveLength(1)
    expect(f.strokes[0].slice(1)).toEqual([0, logged.beatTimes[chart.beats]])
  })
  it('sair antes de ela chegar não começa a música depois', async () => {
    const { s } = assemble()
    const { f, g } = track()
    s.change(logged, g)
    void s.begin(free)
    s.interrupt()
    f.releaseInput(true)
    await resolve()
    expect([s.read().playing, s.read().preparing, f.strokes.length]).toEqual([false, false, 0])
  })
  it('mudar a velocidade segue tocando até a nova ficar pronta e volta ao começo do compasso', async () => {
    const { s } = assemble()
    const { f, g } = track()
    s.change(logged, g)
    void s.begin(free)
    f.releaseInput(true)
    await resolve()
    advanceTimer(s, 7.5)
    s.changeSpeed(0.8)
    expect(s.read()).toMatchObject({ preparing: true, playing: true })
    expect(f.strokes).toHaveLength(1)
    f.releaseInput(true)
    await resolve()
    expect(f.strokes).toHaveLength(2)
    expect(f.strokes[1][1]).toBeCloseTo(logged.beatTimes[4], 6)
    expect(s.read()).toMatchObject({ preparing: false, playing: true })
  })
  it('se ela não abrir, diz o que fazer e fecha a entrada', async () => {
    const { s, x } = assemble()
    const { f, g } = track()
    s.change(logged, g)
    void s.begin({ ...free, mode: 'mic' })
    await resolve()
    f.breaks(new Error('404'))
    await resolve()
    expect(s.read().error).toContain('Gravação')
    expect([s.read().playing, x.openStrings]).toEqual([false, 0])
  })
})

import { beforeEach, describe, expect, it } from 'vitest'
import { Judge, ONSET_BACK } from '../src/audio/judge'
import { LESSONS, nextLesson, nextLessonAfter, STAGES } from '../src/data/curriculum'
import { EXERCICIOS } from '../src/data/exercicios'
import { nextTheoryAfter, rng, THEMES, THEORY, type Question } from '../src/data/teoria'
import { chordOffsets, dominantOf, harmonicField, mod12, pitch, SEVENTHS, spellChord, spellScale, type ChordTail } from '../src/music/escalas'
import { riff, type Chart } from '../src/music/chart'
import { chordTones, parseChordName } from '../src/music/theory'
import { EMPTY } from '../src/state/progress'
import { useStore } from '../src/state/store'
import { escuta, grava } from './guitarrista'
import type { Save } from '../src/tipos/salvo'

/** Quanto o app espera uma nota atrasada, igual à tela de tocar. */
const ESPERA = 0.42
/** Alguém toca o chart inteiro, sem errar, e o app avalia. */
function toca(c: Chart, velocidade = 1) {
  const spb = 60 / (c.bpm * velocidade)
  const tape = grava(c.events.map((e) => ({ at: 0.5 + e.beat * spb, notes: e.notes, tech: e.tech })), 1.5 + c.beats * spb)
  const j = new Judge(c.events, (i) => 0.5 + c.events[i].beat * spb, () => {})
  escuta(tape, (f) => {
    if (f.onset) j.onset(f.at - ONSET_BACK)
    j.hear(f.samples, f.rate, f.at)
    j.expire(f.at, ESPERA)
  })
  j.expire(Infinity)
  return { certas: (j.tally.otimo + j.tally.bom) / c.events.length, parciais: j.tally.parcial / c.events.length }
}

describe('lições tocadas por um guitarrista limpo', () => {
  // Três palhetas pedem 85%. A folga até 90% cobre um acorde ou outro que o ouvido do app perde com as cordas soando por cima.
  for (const l of LESSONS) for (const s of l.steps) if (s.t === 'tocar') {
    it(`${l.titulo}: ${s.titulo}`, () => {
      const { certas, parciais } = toca(s.chart)
      expect(certas).toBeGreaterThanOrEqual(0.9)
      // Quem toca certo não pode ouvir que uma corda falhou.
      expect(parciais).toBeLessThanOrEqual(0.03)
    }, 60_000)
  }
  it('a nota de chegada do slide vale sem palhetada', () => {
    const c = riff('4:5:3*2 4:7:3s*2', { bpm: 72 })
    const j = new Judge(c.events, (i) => 0.5 + c.events[i].beat * (60 / 72), () => {})
    // A segunda nota soa, mas o detector de ataque não percebe nada.
    escuta(grava(c.events.map((e) => ({ at: 0.5 + e.beat * (60 / 72), notes: e.notes })), 4), (f) => {
      if (f.onset && f.at < 1.5) j.onset(f.at - ONSET_BACK)
      j.hear(f.samples, f.rate, f.at)
      j.expire(f.at, ESPERA)
    })
    expect(j.outcomes.map((o) => o?.v)).toEqual(['otimo', 'otimo'])
  })
})

describe('toda lição da turnê põe a pessoa para tocar', () => {
  // As duas de conversa vieram antes desta regra.
  const conversa = ['conheca', 'afinar', 'mapa', 'como-treinar']
  it('tem ao menos um passo com a guitarra na mão', () => {
    for (const l of LESSONS) if (!conversa.includes(l.id)) expect(l.steps.some((s) => s.t === 'tocar' || s.t === 'troca' || s.t === 'acorde'), l.id).toBe(true)
  })
  it('o show fecha cada palco', () => {
    for (const s of STAGES) expect(s.lessons.findIndex((l) => l.show), s.id).toBe(s.lessons.length - 1)
  })
})

/** O que já existia: ids e chaves estão no histórico das pessoas. Pode entrar coisa nova, nunca sair nem trocar. */
const TURNE = 'conheca afinar postura mapa aranha como-treinar show-garagem em mi-maior am batida-baixo la-maior re-maior show-bar sol do dm batida-classica um-minuto show-clube power-aberto power-movel palm-mute galope ligados show-teatro pestana pestana-movel pentatonica bend show-arena alternada tapping riff-proprio show-festival'.split(' ')
const TEORIA: Record<string, string> = {
  't-doze': 'tecla enarmonia sem-preta cifra', 't-oitava': 'oitava-hz subir-oitavas raiz-doze ouvir-aguda ouvir-oitava', 't-tom': 'subir-semitons descer-tons naturais ouvir-tom', 't-relogio': 'soma marcar orbita distancia',
  't-intervalos': 'nome semitons tocar ouvir', 't-maior': 'tocar receita nota-que-falta grafia', 't-menor': 'relativo tocar receita ouvir', 't-penta': 'maior-relogio menor-tocar notas-que-saem receita', 't-modos': 'passos girar ouvir',
  't-quintas': 'acidentes quinta-acima por-que-doze sequencia', 't-graus': 'nome-da-nota tocar-quinto ouvir-cadencia', 't-transpor': 'sequencia capotraste semitons', 't-triades': 'montar ouvir relogio maior-para-menor', 't-campo': 'grau qual-tom intruso tipos',
  't-figuras': 'completar quantas-cabem pontuada', 't-bpm': 'batida colcheia compassos',
}

describe('quem já estava na estrada', () => {
  const feita = { status: 'feita' as const, palhetas: 3, em: 1 }
  const antigo: Save = {
    ...EMPTY, comecou: true, fas: 5000,
    lessons: Object.fromEntries(TURNE.map((id) => [id, feita])), teoria: Object.fromEntries(Object.keys(TEORIA).map((id) => [id, { palhetas: 3, em: 1 }])),
    trofeus: { colete: 1, teoria: 1, teoria5: 1, primeiro: 1, perfeito: 1 },
  }
  beforeEach(() => useStore.getState().restore(antigo))

  it('nenhuma lição ou pergunta antiga sumiu, e a ordem entre elas é a mesma', () => {
    expect(LESSONS.map((l) => l.id).filter((id) => TURNE.includes(id))).toEqual(TURNE)
    expect(THEORY.map((l) => l.id).filter((id) => TEORIA[id])).toEqual(Object.keys(TEORIA))
    for (const l of THEORY) for (const k of (TEORIA[l.id] ?? '').split(' ').filter(Boolean)) expect(Object.keys(l.perguntas), l.id).toContain(k)
  })
  it('os troféus de completar tudo ficam, mesmo com lições novas em aberto', () => {
    expect(LESSONS.length).toBeGreaterThan(TURNE.length)
    useStore.getState().finishLesson('aranha', 1)
    useStore.getState().finishTheory('t-doze', 1)
    expect(useStore.getState().trofeus).toMatchObject({ colete: 1, teoria: 1 })
    expect(useStore.getState().avisos.filter((a) => a.tipo === 'trofeu')).toEqual([])
  })
  it('as novas aparecem como próxima, da primeira à última, sem repetir as feitas', () => {
    const lessons = { ...antigo.lessons }
    const caminho: string[] = []
    for (let l = nextLesson(lessons); l; l = nextLessonAfter(l.id, lessons)) {
      lessons[l.id] = feita
      caminho.push(l.id)
    }
    expect(caminho).toEqual(LESSONS.map((l) => l.id).filter((id) => !TURNE.includes(id)))
    expect(nextTheoryAfter('t-intervalos', antigo.teoria)?.id).toBe('t-harmonicos')
    expect(nextLessonAfter('show-festival', {})?.id).toBe('conheca')
  })
})

describe('texto', () => {
  const falas = (x: unknown): string[] => (typeof x === 'string' ? [x] : Array.isArray(x) ? x.flatMap(falas) : x && typeof x === 'object' ? Object.values(x).flatMap(falas) : [])
  const r = rng(21)
  const tudo = [
    ...STAGES.flatMap((s) => [s.nome, s.objetivo, ...s.lessons.flatMap((l) => [l.titulo, l.resumo, ...l.steps.flatMap((p) => falas('chart' in p ? [p.titulo, p.texto] : p))])]),
    ...THEMES.flatMap((t) => [t.nome, t.objetivo, ...t.lessons.flatMap((l) => [l.titulo, l.resumo, ...falas(l.cartoes), ...Object.values(l.perguntas).flatMap((f) => Array.from({ length: 20 }, () => falas(f(r))).flat())])]),
    ...EXERCICIOS.flatMap((e) => [e.nome, e.resumo, e.dica]),
  ]
  it('sem travessão, seta, ponto no meio da linha nem palavra gritada', () => {
    for (const t of tudo) {
      expect(t).not.toMatch(/[—–·•→←⇒]/)
      // Graus em algarismo romano são a única palavra toda em maiúsculas.
      expect(t.match(/\p{Lu}{3,}/gu)?.filter((w) => !/^[IV]+$/.test(w)) ?? [], t).toEqual([])
    }
  })
})

describe('acordes escritos a partir da escala', () => {
  const caudas: ChordTail[] = ['', 'm', '7', '7M', 'm7', 'm7(♭5)']
  it('têm as mesmas notas que o leitor de cifras entende', () => {
    for (const k of ['C', 'G', 'D', 'A', 'E', 'F', 'B♭', 'E♭', 'F♯']) for (const x of caudas) expect(spellChord(k, x).map(pitch), k + x).toEqual(chordTones(parseChordName(k + x)!))
  })
  it('sétimas do campo só usam notas do tom', () => {
    for (const k of ['C', 'G', 'E♭', 'A']) {
      const s = spellScale(k, 'maior')
      s.forEach((n, i) => expect(s, `${k} ${n}${SEVENTHS[i]}`).toEqual(expect.arrayContaining(spellChord(n, SEVENTHS[i]))))
    }
    expect(dominantOf('C')).toBe('G7')
    expect(chordOffsets('7')).toEqual([0, 4, 7, 10])
  })
})

describe('perguntas novas, conferidas por outro caminho', () => {
  const vezes = (id: string, k: string, f: (q: Question) => void) => {
    const r = rng(13)
    const make = THEORY.find((l) => l.id === id)!.perguntas[k]
    for (let i = 0; i < 200; i++) f(make(r))
  }
  const notas = (acorde: string) => chordTones(parseChordName(acorde)!)
  const certa = (q: Question) => (q.t === 'escolha' ? q.opcoes[q.certa] : '')
  const erradas = (q: Question) => (q.t === 'escolha' ? q.opcoes.filter((_, i) => i !== q.certa) : [])

  it('duas opções nunca são o mesmo acorde ou a mesma nota com outro nome', () => {
    const r = rng(17)
    for (const l of THEORY) for (const [k, make] of Object.entries(l.perguntas)) for (let i = 0; i < 80; i++) {
      const q = make(r)
      if (q.t !== 'escolha' || !q.opcoes.every((o) => parseChordName(o))) continue
      expect(new Set(q.opcoes.map((o) => JSON.stringify(parseChordName(o)))).size, `${l.id}#${k} ${q.opcoes}`).toBe(q.opcoes.length)
    }
  })
  it('dominante: a certa tem o trítono que se fecha na tônica, as erradas não', () => {
    const puxa = (acorde: string, t: number) => notas(acorde).includes(mod12(t - 1)) && notas(acorde).includes(mod12(t + 5)) && parseChordName(acorde)!.quality === '7'
    vezes('t-tensao', 'dominante', (q) => {
      const t = pitch(/para (\S+)\?/.exec(q.pergunta)![1])
      expect(puxa(certa(q), t)).toBe(true)
      for (const e of erradas(q)) expect(puxa(e, t), `${q.pergunta} ${e}`).toBe(false)
    })
    vezes('t-tensao', 'resolve', (q) => {
      const v = q.pergunta.split(' ')[0]
      expect(puxa(v, pitch(certa(q)))).toBe(true)
      for (const e of erradas(q)) expect(puxa(v, pitch(e))).toBe(false)
    })
  })
  it('trítono: as duas notas pedidas estão no acorde, a 6 semitons', () => vezes('t-tensao', 'tritono', (q) => {
    if (q.t !== 'teclado') throw new Error('tipo')
    expect(mod12(q.alvo[1] - q.alvo[0])).toBe(6)
    for (const p of q.alvo) expect(notas(/em (\S+)$/.exec(q.pergunta)![1])).toContain(p)
  }))
  it('emprestado: só a certa está fora do tom maior e dentro do menor', () => vezes('t-emprestados', 'emprestado', (q) => {
    const k = /para uma música em (\S+) maior/.exec(q.pergunta)![1]
    const maior = spellScale(k, 'maior').map(pitch)
    const menor = spellScale(k, 'menor').map(pitch)
    expect(notas(certa(q)).every((n) => menor.includes(n))).toBe(true)
    expect(notas(certa(q)).every((n) => maior.includes(n))).toBe(false)
    for (const e of erradas(q)) expect(notas(e).every((n) => maior.includes(n)), e).toBe(true)
  }))
  it('nota de fora: existe uma só', () => vezes('t-secundarias', 'nota-de-fora', (q) => {
    const [, acorde, k] = /de (\S+) não pertence a (\S+) maior/.exec(q.pergunta)!
    const tom = spellScale(k, 'maior').map(pitch)
    expect(q.t === 'teclado' && q.alvo).toEqual(notas(acorde).filter((n) => !tom.includes(n)))
    expect(q.t === 'teclado' && q.alvo.length).toBe(1)
  }))
  it('família: a certa divide duas notas com a representante, as erradas são de outra', () => vezes('t-progressoes', 'familia', (q) => {
    const k = /Em (\S+) maior/.exec(q.pergunta)![1]
    const f = harmonicField(k)
    const dono = q.pergunta.includes('casa') ? [0, 5] : q.pergunta.includes('passeio') ? [1, 3] : [4]
    expect(dono.map((i) => f[i])).toContain(certa(q))
    for (const e of erradas(q)) expect(dono.map((i) => f[i])).not.toContain(e)
  }))
  it('harmônico: a certa é múltiplo inteiro e as erradas não', () => vezes('t-harmonicos', 'multiplo', (q) => {
    const f = Number(/de (\d+) Hz/.exec(q.pergunta)![1])
    expect(parseFloat(certa(q)) % f).toBe(0)
    for (const e of erradas(q)) expect(parseFloat(e) % f).not.toBe(0)
  }))
  it('repetir de ouvido: o que toca é o que se pede', () => {
    vezes('t-ouvir-saltos', 'imitar', (q) => expect(q.t === 'teclado' && q.ouvir!.map(([m]) => mod12(m))).toEqual(q.t === 'teclado' && q.alvo))
    vezes('t-ouvir-acordes', 'baixo', (q) => expect(q.t === 'teclado' && q.ouvir!.map(([m]) => mod12(m))).toEqual(q.t === 'teclado' && q.alvo))
  })
  it('compasso: as figuras oferecidas sempre fecham a conta', () => {
    for (const id of ['t-tercinas', 't-impares']) vezes(id, 'completar', (q) => {
      if (q.t !== 'compasso') throw new Error('tipo')
      expect(((q.alvo - q.cheio.reduce((a, b) => a + b, 0)) * 4) % 1).toBe(0)
    })
  })
})

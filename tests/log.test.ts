import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { destino, fracos, golpes, recente, somar, type Evento, type Habilidade } from '../src/log/eventos'

const nota = (x: Partial<Extract<Evento, { tipo: 'nota' }>> = {}): Evento => ({
  tipo: 'nota', tid: 't', i: 0, tempo: 0, compasso: 0, alvo: { acorde: 'F', notas: [{ corda: 0, casa: 1, dedo: 1 }] }, anterior: 'C', v: 'erro', motivo: 'nota', soou: 'Fm', desvio: 12, bpm: 80, modo: 'mic', ouvindo: true, ...x,
})
const junta = (es: Evento[]) => {
  const m = new Map<string, Habilidade>()
  es.forEach((e, t) => golpes(e).forEach((g) => m.set(g.k, somar(m.get(g.k), g, t))))
  return m
}

describe('registro de treino', () => {
  it('conta igual ao banco (api/testdata, o mesmo arquivo do teste em Go)', async () => {
    const eventos = JSON.parse(readFileSync('api/testdata/golpes.json', 'utf8')) as Evento[]
    const daqui = [...junta(eventos).values()].map(({ primeira: _p, ultima: _u, ...h }) => h).sort((a, b) => (a.k < b.k ? -1 : 1))
    await expect(JSON.stringify(daqui, null, 1) + '\n').toMatchFileSnapshot('../api/testdata/habilidades.json')
  })
  it('nota achada no braço conta, na tela ou ouvida', () => {
    const e: Evento = { tipo: 'braco', corda: 6, nota: 'G', casa: 3, como: 'tela', ok: false, soou: 'F', ms: 900 }
    expect(junta([e, { ...e, ok: true, soou: undefined }]).get('nota:6/G')).toMatchObject({ n: 2, certas: 1, soou: { F: 1 } })
    expect(destino('nota:6/G')).toEqual(['treino', 'notas'])
  })
  it('uma nota ouvida conta para o acorde, a troca e o ritmo', () => {
    expect(golpes(nota()).map((g) => g.k)).toEqual(['ritmo:guitarra', 'acorde:F', 'troca:C>F'])
    expect(golpes(nota({ anterior: 'F' })).map((g) => g.k)).not.toContain('troca:F>F')
    expect(golpes(nota({ alvo: { notas: [{ corda: 1, casa: 2, dedo: 2 }], tecnica: 'pm' }, anterior: undefined })).map((g) => g.k)).toEqual(['ritmo:guitarra', 'casa:5/2', 'tecnica:pm'])
  })
  it('bater no ritmo não prova nada sobre o acorde', () => expect(golpes(nota({ modo: 'toque', v: 'otimo' })).map((g) => g.k)).toEqual(['ritmo:toque']))
  it('autoavaliação nunca vira estatística de acerto', () => {
    expect(golpes({ tipo: 'acorde', acorde: 'F', como: 'autoavaliado', ok: true, ms: 0 })).toEqual([])
    expect(golpes({ tipo: 'autoavaliacao', alvo: 'acorde:F', nota: 1 })).toEqual([])
  })
  it('silêncio desde o começo é cabo solto, não erro', () => expect(golpes(nota({ ouvindo: false, motivo: 'silencio' }))).toEqual([]))
  it('soma acertos, motivos e desvio médio', () => {
    const h = junta([nota(), nota({ v: 'bom', motivo: 'atrasado', soou: undefined, desvio: 120 }), nota({ v: 'otimo', motivo: undefined, soou: undefined, desvio: 0 })]).get('acorde:F')!
    expect(h).toMatchObject({ n: 3, certas: 2, quase: 1, ultimas: '011', motivos: { nota: 1, atrasado: 1 }, soou: { Fm: 1 }, medidos: 3 })
    expect(h.desvio).toBeCloseTo(44)
  })
  it('guarda só as 30 últimas para o acerto recente', () => {
    const h = junta([...Array(40).fill(nota()), ...Array(30).fill(nota({ v: 'otimo', soou: undefined }))]).get('acorde:F')!
    expect([h.n, h.ultimas.length, recente(h)]).toEqual([70, 30, 1])
  })
  it('acusa o F que sempre falha, mas não com três tentativas', () => {
    const ruim = [...junta(Array(12).fill(nota())).values()]
    expect(fracos(ruim, 'acorde').map((h) => h.k)).toEqual(['acorde:F'])
    expect(fracos(ruim, 'troca').map((h) => h.k)).toEqual(['troca:C>F'])
    expect(fracos([...junta(Array(3).fill(nota())).values()], 'acorde')).toEqual([])
  })
  it('sabe para onde mandar treinar', () => {
    expect(destino('acorde:D/F#')).toEqual(['treino', 'cartas', 'foco', 'D/F#'])
    expect(destino('troca:C>F')).toEqual(['treino', 'trocas', 'C', 'F'])
    expect(destino('teoria:t-maior#receita')).toEqual(['teoria', 't-maior'])
    expect(destino('ritmo:toque')).toBeNull()
  })
})

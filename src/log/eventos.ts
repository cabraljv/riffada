import type { Reason, Verdict } from '../audio/judge'
import type { Deslize } from '../audio/parcial'
import type { Juiz } from '../music/evolucao'
import type { Mode } from '../audio/modo'

/**
 * Tudo que o app registra sobre o treino. Os eventos só são acrescentados, nunca reescritos.
 * Para mudar o formato de um tipo, aumente VERSAO e trate as duas formas na leitura.
 */
export const VERSAO = 1

export type Alvo = {
  acorde?: string
  /** Cordas de 0 (Mi grave) a 5; vazio em pergunta de teoria. */
  notas: { corda: number; casa: number; dedo: number }[]
  tecnica?: string
  palhetada?: 'd' | 'u'
}

export type Evento =
  | { tipo: 'sessao'; aparelho: { largura: number; altura: number; toque: boolean; idioma: string; fuso: string; app: boolean } }
  | { tipo: 'tela'; rota: string[]; ms: number }
  /** Cada vez que alguém aperta Tocar. `tid` liga as notas à tentativa. */
  | { tipo: 'tentativa'; tid: string; estilo: 'riff' | 'acordes'; modo: Mode; bpm: number; velocidade: number; compassos: number; eventos: number; trecho?: [number, number]; repetir: boolean; guia: boolean; bateria: boolean; clique: boolean; entrada: string; cabo: boolean; latencia: number }
  | { tipo: 'nota'; tid: string; i: number; tempo: number; compasso: number; alvo: Alvo; anterior?: string; v: Verdict; motivo?: Reason; soou?: string; desvio?: number; deslize?: Deslize; bpm: number; modo: Mode; ouvindo: boolean }
  | { tipo: 'fim'; tid: string; completa: boolean; nota: number | null; otimo: number; bom: number; erro: number; sequencia: number; ms: number }
  /** A pessoa se avaliou: nunca misturar com o que foi ouvido. */
  | { tipo: 'autoavaliacao'; tid?: string; alvo: string; nota: number }
  | { tipo: 'acorde'; acorde: string; como: 'ouvido' | 'autoavaliado'; ok: boolean; corda?: number; soou?: string; pulou?: boolean; ms: number }
  /** Achar uma nota no braço. `ok` só quando foi de primeira. Corda de 1 (Mi agudo) a 6 (Mi grave). */
  | { tipo: 'braco'; corda: number; nota: string; casa: number; como: 'ouvido' | 'tela'; ok: boolean; soou?: string; pulou?: boolean; ms: number }
  /** Uma rodada de um exercício do Treino, com o resultado que entra no histórico. */
  | { tipo: 'exercicio'; id: string; variante?: string; valor: number; unidade: 'bpm' | 'min' | 'pct'; juiz: Juiz; certas?: number; total?: number; obs?: string }
  | { tipo: 'troca'; de: string; para: string; como: 'ouvido' | 'toque'; trocas: number; segundos: number; intervalos: number[] }
  | { tipo: 'licao'; id: string; etapa: 'comecou' | 'passo' | 'terminou' | 'saiu'; passo?: number; /** Identifica o passo mesmo que a lição mude de ordem. */ chave?: string; nota?: number; ms?: number }
  | { tipo: 'teoria'; licao: string; habilidade: string; formato: string; pergunta: string; certa: boolean; ms: number }
  | { tipo: 'musica'; acao: 'adicionou' | 'editou' | 'excluiu' | 'arranjo'; id: string; titulo?: string; artista?: string; arranjo?: string; tom?: number | null; acordes?: string[] }
  | { tipo: 'ferramenta'; nome: string; ms: number; dados?: Record<string, number | string> }

export type Registro = Evento & {
  /** Identidade do evento: reenviar ao servidor não duplica. */
  eid: string
  versao: number
  /** Momento em milissegundos. */
  t: number
  /** Sessão: uma abertura do app, até 30 minutos parada. */
  sid: string
  /** De onde veio: a rota e o que a página quiser acrescentar (lição, passo, música). */
  em: { rota: string; [k: string]: string | number }
}

/** Contagem corrida de uma habilidade: "acorde:F", "troca:C>F", "casa:5/2", "nota:6/G", "teoria:t-maior#receita". */
export type Habilidade = {
  k: string
  n: number
  certas: number
  /** Entre as certas, as que saíram fora do tempo. */
  quase: number
  motivos: Partial<Record<Reason, number>>
  /** O que soou no lugar, quando errou a nota. */
  soou: Record<string, number>
  /** Desvio médio em ms: positivo é atraso. */
  desvio: number
  medidos: number
  /** Últimas 30 respostas, a mais nova por último: 1 certa, 0 errada. */
  ultimas: string
  primeira: number
  ultima: number
}

const nova = (k: string, t: number): Habilidade => ({ k, n: 0, certas: 0, quase: 0, motivos: {}, soou: {}, desvio: 0, medidos: 0, ultimas: '', primeira: t, ultima: t })

type Golpe = { k: string; ok: boolean; quase?: boolean; motivo?: Reason; soou?: string; desvio?: number }

/** Quais habilidades um evento exercita. Só entra o que foi conferido, nunca autoavaliação. */
export function golpes(e: Evento): Golpe[] {
  if (e.tipo === 'teoria') return [{ k: `teoria:${e.habilidade}`, ok: e.certa }]
  if (e.tipo === 'acorde') return e.como === 'ouvido' ? [{ k: `acorde:${e.acorde}`, ok: e.ok, ...(e.soou ? { soou: e.soou } : {}) }] : []
  if (e.tipo === 'braco') return [{ k: `nota:${e.corda}/${e.nota}`, ok: e.ok, ...(e.soou ? { soou: e.soou } : {}) }]
  // Sem nenhum som desde o começo, o problema é o cabo ou o volume.
  if (e.tipo !== 'nota' || !e.ouvindo) return []
  const base = { ok: e.v !== 'erro', quase: e.v === 'bom', motivo: e.motivo, soou: e.soou, desvio: e.desvio }
  // Batendo no ritmo, só o tempo foi conferido: não diz nada sobre o acorde ou a casa.
  if (e.modo !== 'mic') return [{ k: 'ritmo:toque', ...base }]
  const out: Golpe[] = [{ k: 'ritmo:guitarra', ...base }]
  if (e.alvo.acorde) {
    out.push({ k: `acorde:${e.alvo.acorde}`, ...base })
    if (e.anterior && e.anterior !== e.alvo.acorde) out.push({ k: `troca:${e.anterior}>${e.alvo.acorde}`, ...base })
  } else if (e.alvo.notas.length === 1) {
    const [n] = e.alvo.notas
    out.push({ k: `casa:${6 - n.corda}/${n.casa}`, ...base })
  }
  if (e.alvo.tecnica) out.push({ k: `tecnica:${e.alvo.tecnica}`, ...base })
  return out
}

export function somar(h: Habilidade | undefined, g: Golpe, t: number): Habilidade {
  const a = h ?? nova(g.k, t)
  const medidos = a.medidos + (g.desvio === undefined ? 0 : 1)
  return {
    ...a,
    n: a.n + 1,
    certas: a.certas + (g.ok ? 1 : 0),
    quase: a.quase + (g.quase ? 1 : 0),
    motivos: g.motivo ? { ...a.motivos, [g.motivo]: (a.motivos[g.motivo] ?? 0) + 1 } : a.motivos,
    soou: g.soou && !g.ok ? { ...a.soou, [g.soou]: (a.soou[g.soou] ?? 0) + 1 } : a.soou,
    desvio: g.desvio === undefined ? a.desvio : a.desvio + (g.desvio - a.desvio) / medidos,
    medidos,
    ultimas: (a.ultimas + (g.ok ? '1' : '0')).slice(-30),
    ultima: t,
  }
}

/** Acerto recente, de 0 a 1. */
export const recente = (h: Habilidade) => (h.ultimas ? [...h.ultimas].filter((c) => c === '1').length / h.ultimas.length : 0)

/** Pontos fracos de um tipo, do pior para o melhor. Exige amostra: três erros não provam nada. */
export const fracos = (all: Habilidade[], prefixo: string, minimo = 8, corte = 0.75) =>
  all.filter((h) => h.k.startsWith(`${prefixo}:`) && h.ultimas.length >= minimo && recente(h) < corte).sort((a, b) => recente(a) - recente(b) || b.n - a.n)

/** Para onde mandar a pessoa treinar uma habilidade. null quando ainda não há tela para isso. */
export function destino(k: string): string[] | null {
  const [tipo, resto] = [k.slice(0, k.indexOf(':')), k.slice(k.indexOf(':') + 1)]
  if (tipo === 'acorde') return ['treino', 'cartas', 'foco', resto]
  if (tipo === 'troca') return ['treino', 'trocas', ...resto.split('>')]
  if (tipo === 'nota') return ['treino', 'notas']
  if (tipo === 'teoria') return ['teoria', resto.split('#')[0]]
  return null
}

import { accidentals, DEGREES, FIFTHS, FLATS, harmonicField, INTERVALS, MAJOR_KEYS, mod12, orbit, pitch, relativeMinor, SCALES, scalePitches, SHARPS, spellScale, type ScaleId } from '../music/escalas'
import type { IconName, PatchShape } from './types'

/** Som para ouvir: lista de grupos de notas (midi) tocados em sequência. */
export type Clip = number[][]
export type Question =
  | { t: 'escolha'; pergunta: string; opcoes: string[]; certa: number; explica: string; ouvir?: Clip }
  /** Tocar teclas. `ordem` exige a sequência; senão vale o conjunto. */
  | { t: 'teclado'; pergunta: string; alvo: number[]; ordem: boolean; dado?: number[]; explica: string }
  | { t: 'relogio'; pergunta: string; alvo: number[]; dado?: number[]; explica: string }
  | { t: 'numero'; pergunta: string; certa: number; sufixo?: string; explica: string }
  | { t: 'montar'; pergunta: string; pecas: string[]; certa: string[]; explica: string }
  /** Encher o compasso com figuras até somar `alvo` tempos. */
  | { t: 'compasso'; pergunta: string; alvo: number; cheio: number[]; explica: string }

export type Demo =
  | { t: 'piano'; notas: number[]; rotulos?: string[] }
  | { t: 'relogio'; notas: number[]; ligar?: 'poligono' | 'quintas' }
  | { t: 'onda' }
  | { t: 'passos'; escala: ScaleId; tonica: string }
  | { t: 'figuras' }
export type Card = { titulo: string; texto: string[]; demo?: Demo; ouvir?: { nome: string; clip: Clip }[] }
export type TheoryLesson = {
  id: string; titulo: string; resumo: string; icon: IconName; patch: PatchShape
  cartoes: Card[]
  /** O nome de cada pergunta vai para o histórico de treino: nunca troque nem reaproveite, só acrescente. */
  perguntas: Record<string, (r: Rng) => Question>
}
export type Theme = { id: string; nome: string; objetivo: string; cor: string; lessons: TheoryLesson[] }

export type Rng = () => number
/** Sorteio com semente, para os testes poderem repetir. */
export const rng = (seed: number): Rng => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const int = (r: Rng, a: number, b: number) => a + Math.floor(r() * (b - a + 1))
const pick = <T,>(r: Rng, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)]
const shuffle = <T,>(r: Rng, xs: readonly T[]): T[] => {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
/** Múltipla escolha com a resposta certa e distratores plausíveis, sem repetir. */
const choice = (r: Rng, pergunta: string, certa: string, erradas: string[], explica: string, ouvir?: Clip): Question => {
  const opcoes = shuffle(r, [certa, ...shuffle(r, [...new Set(erradas)].filter((x) => x !== certa)).slice(0, 3)])
  return { t: 'escolha', pergunta, opcoes, certa: opcoes.indexOf(certa), explica, ...(ouvir ? { ouvir } : {}) }
}
const both = (p: number) => (SHARPS[p] === FLATS[p] ? SHARPS[p] : `${SHARPS[p]} ou ${FLATS[p]}`)
const plural = (n: number, um: string, mais: string) => `${n} ${n === 1 ? um : mais}`
const run = (root: number, id: ScaleId): Clip => {
  let m = root
  return [[m], ...SCALES[id].passos.map((s) => [(m += s)])]
}
const KEYS = ['C', 'G', 'D', 'A', 'E', 'F', 'B♭', 'E♭']

const notas: Theme = {
  id: 'notas', nome: 'Notas', cor: '#2cc5a5', objetivo: 'Os doze sons que existem e o que faz um ser mais agudo que o outro.',
  lessons: [
    {
      id: 't-doze', titulo: 'Doze sons', resumo: 'Sete nomes e cinco vizinhos', icon: 'piano', patch: 'escudo',
      cartoes: [
        { titulo: 'Só existem doze', texto: ['Dó, Ré, Mi, Fá, Sol, Lá, Si. Em cifra: C, D, E, F, G, A, B. São as teclas brancas.', 'Entre elas moram cinco teclas pretas. Subindo um degrau você põe ♯ (sustenido), descendo põe ♭ (bemol). O mesmo som pode ter dois nomes: C♯ e D♭ são a mesma tecla.'], demo: { t: 'piano', notas: [0, 2, 4, 5, 7, 9, 11] } },
        { titulo: 'Onde falta a tecla preta', texto: ['Entre Mi e Fá não há preta. Entre Si e Dó também não. Esses pares já são vizinhos colados.', 'Guarde essa assimetria: é ela que dá forma às escalas.'], demo: { t: 'piano', notas: [4, 5, 11, 0] } },
      ],
      perguntas: {
        tecla: (r) => { const p = int(r, 0, 11); const nome = r() < 0.5 ? SHARPS[p] : FLATS[p]; return { t: 'teclado', pergunta: `Toque a nota ${nome}`, alvo: [p], ordem: false, explica: `${both(p)} fica ali.` } },
        enarmonia: (r) => { const p = pick(r, [1, 3, 6, 8, 10]); return choice(r, `Qual é o outro nome de ${SHARPS[p]}?`, FLATS[p], [1, 3, 6, 8, 10].map((x) => FLATS[x]), `${SHARPS[p]} é um degrau acima de ${SHARPS[p - 1]}, e ${FLATS[p]} é um degrau abaixo de ${SHARPS[mod12(p + 1)]}. A tecla é a mesma.`) },
        'sem-preta': (r) => choice(r, 'Entre quais notas não existe tecla preta?', pick(r, ['Mi e Fá', 'Si e Dó']), ['Dó e Ré', 'Fá e Sol', 'Lá e Si', 'Ré e Mi', 'Sol e Lá'], 'Mi com Fá e Si com Dó já são vizinhos: não cabe nada no meio.'),
        cifra: (r) => { const p = pick(r, [0, 2, 4, 5, 7, 9, 11]); const n: Record<number, string> = { 0: 'Dó', 2: 'Ré', 4: 'Mi', 5: 'Fá', 7: 'Sol', 9: 'Lá', 11: 'Si' }; return choice(r, `Na cifra, ${n[p]} é qual letra?`, SHARPS[p], ['C', 'D', 'E', 'F', 'G', 'A', 'B'], 'A ordem das letras começa em Lá: A é Lá, B é Si, C é Dó.') },
      },
    },
    {
      id: 't-oitava', titulo: 'Som é número', resumo: 'Frequência, oitava e a raiz doze de dois', icon: 'diapasao', patch: 'circulo',
      cartoes: [
        { titulo: 'Agudo é vibrar mais', texto: ['Uma nota é algo vibrando muitas vezes por segundo. Essa contagem é a frequência, em hertz. O Lá do diapasão vibra 440 vezes.', 'Dobre a frequência e você ouve a mesma nota, mais aguda. Isso é uma oitava: 220, 440, 880.'], demo: { t: 'onda' }, ouvir: [{ nome: 'Lá 220 e Lá 440', clip: [[57], [69], [57, 69]] }] },
        { titulo: 'Doze passos iguais', texto: ['A oitava é dividida em doze passos que multiplicam sempre pelo mesmo número. Doze multiplicações têm que dar 2, então cada passo vale a raiz doze de 2, cerca de 1,0595.', 'Fórmula: f = 440 × 2^(n/12), em que n é quantos degraus você está acima do Lá.'] },
      ],
      perguntas: {
        'oitava-hz': (r) => { const f = pick(r, [110, 220, 440, 330, 262, 196]); const up = r() < 0.5; return { t: 'numero', pergunta: `Uma nota vibra a ${f} Hz. Quantos hertz tem a oitava ${up ? 'de cima' : 'de baixo'}?`, certa: up ? f * 2 : f / 2, sufixo: 'Hz', explica: `Oitava ${up ? 'acima dobra' : 'abaixo divide por dois'}: ${f} ${up ? '× 2' : '÷ 2'} = ${up ? f * 2 : f / 2}.` } },
        'subir-oitavas': (r) => { const k = int(r, 2, 4); return { t: 'numero', pergunta: `Partindo de 110 Hz, quantos hertz depois de subir ${k} oitavas?`, certa: 110 * 2 ** k, sufixo: 'Hz', explica: `Cada oitava dobra: 110 × 2^${k} = ${110 * 2 ** k}.` } },
        'raiz-doze': (r) => choice(r, 'Por que cada semitom multiplica a frequência por cerca de 1,0595?', 'Porque doze vezes isso, multiplicando, dá 2', ['Porque 1,0595 × 12 dá 440', 'Porque é a metade de um tom', 'Porque foi medido no primeiro piano'], '1,0595 multiplicado por ele mesmo doze vezes dá 2, que é exatamente uma oitava.'),
        'ouvir-aguda': (r) => { const a = int(r, 52, 70); const d = pick(r, [-9, -7, -5, 4, 7, 9]); return choice(r, 'Ouça as duas notas. A segunda é mais aguda ou mais grave?', d > 0 ? 'Mais aguda' : 'Mais grave', ['Mais aguda', 'Mais grave', 'Igual'], d > 0 ? 'A segunda vibra mais rápido.' : 'A segunda vibra mais devagar.', [[a], [a + d]]) },
        'ouvir-oitava': (r) => { const a = int(r, 50, 62); const oct = r() < 0.5; const b = a + (oct ? 12 : pick(r, [10, 11, 13, 9])); return choice(r, 'É uma oitava?', oct ? 'Sim, é a mesma nota' : 'Não', ['Sim, é a mesma nota', 'Não'], oct ? 'As duas se fundem: uma vibra exatamente o dobro da outra.' : `Aqui são ${b - a} semitons, e a oitava tem 12.`, [[a], [b], [a, b]]) },
      },
    },
  ],
}

const distancias: Theme = {
  id: 'distancias', nome: 'Distâncias', cor: '#ffc629', objetivo: 'Medir o espaço entre duas notas. Todo o resto é feito disso.',
  lessons: [
    {
      id: 't-tom', titulo: 'Tom e semitom', resumo: 'A menor distância e o dobro dela', icon: 'braco', patch: 'losango',
      cartoes: [
        { titulo: 'Contando degraus', texto: ['Semitom é ir para a tecla vizinha, branca ou preta. Tom são dois semitons.', 'De Dó a Ré há um tom, porque existe a preta no meio. De Mi a Fá há só um semitom.', 'Na guitarra é ainda mais simples: uma casa é um semitom.'], demo: { t: 'piano', notas: [0, 2, 4, 5] }, ouvir: [{ nome: 'Semitom', clip: [[64], [65]] }, { nome: 'Tom', clip: [[60], [62]] }] },
      ],
      perguntas: {
        'subir-semitons': (r) => { const a = int(r, 0, 11); const n = pick(r, [1, 2, 2, 3, 4]); return { t: 'teclado', pergunta: `Suba ${plural(n, 'semitom', 'semitons')} a partir de ${SHARPS[a]}`, alvo: [mod12(a + n)], ordem: false, dado: [a], explica: `${SHARPS[a]} mais ${n} é ${both(mod12(a + n))}.` } },
        'descer-tons': (r) => { const a = int(r, 0, 11); const n = int(r, 1, 3); return { t: 'teclado', pergunta: `Desça ${plural(n, 'tom', 'tons')} a partir de ${FLATS[a]}`, alvo: [mod12(a - 2 * n)], ordem: false, dado: [a], explica: `${plural(n, 'tom é', 'tons são')} ${2 * n} semitons: chega em ${both(mod12(a - 2 * n))}.` } },
        naturais: (r) => { const i = int(r, 0, 6); const w = ['C', 'D', 'E', 'F', 'G', 'A', 'B']; const d = mod12(pitch(w[(i + 1) % 7]) - pitch(w[i])); return choice(r, `Qual a distância de ${w[i]} até ${w[(i + 1) % 7]}?`, d === 1 ? 'Um semitom' : 'Um tom', ['Um semitom', 'Um tom', 'Um tom e meio'], d === 1 ? 'Não há tecla preta entre elas.' : 'Há uma tecla preta no meio, então são dois semitons.') },
        'ouvir-tom': (r) => { const a = int(r, 55, 68); const d = pick(r, [1, 2]); return choice(r, 'Ouça. É semitom ou tom?', d === 1 ? 'Semitom' : 'Tom', ['Semitom', 'Tom'], d === 1 ? 'Bem apertado, como o tema de Tubarão.' : 'Um passo mais folgado, como o começo da escala maior.', [[a], [a + d], [a], [a + d]]) },
      },
    },
    {
      id: 't-relogio', titulo: 'O relógio de doze', resumo: 'Somar notas é somar horas', icon: 'relogio', patch: 'circulo',
      cartoes: [
        { titulo: 'Depois do 11 vem o 0', texto: ['Dê um número a cada nota: C é 0, C♯ é 1, até B, que é 11. Depois do 11 volta para o 0, como num relógio.', 'Subir uma distância é somar. Passou de 12? Subtraia 12. Lá é 9; uma quinta acima é 9 + 7 = 16, e 16 − 12 = 4, que é Mi.', 'O nome disso na matemática é aritmética módulo 12.'], demo: { t: 'relogio', notas: [9, 4] } },
      ],
      perguntas: {
        soma: (r) => { const a = int(r, 4, 11); const b = int(r, 3, 11); return { t: 'numero', pergunta: `Quanto é ${a} + ${b} no relógio de 12 notas?`, certa: mod12(a + b), explica: a + b >= 12 ? `${a} + ${b} = ${a + b}, e ${a + b} − 12 = ${a + b - 12}.` : `${a} + ${b} = ${a + b}, que ainda cabe no relógio.` } },
        marcar: (r) => { const a = int(r, 0, 11); const n = pick(r, [3, 4, 5, 7, 9]); return { t: 'relogio', pergunta: `Marque a nota ${n} semitons acima de ${SHARPS[a]}`, alvo: [mod12(a + n)], dado: [a], explica: `${a} + ${n} = ${a + n}${a + n >= 12 ? `, menos 12 dá ${a + n - 12}` : ''}: ${both(mod12(a + n))}.` } },
        orbita: (r) => { const k = pick(r, [2, 3, 4, 6]); return { t: 'numero', pergunta: `Pulando de ${k} em ${k} no relógio, quantas notas diferentes você visita até voltar ao começo?`, certa: orbit(k), explica: `12 ÷ ${k} = ${orbit(k)}. ${k === 2 ? 'É a escala de tons inteiros.' : k === 3 ? 'São as notas do acorde diminuto.' : k === 4 ? 'São as notas do acorde aumentado.' : 'Só o trítono: metade do relógio.'}` } },
        distancia: (r) => { const a = int(r, 0, 11); const b = mod12(a + int(r, 1, 11)); return { t: 'numero', pergunta: `Quantos semitons subindo de ${SHARPS[a]} (${a}) até ${SHARPS[b]} (${b})?`, certa: mod12(b - a), explica: b >= a ? `${b} − ${a} = ${b - a}.` : `${b} − ${a} é negativo, então some 12: ${b + 12} − ${a} = ${mod12(b - a)}.` } },
      },
    },
    {
      id: 't-intervalos', titulo: 'Intervalos', resumo: 'O nome de cada distância e a cara de cada uma', icon: 'fone', patch: 'hexagono',
      cartoes: [
        { titulo: 'Distâncias com nome', texto: ['3 semitons é a terça menor, 4 é a terça maior. 5 é a quarta, 7 é a quinta, 12 é a oitava.', 'Cada uma tem personalidade: a quinta é sólida, a terça maior é alegre, a menor é triste e o trítono, com 6, incomoda.'], demo: { t: 'relogio', notas: [0, 3, 4, 5, 6, 7] }, ouvir: [{ nome: 'Terça menor', clip: [[60], [63], [60, 63]] }, { nome: 'Terça maior', clip: [[60], [64], [60, 64]] }, { nome: 'Trítono', clip: [[60], [66], [60, 66]] }, { nome: 'Quinta', clip: [[60], [67], [60, 67]] }] },
        { titulo: 'Por que a quinta soa firme', texto: ['Quando duas notas vibram em proporção simples, as ondas se encaixam. A quinta é quase 3 para 2: a cada três vibrações de uma, a outra faz duas.', 'Confira: 2^(7/12) dá 1,498, coladinho em 1,5. O trítono dá 1,414, a raiz de 2, e não encaixa em nada.', 'É por isso que power chord, só tônica e quinta, aguenta distorção.'] },
      ],
      perguntas: {
        nome: (r) => { const n = int(r, 1, 11); return choice(r, `Como se chama a distância de ${plural(n, 'semitom', 'semitons')}?`, INTERVALS[n], INTERVALS.slice(1, 12), `${plural(n, 'semitom é', 'semitons são')} uma ${INTERVALS[n]}.`.replace('uma trítono', 'um trítono')) },
        semitons: (r) => { const n = pick(r, [3, 4, 5, 7, 9, 10]); return { t: 'numero', pergunta: `Quantos semitons tem uma ${INTERVALS[n]}?`, certa: n, explica: `Uma ${INTERVALS[n]} tem ${n} semitons.` } },
        tocar: (r) => { const a = int(r, 0, 11); const n = pick(r, [3, 4, 5, 7]); return { t: 'teclado', pergunta: `Toque a ${INTERVALS[n]} acima de ${SHARPS[a]}`, alvo: [mod12(a + n)], ordem: false, dado: [a], explica: `${n} semitons acima de ${SHARPS[a]} está ${both(mod12(a + n))}.` } },
        ouvir: (r) => { const set = pick(r, [[3, 4], [4, 7], [6, 7], [5, 7], [3, 7, 12], [4, 6, 12]]); const n = pick(r, set); const a = int(r, 52, 64); return choice(r, 'Que intervalo é este?', INTERVALS[n], set.map((x) => INTERVALS[x]), `São ${n} semitons: ${INTERVALS[n]}.`, [[a], [a + n], [a, a + n]]) },
      },
    },
  ],
}

const escalas: Theme = {
  id: 'escalas', nome: 'Escalas', cor: '#f0453a', objetivo: 'Escolher algumas das doze notas. A escolha é o clima da música.',
  lessons: [
    {
      id: 't-maior', titulo: 'Escala maior', resumo: 'A receita 2 2 1 2 2 2 1', icon: 'estrela', patch: 'escudo',
      cartoes: [
        { titulo: 'Uma receita de passos', texto: ['Comece em qualquer nota e ande: tom, tom, semitom, tom, tom, tom, semitom. Em números: 2 2 1 2 2 2 1.', 'Some: 2 + 2 + 1 + 2 + 2 + 2 + 1 = 12. Tem que dar 12, senão você não volta para casa.'], demo: { t: 'passos', escala: 'maior', tonica: 'C' }, ouvir: [{ nome: 'Dó maior', clip: run(60, 'maior') }] },
        { titulo: 'Cada letra uma vez', texto: ['Em Fá maior a quarta nota é Si bemol, não Lá sustenido, mesmo sendo a mesma tecla. A regra é usar cada letra uma vez só: F G A B♭ C D E.'], demo: { t: 'passos', escala: 'maior', tonica: 'F' } },
      ],
      perguntas: {
        tocar: (r) => { const k = pick(r, KEYS); return { t: 'teclado', pergunta: `Toque a escala de ${k} maior, em ordem, começando em ${k}`, alvo: scalePitches(pitch(k), 'maior'), ordem: true, dado: [pitch(k)], explica: `${spellScale(k, 'maior').join(' ')}. Os passos são 2 2 1 2 2 2 1.` } },
        receita: () => ({ t: 'montar', pergunta: 'Monte a receita da escala maior', pecas: ['tom', 'tom', 'tom', 'tom', 'tom', 'semitom', 'semitom'], certa: ['tom', 'tom', 'semitom', 'tom', 'tom', 'tom', 'semitom'], explica: 'Tom, tom, semitom, tom, tom, tom, semitom.' }),
        'nota-que-falta': (r) => { const k = pick(r, KEYS); const s = spellScale(k, 'maior'); const i = int(r, 2, 6); return choice(r, `Que nota falta em ${k} maior? ${s.map((n, j) => (j === i ? '__' : n)).join(' ')}`, s[i], [SHARPS[mod12(pitch(s[i]) + 1)], FLATS[mod12(pitch(s[i]) - 1)], SHARPS[mod12(pitch(s[i]) + 2)], FLATS[mod12(pitch(s[i]) - 2)]].filter((x) => pitch(x) !== pitch(s[i])), `De ${s[i - 1]} até a próxima são ${plural(SCALES.maior.passos[i - 1], 'semitom', 'semitons')}: ${s[i]}.`) },
        grafia: (r) => { const k = pick(r, ['F', 'B♭', 'E♭', 'D', 'A', 'E']); const s = spellScale(k, 'maior'); const bad = s.map((n) => (n.length > 1 ? (n.includes('♭') ? SHARPS : FLATS)[pitch(n)] : n)); return choice(r, `Qual é a grafia certa de ${k} maior?`, s.join(' '), [bad.join(' '), spellScale(k, 'menor').join(' '), spellScale(k, 'mixolidio').join(' ')], 'Cada letra aparece uma vez, sem repetir nem pular.') },
      },
    },
    {
      id: 't-menor', titulo: 'Escala menor', resumo: 'As mesmas notas, outra casa', icon: 'caveira', patch: 'caixao',
      cartoes: [
        { titulo: 'A receita menor', texto: ['Os passos agora são 2 1 2 2 1 2 2. O semitom chega cedo, entre a segunda e a terceira nota, e é isso que escurece.'], demo: { t: 'passos', escala: 'menor', tonica: 'A' }, ouvir: [{ nome: 'Lá maior', clip: run(57, 'maior') }, { nome: 'Lá menor', clip: run(57, 'menor') }] },
        { titulo: 'O relativo', texto: ['Lá menor usa exatamente as notas de Dó maior. Muda só a nota que é a casa.', 'Todo tom maior tem um menor escondido três semitons abaixo. Dó é 0, e 0 − 3 = −3, que no relógio é 9: Lá.'], demo: { t: 'relogio', notas: [0, 2, 4, 5, 7, 9, 11], ligar: 'poligono' } },
      ],
      perguntas: {
        relativo: (r) => { const k = pick(r, KEYS); const m = relativeMinor(k); return choice(r, `Qual é o relativo menor de ${k} maior?`, `${m}m`, KEYS.map((x) => `${relativeMinor(x)}m`), `Três semitons abaixo de ${k}: ${m} menor. Também é a sexta nota da escala.`) },
        tocar: (r) => { const k = pick(r, KEYS.slice(0, 6)); const m = relativeMinor(k); return { t: 'teclado', pergunta: `Toque a escala de ${m} menor, em ordem`, alvo: scalePitches(pitch(m), 'menor'), ordem: true, dado: [pitch(m)], explica: `${spellScale(m, 'menor').join(' ')}. As mesmas notas de ${k} maior.` } },
        receita: () => ({ t: 'montar', pergunta: 'Monte a receita da escala menor natural', pecas: ['tom', 'tom', 'tom', 'tom', 'tom', 'semitom', 'semitom'], certa: ['tom', 'semitom', 'tom', 'tom', 'semitom', 'tom', 'tom'], explica: 'Tom, semitom, tom, tom, semitom, tom, tom.' }),
        ouvir: (r) => { const id = pick(r, ['maior', 'menor'] as const); return choice(r, 'Ouça a escala. É maior ou menor?', id === 'maior' ? 'Maior' : 'Menor', ['Maior', 'Menor'], id === 'maior' ? 'A terceira nota fica 4 semitons acima da primeira.' : 'A terceira nota fica só 3 semitons acima da primeira.', run(int(r, 55, 62), id)) },
      },
    },
    {
      id: 't-penta', titulo: 'Pentatônicas', resumo: 'Tirar duas notas para nunca errar', icon: 'raio', patch: 'palheta',
      cartoes: [
        { titulo: 'Subtraindo o conflito', texto: ['Na escala maior, os dois semitons são os pontos de atrito. Tire uma nota de cada par, a 4ª e a 7ª, e sobram cinco que combinam entre si.', 'A pentatônica maior é 2 2 3 2 3. Começando na sexta nota, as mesmas cinco viram a pentatônica menor: 3 2 2 3 2.'], demo: { t: 'relogio', notas: [0, 2, 4, 7, 9], ligar: 'poligono' }, ouvir: [{ nome: 'Dó pentatônica maior', clip: run(60, 'penta-maior') }, { nome: 'Lá pentatônica menor', clip: run(57, 'penta-menor') }] },
        { titulo: 'Preto no branco', texto: ['As cinco teclas pretas do piano formam uma pentatônica: Sol♭ maior, ou Mi♭ menor. Improvise só nas pretas e tudo soa bem.', 'E o complemento de sete é cinco: 7 + 5 = 12. Tirando a escala de Dó maior do relógio, sobra uma pentatônica.'], demo: { t: 'piano', notas: [1, 3, 6, 8, 10] } },
      ],
      perguntas: {
        'maior-relogio': (r) => { const k = pick(r, KEYS); return { t: 'relogio', pergunta: `Marque as cinco notas da pentatônica maior de ${k}`, alvo: scalePitches(pitch(k), 'penta-maior'), dado: [pitch(k)], explica: `${spellScale(k, 'penta-maior').join(' ')}: a escala maior sem a 4ª e a 7ª.` } },
        'menor-tocar': (r) => { const k = pick(r, ['A', 'E', 'D', 'G', 'B']); return { t: 'teclado', pergunta: `Toque a pentatônica menor de ${k}, em ordem`, alvo: scalePitches(pitch(k), 'penta-menor'), ordem: true, dado: [pitch(k)], explica: `${spellScale(k, 'penta-menor').join(' ')}. Passos 3 2 2 3 2.` } },
        'notas-que-saem': (r) => choice(r, 'Quais notas saem da escala maior para virar pentatônica?', 'A 4ª e a 7ª', ['A 2ª e a 5ª', 'A 3ª e a 6ª', 'A 1ª e a 5ª'], 'São as duas que ficam a um semitom de uma vizinha.'),
        receita: (r) => { const p = pick(r, SCALES['penta-menor'].passos.map((_, i) => i)); const s = SCALES['penta-menor'].passos; return { t: 'numero', pergunta: `Complete a receita da pentatônica menor: ${s.map((x, i) => (i === p ? '_' : x)).join(' ')}`, certa: s[p], explica: `A soma tem que dar 12: ${s.join(' + ')}.` } },
      },
    },
    {
      id: 't-modos', titulo: 'Modos', resumo: 'Girar a escala como quem gira um volante', icon: 'ferrugem', patch: 'hexagono',
      cartoes: [
        { titulo: 'Rotação', texto: ['Pegue 2 2 1 2 2 2 1 e mande o primeiro número para o fim: 2 1 2 2 2 1 2. Nasceu o dórico. Gire de novo e vem o frígio.', 'São sete números, então são sete rotações, e cada uma é um modo. As notas não mudam, muda quem é a casa.'], demo: { t: 'passos', escala: 'dorico', tonica: 'D' } },
        { titulo: 'O clima de cada um', texto: ['Jônio é a própria maior. Dórico é um menor esperançoso. Frígio começa com semitom e soa ameaçador, o favorito do thrash. Lídio flutua. Mixolídio é rock e baião. Eólio é a menor natural. Lócrio nunca descansa.'], ouvir: (['dorico', 'frigio', 'lidio', 'mixolidio'] as const).map((id) => ({ nome: SCALES[id].nome, clip: run(57, id) })) },
      ],
      perguntas: {
        passos: (r) => { const names = ['Jônio', 'Dórico', 'Frígio', 'Lídio', 'Mixolídio', 'Eólio', 'Lócrio']; const k = int(r, 1, 6); const p = SCALES.maior.passos; return choice(r, `Qual modo tem os passos ${[...p.slice(k), ...p.slice(0, k)].join(' ')}?`, names[k], names, `É a escala maior começando na ${k + 1}ª nota: ${names[k]}.`) },
        girar: (r) => { const k = int(r, 1, 6); const p = SCALES.maior.passos.map(String); return { t: 'montar', pergunta: `Gire 2 2 1 2 2 2 1 em ${k} ${k === 1 ? 'posição' : 'posições'} para a esquerda`, pecas: [...p].sort(), certa: [...p.slice(k), ...p.slice(0, k)], explica: `Os ${k === 1 ? 'primeiro número vai' : `${k} primeiros números vão`} para o fim: ${[...p.slice(k), ...p.slice(0, k)].join(' ')}.`.replace('Os primeiro', 'O primeiro') } },
        ouvir: (r) => { const id = pick(r, ['frigio', 'lidio', 'maior', 'menor'] as const); return choice(r, 'Qual destas escalas está tocando?', SCALES[id].nome, ['Frígio', 'Lídio', 'Maior', 'Menor natural'], { frigio: 'Começa com um semitom, já tenso.', lidio: 'A quarta nota é mais alta que na maior: flutua.', maior: '2 2 1 no começo: a escala de sempre.', menor: '2 1 2 no começo: triste, sem tensão extra.' }[id], run(int(r, 55, 60), id)) },
      },
    },
  ],
}

const tons: Theme = {
  id: 'tons', nome: 'Tons', cor: '#9b6bff', objetivo: 'O que quer dizer uma música estar "em Sol", e como mudar isso.',
  lessons: [
    {
      id: 't-quintas', titulo: 'Círculo das quintas', resumo: 'O mapa de todos os tons, de 7 em 7', icon: 'vinil', patch: 'circulo',
      cartoes: [
        { titulo: 'De sete em sete', texto: ['Saia de Dó e some 7: Sol. Mais 7: Ré. Mais 7: Lá. Você passa por todas as doze notas antes de voltar, porque 7 e 12 não têm divisor em comum.', 'Cada passo para a direita acrescenta um sustenido à escala. Para a esquerda, um bemol.'], demo: { t: 'relogio', notas: [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5], ligar: 'quintas' } },
        { titulo: 'Contando acidentes', texto: ['Dó tem zero. Sol tem 1 sustenido, Ré tem 2, Lá tem 3. Do outro lado, Fá tem 1 bemol, Si♭ tem 2, Mi♭ tem 3.', 'E uma surpresa: sete notas seguidas do círculo, F C G D A E B, são exatamente a escala de Dó maior.'] },
      ],
      perguntas: {
        acidentes: (r) => { const k = pick(r, MAJOR_KEYS.filter((x) => x !== 'C')); const n = accidentals(k); return choice(r, `Quantos acidentes tem ${k} maior?`, plural(Math.abs(n), n > 0 ? 'sustenido' : 'bemol', n > 0 ? 'sustenidos' : 'bemóis'), [1, 2, 3, 4, 5].flatMap((x) => [plural(x, 'sustenido', 'sustenidos'), plural(x, 'bemol', 'bemóis')]), `${k} está a ${plural(Math.abs(n), 'passo', 'passos')} de Dó no círculo: ${spellScale(k, 'maior').join(' ')}.`) },
        'quinta-acima': (r) => { const i = int(r, 2, 10); return { t: 'relogio', pergunta: `Marque a quinta acima de ${FIFTHS[i]}`, alvo: [pitch(FIFTHS[i + 1])], dado: [pitch(FIFTHS[i])], explica: `${FIFTHS[i]} mais 7 semitons é ${FIFTHS[i + 1]}.` } },
        'por-que-doze': (r) => choice(r, 'Por que andar de 7 em 7 passa por todas as doze notas?', 'Porque 7 e 12 não têm divisor em comum', ['Porque 7 é ímpar', 'Porque existem 7 teclas brancas', 'Porque 7 é mais da metade de 12'], 'De 3 em 3 você só visita 4 notas, porque 3 divide 12. O 7 não divide nem compartilha divisor, então só volta depois das doze.'),
        sequencia: (r) => { const i = int(r, 2, 7); const s = FIFTHS.slice(i, i + 4); return { t: 'montar', pergunta: `Continue o círculo das quintas a partir de ${s[0]}`, pecas: shuffle(r, s.slice(1)), certa: s.slice(1), explica: `Sempre mais 7: ${s.join(', ')}.` } },
      },
    },
    {
      id: 't-graus', titulo: 'Graus', resumo: 'Tônica, tensão e a volta para casa', icon: 'garagem', patch: 'escudo',
      cartoes: [
        { titulo: 'Números em vez de nomes', texto: ['Numere as notas da escala de I a VII. O I é a casa. O V é a tensão que quer voltar para casa. O IV é o passeio.', 'Pensando em graus, uma música vira receita: I V vi IV é a mesma em qualquer tom.'], ouvir: [{ nome: 'I IV V I em Dó', clip: [[48, 60, 64, 67], [53, 60, 65, 69], [55, 59, 62, 67], [48, 60, 64, 67]] }, { nome: 'I V vi IV em Sol', clip: [[43, 59, 62, 67], [50, 57, 62, 66], [52, 59, 64, 67], [48, 60, 64, 67]] }] },
      ],
      perguntas: {
        'nome-da-nota': (r) => { const k = pick(r, KEYS); const i = pick(r, [1, 2, 3, 4, 5]); const s = spellScale(k, 'maior'); return choice(r, `Qual é a ${i + 1}ª nota (grau ${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][i]}) de ${k} maior?`, s[i], s.filter((_, j) => j !== i), `${s.map((n, j) => (j === i ? `[${n}]` : n)).join(' ')}.`) },
        'tocar-quinto': (r) => { const k = pick(r, KEYS); return { t: 'teclado', pergunta: `Toque o V grau de ${k} maior`, alvo: [mod12(pitch(k) + 7)], ordem: false, dado: [pitch(k)], explica: `O quinto grau está 7 semitons acima: ${spellScale(k, 'maior')[4]}.` } },
        'ouvir-cadencia': (r) => { const home = r() < 0.5; return choice(r, 'Essa sequência termina em casa ou fica no ar?', home ? 'Termina em casa' : 'Fica no ar', ['Termina em casa', 'Fica no ar'], home ? 'O último acorde é o I: descansa.' : 'Parou no V: o ouvido pede a volta.', [[48, 60, 64, 67], [53, 60, 65, 69], ...(home ? [[55, 59, 62, 67], [48, 60, 64, 67]] : [[48, 60, 64, 67], [55, 59, 62, 67]])]) },
      },
    },
    {
      id: 't-transpor', titulo: 'Trocar de tom', resumo: 'Somar o mesmo número em tudo', icon: 'van', patch: 'faixa',
      cartoes: [
        { titulo: 'Uma soma só', texto: ['Transpor é somar a mesma distância a todas as notas. De Dó para Ré são 2: então C F G vira D G A.', 'As distâncias entre os acordes não mudam, por isso a música continua a mesma. É o que o botão de tom faz na página de músicas.', 'Capotraste é a mesma conta na guitarra: na casa 2, tudo soa 2 semitons acima.'], demo: { t: 'relogio', notas: [0, 5, 7], ligar: 'poligono' }, ouvir: [{ nome: 'Em Dó', clip: [[60], [65], [67], [60]] }, { nome: 'Em Ré', clip: [[62], [67], [69], [62]] }] },
      ],
      perguntas: {
        sequencia: (r) => { const a = pick(r, ['C', 'G', 'D', 'A']); const b = pick(r, ['C', 'G', 'D', 'A', 'E', 'F'].filter((x) => x !== a)); const from = [0, 4, 5, 3].map((i) => harmonicField(a)[i]); const to = [0, 4, 5, 3].map((i) => harmonicField(b)[i]); return { t: 'montar', pergunta: `Passe ${from.join(' ')} de ${a} para ${b}`, pecas: shuffle(r, to), certa: to, explica: `Some ${mod12(pitch(b) - pitch(a))} semitons a cada um: ${to.join(' ')}.` } },
        capotraste: (r) => { const c = int(r, 1, 5); const shape = pick(r, ['C', 'G', 'D', 'A', 'E']); const s = mod12(pitch(shape) + c); return choice(r, `Capotraste na casa ${c}, forma de ${shape}. Que acorde soa?`, FLATS[s], [FLATS[mod12(s + 1)], FLATS[mod12(s - 1)], FLATS[mod12(s + 2)], shape], `${shape} mais ${c} é ${both(s)}.`) },
        semitons: (r) => { const a = int(r, 0, 11); const b = mod12(a + int(r, 1, 11)); return { t: 'numero', pergunta: `Para passar de ${FLATS[a]} para ${FLATS[b]}, quantos semitons você soma?`, certa: mod12(b - a), explica: `No relógio, de ${a} até ${b} são ${mod12(b - a)}.` } },
      },
    },
  ],
}

const acordes: Theme = {
  id: 'acordes', nome: 'Acordes', cor: '#ff8a2a', objetivo: 'Empilhar notas e descobrir quais acordes moram juntos.',
  lessons: [
    {
      id: 't-triades', titulo: 'Tríades', resumo: '4 mais 3 é alegre, 3 mais 4 é triste', icon: 'amp', patch: 'losango',
      cartoes: [
        { titulo: 'Três notas empilhadas', texto: ['Acorde maior: 4 semitons e depois 3. Dó maior é 0, 4, 7: C E G.', 'Troque a ordem, 3 e depois 4, e vira menor: 0, 3, 7. Uma nota desce um semitom e o clima muda.', 'Com 3 e 3 é o diminuto, tenso. Com 4 e 4 é o aumentado, estranho.'], demo: { t: 'relogio', notas: [0, 4, 7], ligar: 'poligono' }, ouvir: [{ nome: 'Maior', clip: [[60, 64, 67]] }, { nome: 'Menor', clip: [[60, 63, 67]] }, { nome: 'Diminuto', clip: [[60, 63, 66]] }, { nome: 'Aumentado', clip: [[60, 64, 68]] }] },
      ],
      perguntas: {
        montar: (r) => { const a = int(r, 0, 11); const m = r() < 0.5; return { t: 'teclado', pergunta: `Monte o acorde de ${FLATS[a]} ${m ? 'menor' : 'maior'}`, alvo: [a, a + (m ? 3 : 4), a + 7].map(mod12), ordem: false, explica: `Da tônica, ${m ? '3 e depois 4' : '4 e depois 3'} semitons.` } },
        ouvir: (r) => { const [nome, d] = pick(r, [['Maior', [0, 4, 7]], ['Menor', [0, 3, 7]], ['Diminuto', [0, 3, 6]]] as [string, number[]][]); const a = int(r, 52, 63); return choice(r, 'Que tipo de acorde é este?', nome, ['Maior', 'Menor', 'Diminuto'], { Maior: 'Terça de 4 semitons: aberto.', Menor: 'Terça de 3 semitons: fechado.', Diminuto: 'A quinta também encolheu: instável.' }[nome]!, [d.map((x) => a + x), ...d.map((x) => [a + x]), d.map((x) => a + x)]) },
        relogio: (r) => { const a = int(r, 0, 11); return { t: 'relogio', pergunta: `Marque as notas de ${FLATS[a]} maior no relógio`, alvo: [a, a + 4, a + 7].map(mod12), dado: [a], explica: `${a}, ${a} + 4 e ${a} + 7. O triângulo é sempre o mesmo, só gira.` } },
        'maior-para-menor': (r) => choice(r, 'O que muda de um acorde maior para o menor?', 'A nota do meio desce um semitom', ['A nota de cima sobe um tom', 'A tônica muda', 'Entra uma quarta nota'], 'Só a terça muda: de 4 para 3 semitons.'),
      },
    },
    {
      id: 't-campo', titulo: 'Campo harmônico', resumo: 'Os sete acordes que combinam', icon: 'ingresso', patch: 'hexagono',
      cartoes: [
        { titulo: 'Um acorde por degrau', texto: ['Monte uma tríade em cada nota da escala, usando só notas dela. Sai sempre a mesma ordem: maior, menor, menor, maior, maior, menor, diminuto.', 'Em Dó: C Dm Em F G Am B°. Em Sol: G Am Bm C D Em F♯°.', 'Por isso, olhando os acordes, dá para adivinhar o tom.'], demo: { t: 'passos', escala: 'maior', tonica: 'G' } },
      ],
      perguntas: {
        grau: (r) => { const k = pick(r, KEYS); const f = harmonicField(k); const i = pick(r, [1, 2, 3, 4, 5]); return choice(r, `Em ${k} maior, qual acorde é o ${DEGREES[i]}?`, f[i], [f[(i + 1) % 6], f[(i + 2) % 6], f[i].endsWith('m') ? f[i].slice(0, -1) : `${f[i]}m`, f[0]], `Campo de ${k}: ${f.join(' ')}.`) },
        'qual-tom': (r) => { const k = pick(r, ['C', 'G', 'D', 'A', 'E']); const f = harmonicField(k); const p = pick(r, [[0, 4, 5, 3], [0, 3, 4, 0], [5, 3, 0, 4], [0, 5, 3, 4]]); return choice(r, `Uma música usa ${p.map((i) => f[i]).filter((x, i, a) => a.indexOf(x) === i).join(', ')}. Em que tom maior ela está?`, k, ['C', 'G', 'D', 'A', 'E', 'F'].filter((x) => { const g = harmonicField(x); return !p.every((i) => g.includes(f[i])) }), `Todos moram no campo de ${k}: ${f.join(' ')}.`) },
        intruso: (r) => { const k = pick(r, KEYS.slice(0, 6)); const f = harmonicField(k); const out = pick(r, KEYS.slice(0, 6).flatMap(harmonicField).filter((x) => !f.includes(x) && !x.endsWith('°'))); return choice(r, `Qual acorde não pertence ao tom de ${k} maior?`, out, f.slice(0, 6), `O campo de ${k} é ${f.join(' ')}. ${out} é de fora.`) },
        tipos: (r) => ({ t: 'montar', pergunta: 'Monte a ordem dos tipos de acorde no campo maior', pecas: shuffle(r, ['maior', 'maior', 'maior', 'menor', 'menor', 'menor', 'diminuto']), certa: ['maior', 'menor', 'menor', 'maior', 'maior', 'menor', 'diminuto'], explica: 'I, IV e V são maiores. ii, iii e vi são menores. O vii é diminuto.' }),
      },
    },
  ],
}

export const FIGURAS = [
  { nome: 'semibreve', tempos: 4 }, { nome: 'mínima', tempos: 2 }, { nome: 'semínima', tempos: 1 }, { nome: 'colcheia', tempos: 0.5 }, { nome: 'semicolcheia', tempos: 0.25 },
]
const frac = (n: number) => ({ 0.25: '¼', 0.5: '½', 0.75: '¾', 1.5: '1½', 2.5: '2½', 3.5: '3½' })[n] ?? String(n).replace('.', ',')
const ritmo: Theme = {
  id: 'ritmo', nome: 'Ritmo', cor: '#ff5b8a', objetivo: 'Dividir o tempo em pedaços que fecham a conta.',
  lessons: [
    {
      id: 't-figuras', titulo: 'Figuras e compasso', resumo: 'Frações que somam quatro', icon: 'metronomo', patch: 'palheta',
      cartoes: [
        { titulo: 'Cada figura vale metade da anterior', texto: ['Semibreve vale 4 tempos, mínima 2, semínima 1, colcheia ½, semicolcheia ¼.', 'Um compasso 4 por 4 é uma caixa de 4 tempos. Qualquer combinação serve, desde que a soma feche.'], demo: { t: 'figuras' } },
        { titulo: 'O ponto', texto: ['Um ponto ao lado da figura soma metade do valor dela. Mínima pontuada: 2 + 1 = 3 tempos. Semínima pontuada: 1 + ½ = 1½.'] },
      ],
      perguntas: {
        completar: (r) => { const cheio = pick(r, [[2], [1], [1, 0.5], [2, 0.5], [0.5, 0.5, 1], [1, 1, 0.5], [2, 1, 0.5]]); const s = cheio.reduce((a, b) => a + b, 0); return { t: 'compasso', pergunta: 'Complete o compasso de 4 tempos', alvo: 4, cheio, explica: `Já havia ${frac(s)}, faltavam ${frac(4 - s)}.` } },
        'quantas-cabem': (r) => { const a = pick(r, [0, 1, 2]); const b = pick(r, [a + 1, a + 2]); const x = FIGURAS[a]; const y = FIGURAS[b]; return { t: 'numero', pergunta: `Quantas ${y.nome}s cabem em uma ${x.nome}?`, certa: x.tempos / y.tempos, explica: `${frac(x.tempos)} dividido por ${frac(y.tempos)} dá ${x.tempos / y.tempos}.` } },
        pontuada: (r) => { const f = pick(r, FIGURAS.slice(1, 4)); return choice(r, `Quanto vale uma ${f.nome} pontuada?`, `${frac(f.tempos * 1.5)} ${f.tempos * 1.5 > 1 ? 'tempos' : 'de tempo'}`, FIGURAS.slice(0, 4).flatMap((x) => [x.tempos, x.tempos * 1.5]).filter((x) => x <= 4).map((x) => `${frac(x)} ${x >= 1 ? (x === 1 ? 'tempo' : 'tempos') : 'de tempo'}`), `${frac(f.tempos)} mais a metade, ${frac(f.tempos / 2)}.`) },
      },
    },
    {
      id: 't-bpm', titulo: 'A conta do andamento', resumo: 'De batidas por minuto a milissegundos', icon: 'ampulheta', patch: 'faixa',
      cartoes: [
        { titulo: '60 000 dividido pelo bpm', texto: ['Um minuto tem 60 000 milissegundos. A 120 bpm, cada batida dura 60 000 ÷ 120 = 500 ms. Uma colcheia dura metade: 250 ms.', 'Serve para ajustar o tempo do delay e para entender por que 10 bpm a mais pesam tanto na mão.'] },
      ],
      perguntas: {
        batida: (r) => { const b = pick(r, [60, 75, 80, 100, 120, 125, 150, 200]); return { t: 'numero', pergunta: `A ${b} bpm, quantos milissegundos dura uma batida?`, certa: 60000 / b, sufixo: 'ms', explica: `60 000 ÷ ${b} = ${60000 / b}.` } },
        colcheia: (r) => { const b = pick(r, [60, 75, 100, 120, 150]); return { t: 'numero', pergunta: `A ${b} bpm, quantos milissegundos dura uma colcheia?`, certa: 30000 / b, sufixo: 'ms', explica: `A batida dura ${60000 / b}, e a colcheia é metade: ${30000 / b}.` } },
        compassos: (r) => { const b = pick(r, [60, 80, 100, 120, 140, 160]); const m = pick(r, [1, 2, 4]); return { t: 'numero', pergunta: `Quantos compassos de 4 tempos cabem em ${plural(m, 'minuto', 'minutos')} a ${b} bpm?`, certa: (b * m) / 4, explica: `São ${b * m} batidas, divididas em grupos de 4: ${(b * m) / 4}.` } },
      },
    },
  ],
}

export const THEMES: Theme[] = [notas, distancias, escalas, tons, acordes, ritmo]
export const THEORY: TheoryLesson[] = THEMES.flatMap((t) => t.lessons)
export const theoryById = (id: string) => THEORY.find((l) => l.id === id)
export const themeOf = (id: string) => THEMES.find((t) => t.lessons.some((l) => l.id === id))!

/** `skill` diz de qual gerador veio ("t-maior#receita"), para medir o que a pessoa domina. */
export type Asked = Question & { skill: string }
/** Rodada de exercícios: passa por todos os tipos da lição antes de repetir. */
export function round(lessons: TheoryLesson[], size: number, r: Rng): Asked[] {
  const makers = shuffle(r, lessons.flatMap((l) => Object.entries(l.perguntas).map(([k, make]) => ({ make, skill: `${l.id}#${k}` }))))
  const out: Asked[] = []
  for (let i = 0, guard = 0; out.length < size && guard < size * 20; i++, guard++) {
    const { make, skill } = makers[i % makers.length]
    const q: Asked = { ...make(r), skill }
    if (!out.some((x) => x.pergunta === q.pergunta && JSON.stringify(x) === JSON.stringify(q))) out.push(q)
  }
  return out
}

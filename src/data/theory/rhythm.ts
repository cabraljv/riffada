import { clickClip, choice, withShowcase, NOTE_VALUES, rhythmClip, frac, int, pick, plural, pulses, tex } from './helpers'
import type { Theme } from './types'

/** Onde cai a colcheia `p` (contando do zero) num compasso de 4. */
const inBar = (p: number) => (p % 2 ? `No "e" do ${(p + 1) / 2}` : `No ${p / 2 + 1}`)
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
const lcm = (a: number, b: number) => (a * b) / gcd(a, b)

export const rhythm: Theme = {
  id: 'rhythm', name: 'Ritmo', color: '#ff5b8a', objective: 'Dividir o tempo em pedaços que fecham a conta.',
  lessons: [
    {
      id: 't-note-values', title: 'Figuras e compasso', summary: 'Frações que somam quatro', icon: 'metronome', patch: 'pick',
      cards: [
        { title: 'Cada figura vale metade da anterior', text: ['Semibreve vale 4 tempos, mínima 2, semínima 1, colcheia ½, semicolcheia ¼.', 'Um compasso 4 por 4 é uma caixa de 4 tempos. Qualquer combinação serve, desde que a soma feche.'], demo: { t: 'values' } },
        { title: 'O ponto', text: ['Um ponto ao lado da figura soma metade do valor dela. ', tex`$$2 + 1 = \dest{3}$$ Mínima pontuada: três tempos.`, tex`$$1 + \frac{1}{2} = \dest{1\frac{1}{2}}$$ Semínima pontuada: um tempo e meio.`], demo: { t: 'dot' } },
      ],
      questions: {
        complete: (r) => { const filled = pick(r, [[2], [1], [1, 0.5], [2, 0.5], [0.5, 0.5, 1], [1, 1, 0.5], [2, 1, 0.5]]); const s = filled.reduce((a, b) => a + b, 0); return { t: 'bar', question: 'Complete o compasso de 4 tempos', target: 4, filled, explain: `Já havia ${frac(s)}, faltavam ${frac(4 - s)}.` } },
        'how-many-fit': (r) => { const a = pick(r, [0, 1, 2]); const b = pick(r, [a + 1, a + 2]); const x = NOTE_VALUES[a]; const y = NOTE_VALUES[b]; return withShowcase({ t: 'number', question: `Quantas ${y.name}s cabem em uma ${x.name}?`, answer: x.beats / y.beats, explain: `${frac(x.beats)} dividido por ${frac(y.beats)} dá ${x.beats / y.beats}.` }, { clip: rhythmClip([x.beats, ...Array(x.beats / y.beats).fill(y.beats)]), step: 0.13 }) },
        dotted: (r) => { const f = pick(r, NOTE_VALUES.slice(1, 4)); return withShowcase(choice(r, `Quanto vale uma ${f.name} pontuada?`, `${frac(f.beats * 1.5)} ${f.beats * 1.5 > 1 ? 'beats' : 'de tempo'}`, NOTE_VALUES.slice(0, 4).flatMap((x) => [x.beats, x.beats * 1.5]).filter((x) => x <= 4).map((x) => `${frac(x)} ${x >= 1 ? (x === 1 ? 'beat' : 'beats') : 'de tempo'}`), `${frac(f.beats)} mais a metade, ${frac(f.beats / 2)}.`), { clip: rhythmClip([f.beats, f.beats * 1.5]), step: 0.15 }) },
      },
    },
    {
      id: 't-bpm', title: 'A conta do andamento', summary: 'De batidas por minuto a milissegundos', icon: 'hourglass', patch: 'banner',
      cards: [
        { title: '60 000 dividido pelo bpm', text: ['Um minuto tem 60 000 milissegundos. Divida pelo bpm e você sabe quanto dura cada batida. A 120 bpm:', tex`$$\frac{60 000}{120} = \dest{500}\,\text{ ms}$$ Uma colcheia dura metade: 250 ms.`, 'Serve para ajustar o tempo do delay e para entender por que 10 bpm a mais pesam tanto na mão.'], demo: { t: 'tempo' } },
      ],
      questions: {
        beat: (r) => { const b = pick(r, [60, 75, 80, 100, 120, 125, 150, 200]); return withShowcase({ t: 'number', question: `A ${b} bpm, quantos milissegundos dura uma batida?`, answer: 60000 / b, suffix: 'ms', explain: tex`$\frac{60 000}{${b}} = \dest{${60000 / b}}$.` }, { clip: clickClip(b > 100 ? 8 : 4), step: 60 / b }) },
        eighth: (r) => { const b = pick(r, [60, 75, 100, 120, 150]); return withShowcase({ t: 'number', question: `A ${b} bpm, quantos milissegundos dura uma colcheia?`, answer: 30000 / b, suffix: 'ms', explain: `A batida dura ${60000 / b}, e a colcheia é metade: ${30000 / b}.` }, { clip: clickClip(8, 2), step: 30 / b }) },
        bars: (r) => { const b = pick(r, [60, 80, 100, 120, 140, 160]); const m = pick(r, [1, 2, 4]); return withShowcase({ t: 'number', question: `Quantos compassos de 4 tempos cabem em ${plural(m, 'minuto', 'minutes')} a ${b} bpm?`, answer: (b * m) / 4, explain: tex`São ${b * m} batidas em grupos de 4: $\frac{${b * m}}{4} = \dest{${(b * m) / 4}}$.` }, { clip: clickClip(8), step: 60 / b }) },
      },
    },
    {
      id: 't-triplets', title: 'Tercinas e 6/8', summary: 'Quando o tempo se divide em três', icon: 'drums', patch: 'circle',
      cards: [
        { title: 'Três no lugar de duas', text: ['Um tempo costuma se dividir em 2 ou em 4. Na tercina ele se divide em 3 partes iguais, e cada uma vale ⅓ de tempo.', 'Para sentir, bata o pé e diga gui-tar-ra em cada batida, uma sílaba por nota.'], demo: { t: 'pulses', foot: 1, rows: [{ name: 'Colcheias, 2 por tempo', groups: [2, 2, 2, 2], beats: 4 }, { name: 'Tercinas, 3 por tempo', groups: [3, 3, 3, 3], beats: 4 }] } },
        { title: 'Compasso composto', text: ['Quando a música inteira anda de três em três, ela se escreve em 6/8 ou em 12/8: seis ou doze colcheias, em grupos de 3. O pé bate uma vez por grupo, 2 vezes no 6/8 e 4 no 12/8.', '3/4 e 6/8 têm as mesmas seis colcheias. No 3/4 elas andam de 2 em 2, no 6/8 de 3 em 3. É a diferença entre a valsa e The House of the Rising Sun.'], demo: { t: 'pulses', rows: [{ name: '3/4', groups: [2, 2, 2], beats: 3 }, { name: '6/8', groups: [3, 3], beats: 3 }] } },
      ],
      questions: {
        'how-many': (r) => { const n = int(r, 2, 8); return withShowcase({ t: 'number', question: `Quantas notas de tercina cabem em ${n} tempos?`, answer: 3 * n, explain: tex`São 3 por tempo: $${n} \times 3 = \dest{${3 * n}}$.` }, { clip: pulses(Array(n).fill(3)), step: 0.17 }) },
        'foot-on-floor': (r) => { const n = pick(r, [6, 9, 12]); return withShowcase({ t: 'number', question: `Num compasso de ${n}/8, em grupos de 3, quantas vezes o pé bate?`, answer: n / 3, explain: tex`${n} colcheias em grupos de 3: $\frac{${n}}{3} = \dest{${n / 3}}$.` }, { clip: pulses(Array(n / 3).fill(3)), step: 0.22 }) },
        complete: (r) => { const filled = pick(r, [[0.5], [1], [0.5, 0.5], [1, 0.5], [0.5, 0.5, 0.5], [2]]); const s = filled.reduce((a, b) => a + b, 0); return { t: 'bar', question: 'Complete o compasso de 6/8, que vale seis colcheias', target: 3, filled, explain: `Já havia ${plural(s * 2, 'eighth', 'colcheias')}, ${6 - s * 2 === 1 ? 'faltava' : 'faltavam'} ${6 - s * 2}. Uma semínima vale 2 colcheias e uma mínima vale 4.` } },
        duration: (r) => { const b = pick(r, [50, 80, 100, 125, 160, 200]); return withShowcase({ t: 'number', question: `A ${b} bpm, quantos milissegundos dura cada nota da tercina?`, answer: 20000 / b, suffix: 'ms', explain: tex`A batida dura $\frac{60 000}{${b}} = ${60000 / b}$. Dividida em três: $\frac{${60000 / b}}{3} = \dest{${20000 / b}}$.` }, { clip: pulses([3, 3, 3, 3]), step: 20 / b }) },
        listen: (r) => { const n = pick(r, [2, 3, 4]); return choice(r, 'A nota aguda é o acento. De quantas em quantas notas ele vem?', `De ${n} em ${n}`, [2, 3, 4].map((x) => `De ${x} em ${x}`), { 2: 'Um forte e um fraco: divisão simples.', 3: 'Um forte e dois fracos: é o balanço do 6/8.', 4: 'Um forte e três fracos: semicolcheias num compasso comum.' }[n]!, pulses(Array(12 / n).fill(n)), 0.24) },
      },
    },
    {
      id: 't-syncopation', title: 'Síncope', summary: 'Acentuar onde ninguém espera', icon: 'bolt', patch: 'diamond',
      cards: [
        { title: 'Tempos fortes e fracos', text: ['Num compasso de 4, o 1 é o mais forte e o 3 vem logo atrás. O 2 e o 4 são fracos, e os "e" do meio são mais fracos ainda.', 'Síncope é atacar num ponto fraco e segurar por cima do forte. O corpo espera a batida, ela chega antes, e a cabeça balança sozinha.'], demo: { t: 'pulses', drums: 'rock', rows: [{ name: 'Tudo no tempo', groups: [2, 2, 2, 2], beats: 4 }, { name: 'O segundo ataque chega antes', groups: [3, 5], beats: 4 }] } },
        { title: '3 + 3 + 2', text: ['Um compasso tem oito colcheias: 1 e 2 e 3 e 4 e. Agrupe em 4 + 4 e o acento cai certinho, no 1 e no 3. Agrupe em 3 + 3 + 2 e ele cai no 1, no "e" do 2 e no 4.', tex`$$3 + 3 + 2 = 4 + 4 = \dest{8}$$ A soma não muda, então a banda termina junto.`, ' Muito riff de rock e muita música latina vivem dessa conta.'], demo: { t: 'pulses', drums: 'rock', rows: [{ name: '4 + 4', groups: [4, 4], beats: 4 }, { name: '3 + 3 + 2', groups: [3, 3, 2], beats: 4 }] } },
        { title: 'O contra-acento do rock', text: ['No rock a caixa da bateria bate no 2 e no 4, justo nos tempos fracos. O nome disso é backbeat.', 'Quando for bater palmas num show, bata no 2 e no 4.'], demo: { t: 'claps' } },
      ],
      questions: {
        where: (r) => { const g = pick(r, [[3, 3, 2], [3, 2, 3], [2, 3, 3]]); const i = pick(r, [1, 2]); const p = g.slice(0, i).reduce((a, b) => a + b, 0); return withShowcase(choice(r, `Oito colcheias em ${g.join(' + ')}. Onde cai o ${i + 1}º acento?`, inBar(p), [1, 2, 3, 4, 5, 6, 7].map(inBar), `Antes dele passaram ${p} colcheias, então ele é a ${p + 1}ª: cai ${inBar(p).toLowerCase()}.`), { clip: pulses(g, 2), step: 0.24 }) },
        counting: (r) => { const p = int(r, 1, 7); return withShowcase(choice(r, `Conte 1 e 2 e 3 e 4 e. Onde cai a ${p + 1}ª colcheia?`, inBar(p), [1, 2, 3, 4, 5, 6, 7].map(inBar), `Colcheia ímpar cai no número, colcheia par cai no "e". A ${p + 1}ª cai ${inBar(p).toLowerCase()}.`), { clip: Array.from({ length: 8 }, (_, i) => [i === p ? 74 : 62]), step: 0.26, names: ['1', 'e', '2', 'e', '3', 'e', '4', 'e'] }) },
        'close-bar': (r) => { const g = pick(r, [[3, 3, 2], [3, 3, 3, 3, 4], [3, 3, 4, 3, 3], [5, 5, 6], [2, 3, 3]]); const i = int(r, 0, g.length - 1); const s = g.reduce((a, b) => a + b, 0); return withShowcase({ t: 'number', question: `O compasso tem ${s} ${s === 8 ? 'colcheias' : 'sixteenths'}. Complete os acentos: ${g.map((x, j) => (j === i ? '_' : x)).join(' + ')}`, answer: g[i], explain: tex`Tem que fechar ${s}: $${g.join(' + ')} = \dest{${s}}$.` }, { clip: pulses(g), step: 0.2 }) },
        snare: (r) => withShowcase(choice(r, 'Na batida mais comum do rock, em que tempos a caixa bate?', 'No 2 e no 4', ['No 1 e no 3', 'Só no 1', 'Nos quatro'], 'O bumbo cuida do 1 e do 3, e a caixa responde no 2 e no 4. É o backbeat.'), { clip: [[], [76], [], [76], [], [76], [], [76]], step: 0.5, drums: 'rock', names: ['2', '4', '2', '4'] }),
        listen: (r) => { const g = pick(r, [[4, 4], [3, 3, 2]]); return choice(r, 'O acento é a nota aguda. Como as oito colcheias estão agrupadas?', g.join(' + '), ['4 + 4', '3 + 3 + 2'], g.length === 2 ? 'Acentos sempre à mesma distância: tudo no tempo.' : 'Dois grupos longos e um curto: o último acento chega antes da hora.', pulses(g, 2), 0.24) },
      },
    },
    {
      id: 't-odd-meters', title: 'Compassos ímpares', summary: 'Somar 2 e 3 até dar 5 ou 7', icon: 'spider', patch: 'coffin',
      cards: [
        { title: 'O que a fração diz', text: ['O número de cima diz quantas figuras cabem no compasso. O de baixo diz qual figura: 4 é a semínima, 8 é a colcheia.', 'Então 5/4 são cinco semínimas, e 7/8 são sete colcheias. Money, do Pink Floyd, anda em 7. Take Five, um clássico do jazz, anda em 5.'], demo: { t: 'time-signature' } },
        { title: 'Pedaços de 2 e de 3', text: ['Ninguém conta até sete com calma. O truque é quebrar em pedaços:', tex`$$7 = 2 + 2 + \dest{3} \\ 5 = \dest{3} + 2$$ O pedaço de 3 é o tropeço que você sente.`, 'Ouça e diga em voz alta: um-dois, um-dois, um-dois-três.'], demo: { t: 'pulses', rows: [{ name: '4/4', groups: [2, 2, 2, 2], beats: 4 }, { name: '7/8', groups: [2, 2, 3], beats: 3.5 }, { name: '5/8', groups: [3, 2], beats: 2.5 }] } },
        { title: 'Riffs que se desencontram', text: ['Um riff de 3 colcheias em cima de um compasso de 8 começa cada vez num lugar. Os dois só voltam a começar juntos depois de 24 colcheias, o menor múltiplo comum de 3 e 8.', 'O metal progressivo usa muito essa conta: a bateria segura o 4 e a guitarra gira por cima.'], demo: { t: 'pulses', shared: 'Os dois juntos', rows: [{ name: 'Riff de 3', groups: Array(8).fill(3), beats: 12 }, { name: 'Compasso de 8', groups: [8, 8, 8], beats: 12 }] } },
      ],
      questions: {
        sixteenths: (r) => { const [n, d] = pick(r, [[7, 8], [5, 8], [5, 4], [7, 4], [3, 4], [9, 8]]); return withShowcase({ t: 'number', question: `Quantas semicolcheias cabem num compasso de ${n}/${d}?`, answer: (n * 16) / d, explain: `São ${n} ${d === 8 ? 'colcheias, cada uma com 2' : 'semínimas, cada uma com 4'} semicolcheias: ${tex`$${n} \times ${16 / d} = \dest{${(n * 16) / d}}$`}.` }, { clip: pulses(Array(n).fill(16 / d)), step: 0.12 }) },
        complete: (r) => { const [name, target, filled] = pick(r, [['5/4', 5, [2, 1]], ['5/4', 5, [1, 1, 1]], ['5/4', 5, [2, 2]], ['7/8', 3.5, [1, 1]], ['7/8', 3.5, [1, 0.5]], ['7/8', 3.5, [2]], ['5/8', 2.5, [1]], ['5/8', 2.5, [0.5, 1]]] as [string, number, number[]][]); const s = filled.reduce((a, b) => a + b, 0); return { t: 'bar', question: `Complete o compasso de ${name}`, target, filled, explain: `${name} soma ${frac(target)} tempos de semínima. Já havia ${frac(s)}, faltavam ${frac(target - s)}.` } },
        split: (r) => { const g = pick(r, [[3, 2], [2, 2, 3], [3, 2, 2], [2, 3, 2], [2, 2, 2, 3], [3, 3, 3, 2]]); const i = int(r, 0, g.length - 1); const s = g.reduce((a, b) => a + b, 0); return withShowcase({ t: 'number', question: `Quebre o ${s} em pedaços de 2 e de 3: ${g.map((x, j) => (j === i ? '_' : x)).join(' + ')}`, answer: g[i], explain: `${g.join(' + ')} = ${s}.` }, { clip: pulses(g, 2), step: 0.21 }) },
        meeting: (r) => { const [a, b] = pick(r, [[3, 8], [5, 8], [7, 8], [6, 8], [3, 4], [5, 4]]); const m = lcm(a, b); return withShowcase({ t: 'number', question: `Um riff de ${a} colcheias repete sobre um compasso de ${b} colcheias. Depois de quantas colcheias os dois começam juntos de novo?`, answer: m, explain: `É o menor múltiplo comum de ${a} e ${b}: ${m}. São ${m / a} voltas do riff e ${m / b} compassos.` }, { clip: Array.from({ length: m + 1 }, (_, i) => [...(i % a ? [] : [74]), ...(i % b ? [] : [55])]), step: 0.13 }) },
        listen: (r) => { const n = pick(r, [4, 5, 7]); return choice(r, 'A nota aguda marca o começo do compasso. Quantas notas ele tem?', String(n), ['4', '5', '7'], n === 4 ? 'Quatro: o chão de sempre.' : `Conte a partir da aguda até a próxima: ${n}.`, pulses([n], 3), 0.32) },
      },
    },
  ],
}

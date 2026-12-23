import { batidas, choice, com, FIGURAS, figurado, frac, int, pick, plural, pulsos, tex } from './ajuda'
import type { Theme } from './tipos'

/** Onde cai a colcheia `p` (contando do zero) num compasso de 4. */
const noCompasso = (p: number) => (p % 2 ? `No "e" do ${(p + 1) / 2}` : `No ${p / 2 + 1}`)
const mdc = (a: number, b: number): number => (b ? mdc(b, a % b) : a)
const mmc = (a: number, b: number) => (a * b) / mdc(a, b)

export const ritmo: Theme = {
  id: 'ritmo', nome: 'Ritmo', cor: '#ff5b8a', objetivo: 'Dividir o tempo em pedaços que fecham a conta.',
  lessons: [
    {
      id: 't-figuras', titulo: 'Figuras e compasso', resumo: 'Frações que somam quatro', icon: 'metronomo', patch: 'palheta',
      cartoes: [
        { titulo: 'Cada figura vale metade da anterior', texto: ['Semibreve vale 4 tempos, mínima 2, semínima 1, colcheia ½, semicolcheia ¼.', 'Um compasso 4 por 4 é uma caixa de 4 tempos. Qualquer combinação serve, desde que a soma feche.'], demo: { t: 'figuras' } },
        { titulo: 'O ponto', texto: ['Um ponto ao lado da figura soma metade do valor dela. ', tex`$$2 + 1 = \dest{3}$$ Mínima pontuada: três tempos.`, tex`$$1 + \frac{1}{2} = \dest{1\frac{1}{2}}$$ Semínima pontuada: um tempo e meio.`], demo: { t: 'ponto' } },
      ],
      perguntas: {
        completar: (r) => { const cheio = pick(r, [[2], [1], [1, 0.5], [2, 0.5], [0.5, 0.5, 1], [1, 1, 0.5], [2, 1, 0.5]]); const s = cheio.reduce((a, b) => a + b, 0); return { t: 'compasso', pergunta: 'Complete o compasso de 4 tempos', alvo: 4, cheio, explica: `Já havia ${frac(s)}, faltavam ${frac(4 - s)}.` } },
        'quantas-cabem': (r) => { const a = pick(r, [0, 1, 2]); const b = pick(r, [a + 1, a + 2]); const x = FIGURAS[a]; const y = FIGURAS[b]; return com({ t: 'numero', pergunta: `Quantas ${y.nome}s cabem em uma ${x.nome}?`, certa: x.tempos / y.tempos, explica: `${frac(x.tempos)} dividido por ${frac(y.tempos)} dá ${x.tempos / y.tempos}.` }, { clip: figurado([x.tempos, ...Array(x.tempos / y.tempos).fill(y.tempos)]), passo: 0.13 }) },
        pontuada: (r) => { const f = pick(r, FIGURAS.slice(1, 4)); return com(choice(r, `Quanto vale uma ${f.nome} pontuada?`, `${frac(f.tempos * 1.5)} ${f.tempos * 1.5 > 1 ? 'tempos' : 'de tempo'}`, FIGURAS.slice(0, 4).flatMap((x) => [x.tempos, x.tempos * 1.5]).filter((x) => x <= 4).map((x) => `${frac(x)} ${x >= 1 ? (x === 1 ? 'tempo' : 'tempos') : 'de tempo'}`), `${frac(f.tempos)} mais a metade, ${frac(f.tempos / 2)}.`), { clip: figurado([f.tempos, f.tempos * 1.5]), passo: 0.15 }) },
      },
    },
    {
      id: 't-bpm', titulo: 'A conta do andamento', resumo: 'De batidas por minuto a milissegundos', icon: 'ampulheta', patch: 'faixa',
      cartoes: [
        { titulo: '60 000 dividido pelo bpm', texto: ['Um minuto tem 60 000 milissegundos. Divida pelo bpm e você sabe quanto dura cada batida. A 120 bpm:', tex`$$\frac{60 000}{120} = \dest{500}\,\text{ ms}$$ Uma colcheia dura metade: 250 ms.`, 'Serve para ajustar o tempo do delay e para entender por que 10 bpm a mais pesam tanto na mão.'], demo: { t: 'andamento' } },
      ],
      perguntas: {
        batida: (r) => { const b = pick(r, [60, 75, 80, 100, 120, 125, 150, 200]); return com({ t: 'numero', pergunta: `A ${b} bpm, quantos milissegundos dura uma batida?`, certa: 60000 / b, sufixo: 'ms', explica: tex`$\frac{60 000}{${b}} = \dest{${60000 / b}}$.` }, { clip: batidas(b > 100 ? 8 : 4), passo: 60 / b }) },
        colcheia: (r) => { const b = pick(r, [60, 75, 100, 120, 150]); return com({ t: 'numero', pergunta: `A ${b} bpm, quantos milissegundos dura uma colcheia?`, certa: 30000 / b, sufixo: 'ms', explica: `A batida dura ${60000 / b}, e a colcheia é metade: ${30000 / b}.` }, { clip: batidas(8, 2), passo: 30 / b }) },
        compassos: (r) => { const b = pick(r, [60, 80, 100, 120, 140, 160]); const m = pick(r, [1, 2, 4]); return com({ t: 'numero', pergunta: `Quantos compassos de 4 tempos cabem em ${plural(m, 'minuto', 'minutos')} a ${b} bpm?`, certa: (b * m) / 4, explica: tex`São ${b * m} batidas em grupos de 4: $\frac{${b * m}}{4} = \dest{${(b * m) / 4}}$.` }, { clip: batidas(8), passo: 60 / b }) },
      },
    },
    {
      id: 't-tercinas', titulo: 'Tercinas e 6/8', resumo: 'Quando o tempo se divide em três', icon: 'bateria', patch: 'circulo',
      cartoes: [
        { titulo: 'Três no lugar de duas', texto: ['Um tempo costuma se dividir em 2 ou em 4. Na tercina ele se divide em 3 partes iguais, e cada uma vale ⅓ de tempo.', 'Para sentir, bata o pé e diga gui-tar-ra em cada batida, uma sílaba por nota.'], demo: { t: 'pulsos', pe: 1, linhas: [{ nome: 'Colcheias, 2 por tempo', grupos: [2, 2, 2, 2], tempos: 4 }, { nome: 'Tercinas, 3 por tempo', grupos: [3, 3, 3, 3], tempos: 4 }] } },
        { titulo: 'Compasso composto', texto: ['Quando a música inteira anda de três em três, ela se escreve em 6/8 ou em 12/8: seis ou doze colcheias, em grupos de 3. O pé bate uma vez por grupo, 2 vezes no 6/8 e 4 no 12/8.', '3/4 e 6/8 têm as mesmas seis colcheias. No 3/4 elas andam de 2 em 2, no 6/8 de 3 em 3. É a diferença entre a valsa e The House of the Rising Sun.'], demo: { t: 'pulsos', linhas: [{ nome: '3/4', grupos: [2, 2, 2], tempos: 3 }, { nome: '6/8', grupos: [3, 3], tempos: 3 }] } },
      ],
      perguntas: {
        quantas: (r) => { const n = int(r, 2, 8); return com({ t: 'numero', pergunta: `Quantas notas de tercina cabem em ${n} tempos?`, certa: 3 * n, explica: tex`São 3 por tempo: $${n} \times 3 = \dest{${3 * n}}$.` }, { clip: pulsos(Array(n).fill(3)), passo: 0.17 }) },
        'pe-no-chao': (r) => { const n = pick(r, [6, 9, 12]); return com({ t: 'numero', pergunta: `Num compasso de ${n}/8, em grupos de 3, quantas vezes o pé bate?`, certa: n / 3, explica: tex`${n} colcheias em grupos de 3: $\frac{${n}}{3} = \dest{${n / 3}}$.` }, { clip: pulsos(Array(n / 3).fill(3)), passo: 0.22 }) },
        completar: (r) => { const cheio = pick(r, [[0.5], [1], [0.5, 0.5], [1, 0.5], [0.5, 0.5, 0.5], [2]]); const s = cheio.reduce((a, b) => a + b, 0); return { t: 'compasso', pergunta: 'Complete o compasso de 6/8, que vale seis colcheias', alvo: 3, cheio, explica: `Já havia ${plural(s * 2, 'colcheia', 'colcheias')}, ${6 - s * 2 === 1 ? 'faltava' : 'faltavam'} ${6 - s * 2}. Uma semínima vale 2 colcheias e uma mínima vale 4.` } },
        duracao: (r) => { const b = pick(r, [50, 80, 100, 125, 160, 200]); return com({ t: 'numero', pergunta: `A ${b} bpm, quantos milissegundos dura cada nota da tercina?`, certa: 20000 / b, sufixo: 'ms', explica: tex`A batida dura $\frac{60 000}{${b}} = ${60000 / b}$. Dividida em três: $\frac{${60000 / b}}{3} = \dest{${20000 / b}}$.` }, { clip: pulsos([3, 3, 3, 3]), passo: 20 / b }) },
        ouvir: (r) => { const n = pick(r, [2, 3, 4]); return choice(r, 'A nota aguda é o acento. De quantas em quantas notas ele vem?', `De ${n} em ${n}`, [2, 3, 4].map((x) => `De ${x} em ${x}`), { 2: 'Um forte e um fraco: divisão simples.', 3: 'Um forte e dois fracos: é o balanço do 6/8.', 4: 'Um forte e três fracos: semicolcheias num compasso comum.' }[n]!, pulsos(Array(12 / n).fill(n)), 0.24) },
      },
    },
    {
      id: 't-sincope', titulo: 'Síncope', resumo: 'Acentuar onde ninguém espera', icon: 'raio', patch: 'losango',
      cartoes: [
        { titulo: 'Tempos fortes e fracos', texto: ['Num compasso de 4, o 1 é o mais forte e o 3 vem logo atrás. O 2 e o 4 são fracos, e os "e" do meio são mais fracos ainda.', 'Síncope é atacar num ponto fraco e segurar por cima do forte. O corpo espera a batida, ela chega antes, e a cabeça balança sozinha.'], demo: { t: 'pulsos', bateria: 'rock', linhas: [{ nome: 'Tudo no tempo', grupos: [2, 2, 2, 2], tempos: 4 }, { nome: 'O segundo ataque chega antes', grupos: [3, 5], tempos: 4 }] } },
        { titulo: '3 + 3 + 2', texto: ['Um compasso tem oito colcheias: 1 e 2 e 3 e 4 e. Agrupe em 4 + 4 e o acento cai certinho, no 1 e no 3. Agrupe em 3 + 3 + 2 e ele cai no 1, no "e" do 2 e no 4.', tex`$$3 + 3 + 2 = 4 + 4 = \dest{8}$$ A soma não muda, então a banda termina junto.`, ' Muito riff de rock e muita música latina vivem dessa conta.'], demo: { t: 'pulsos', bateria: 'rock', linhas: [{ nome: '4 + 4', grupos: [4, 4], tempos: 4 }, { nome: '3 + 3 + 2', grupos: [3, 3, 2], tempos: 4 }] } },
        { titulo: 'O contra-acento do rock', texto: ['No rock a caixa da bateria bate no 2 e no 4, justo nos tempos fracos. O nome disso é backbeat.', 'Quando for bater palmas num show, bata no 2 e no 4.'], demo: { t: 'palmas' } },
      ],
      perguntas: {
        onde: (r) => { const g = pick(r, [[3, 3, 2], [3, 2, 3], [2, 3, 3]]); const i = pick(r, [1, 2]); const p = g.slice(0, i).reduce((a, b) => a + b, 0); return com(choice(r, `Oito colcheias em ${g.join(' + ')}. Onde cai o ${i + 1}º acento?`, noCompasso(p), [1, 2, 3, 4, 5, 6, 7].map(noCompasso), `Antes dele passaram ${p} colcheias, então ele é a ${p + 1}ª: cai ${noCompasso(p).toLowerCase()}.`), { clip: pulsos(g, 2), passo: 0.24 }) },
        contagem: (r) => { const p = int(r, 1, 7); return com(choice(r, `Conte 1 e 2 e 3 e 4 e. Onde cai a ${p + 1}ª colcheia?`, noCompasso(p), [1, 2, 3, 4, 5, 6, 7].map(noCompasso), `Colcheia ímpar cai no número, colcheia par cai no "e". A ${p + 1}ª cai ${noCompasso(p).toLowerCase()}.`), { clip: Array.from({ length: 8 }, (_, i) => [i === p ? 74 : 62]), passo: 0.26, nomes: ['1', 'e', '2', 'e', '3', 'e', '4', 'e'] }) },
        fechar: (r) => { const g = pick(r, [[3, 3, 2], [3, 3, 3, 3, 4], [3, 3, 4, 3, 3], [5, 5, 6], [2, 3, 3]]); const i = int(r, 0, g.length - 1); const s = g.reduce((a, b) => a + b, 0); return com({ t: 'numero', pergunta: `O compasso tem ${s} ${s === 8 ? 'colcheias' : 'semicolcheias'}. Complete os acentos: ${g.map((x, j) => (j === i ? '_' : x)).join(' + ')}`, certa: g[i], explica: tex`Tem que fechar ${s}: $${g.join(' + ')} = \dest{${s}}$.` }, { clip: pulsos(g), passo: 0.2 }) },
        caixa: (r) => com(choice(r, 'Na batida mais comum do rock, em que tempos a caixa bate?', 'No 2 e no 4', ['No 1 e no 3', 'Só no 1', 'Nos quatro'], 'O bumbo cuida do 1 e do 3, e a caixa responde no 2 e no 4. É o backbeat.'), { clip: [[], [76], [], [76], [], [76], [], [76]], passo: 0.5, bateria: 'rock', nomes: ['2', '4', '2', '4'] }),
        ouvir: (r) => { const g = pick(r, [[4, 4], [3, 3, 2]]); return choice(r, 'O acento é a nota aguda. Como as oito colcheias estão agrupadas?', g.join(' + '), ['4 + 4', '3 + 3 + 2'], g.length === 2 ? 'Acentos sempre à mesma distância: tudo no tempo.' : 'Dois grupos longos e um curto: o último acento chega antes da hora.', pulsos(g, 2), 0.24) },
      },
    },
    {
      id: 't-impares', titulo: 'Compassos ímpares', resumo: 'Somar 2 e 3 até dar 5 ou 7', icon: 'aranha', patch: 'caixao',
      cartoes: [
        { titulo: 'O que a fração diz', texto: ['O número de cima diz quantas figuras cabem no compasso. O de baixo diz qual figura: 4 é a semínima, 8 é a colcheia.', 'Então 5/4 são cinco semínimas, e 7/8 são sete colcheias. Money, do Pink Floyd, anda em 7. Take Five, um clássico do jazz, anda em 5.'], demo: { t: 'fracao' } },
        { titulo: 'Pedaços de 2 e de 3', texto: ['Ninguém conta até sete com calma. O truque é quebrar em pedaços:', tex`$$7 = 2 + 2 + \dest{3} \\ 5 = \dest{3} + 2$$ O pedaço de 3 é o tropeço que você sente.`, 'Ouça e diga em voz alta: um-dois, um-dois, um-dois-três.'], demo: { t: 'pulsos', linhas: [{ nome: '4/4', grupos: [2, 2, 2, 2], tempos: 4 }, { nome: '7/8', grupos: [2, 2, 3], tempos: 3.5 }, { nome: '5/8', grupos: [3, 2], tempos: 2.5 }] } },
        { titulo: 'Riffs que se desencontram', texto: ['Um riff de 3 colcheias em cima de um compasso de 8 começa cada vez num lugar. Os dois só voltam a começar juntos depois de 24 colcheias, o menor múltiplo comum de 3 e 8.', 'O metal progressivo usa muito essa conta: a bateria segura o 4 e a guitarra gira por cima.'], demo: { t: 'pulsos', junto: 'Os dois juntos', linhas: [{ nome: 'Riff de 3', grupos: Array(8).fill(3), tempos: 12 }, { nome: 'Compasso de 8', grupos: [8, 8, 8], tempos: 12 }] } },
      ],
      perguntas: {
        semicolcheias: (r) => { const [n, d] = pick(r, [[7, 8], [5, 8], [5, 4], [7, 4], [3, 4], [9, 8]]); return com({ t: 'numero', pergunta: `Quantas semicolcheias cabem num compasso de ${n}/${d}?`, certa: (n * 16) / d, explica: `São ${n} ${d === 8 ? 'colcheias, cada uma com 2' : 'semínimas, cada uma com 4'} semicolcheias: ${tex`$${n} \times ${16 / d} = \dest{${(n * 16) / d}}$`}.` }, { clip: pulsos(Array(n).fill(16 / d)), passo: 0.12 }) },
        completar: (r) => { const [nome, alvo, cheio] = pick(r, [['5/4', 5, [2, 1]], ['5/4', 5, [1, 1, 1]], ['5/4', 5, [2, 2]], ['7/8', 3.5, [1, 1]], ['7/8', 3.5, [1, 0.5]], ['7/8', 3.5, [2]], ['5/8', 2.5, [1]], ['5/8', 2.5, [0.5, 1]]] as [string, number, number[]][]); const s = cheio.reduce((a, b) => a + b, 0); return { t: 'compasso', pergunta: `Complete o compasso de ${nome}`, alvo, cheio, explica: `${nome} soma ${frac(alvo)} tempos de semínima. Já havia ${frac(s)}, faltavam ${frac(alvo - s)}.` } },
        quebrar: (r) => { const g = pick(r, [[3, 2], [2, 2, 3], [3, 2, 2], [2, 3, 2], [2, 2, 2, 3], [3, 3, 3, 2]]); const i = int(r, 0, g.length - 1); const s = g.reduce((a, b) => a + b, 0); return com({ t: 'numero', pergunta: `Quebre o ${s} em pedaços de 2 e de 3: ${g.map((x, j) => (j === i ? '_' : x)).join(' + ')}`, certa: g[i], explica: `${g.join(' + ')} = ${s}.` }, { clip: pulsos(g, 2), passo: 0.21 }) },
        encontro: (r) => { const [a, b] = pick(r, [[3, 8], [5, 8], [7, 8], [6, 8], [3, 4], [5, 4]]); const m = mmc(a, b); return com({ t: 'numero', pergunta: `Um riff de ${a} colcheias repete sobre um compasso de ${b} colcheias. Depois de quantas colcheias os dois começam juntos de novo?`, certa: m, explica: `É o menor múltiplo comum de ${a} e ${b}: ${m}. São ${m / a} voltas do riff e ${m / b} compassos.` }, { clip: Array.from({ length: m + 1 }, (_, i) => [...(i % a ? [] : [74]), ...(i % b ? [] : [55])]), passo: 0.13 }) },
        ouvir: (r) => { const n = pick(r, [4, 5, 7]); return choice(r, 'A nota aguda marca o começo do compasso. Quantas notas ele tem?', String(n), ['4', '5', '7'], n === 4 ? 'Quatro: o chão de sempre.' : `Conte a partir da aguda até a próxima: ${n}.`, pulsos([n], 3), 0.32) },
      },
    },
  ],
}

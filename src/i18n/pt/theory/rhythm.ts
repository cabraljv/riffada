import type { Texts } from '../..'
import { plural, tex } from '../../shape'

/** Where eighth note `p` (counting from zero) lands in a bar of 4. */
const spot = (p: number) => (p % 2 ? `No "e" do ${(p + 1) / 2}` : `No ${p / 2 + 1}`)
const spotInside = (p: number) => spot(p).toLowerCase()

export const rhythm: Texts['theory']['rhythm'] = {
  name: 'Ritmo', objective: 'Dividir o tempo em pedaços que fecham a conta.',
  lessons: {
    't-note-values': {
      title: 'Figuras e compasso', summary: 'Frações que somam quatro',
      cards: {
        first: {
          title: 'Cada figura vale metade da anterior',
          text: [
            'Semibreve vale 4 tempos, mínima 2, semínima 1, colcheia ½, semicolcheia ¼.',
            'Um compasso 4 por 4 é uma caixa de 4 tempos. Qualquer combinação serve, desde que a soma feche.',
          ],
        },
        second: {
          title: 'O ponto',
          text: [
            'Um ponto ao lado da figura soma metade do valor dela. ',
            tex`$$2 + 1 = \dest{3}$$ Mínima pontuada: três tempos.`,
            tex`$$1 + \frac{1}{2} = \dest{1\frac{1}{2}}$$ Semínima pontuada: um tempo e meio.`,
          ],
        },
      },
      questions: {
        complete: { ask: 'Complete o compasso de 4 tempos', explain: (had, missing) => `Já havia ${had}, faltavam ${missing}.` },
        'how-many-fit': {
          ask: (small, big) => `Quantas ${small} cabem em uma ${big}?`,
          explain: (big, small, n) => `${big} dividido por ${small} dá ${n}.`,
        },
        dotted: {
          ask: (value) => `Quanto vale uma ${value} pontuada?`,
          beats: (n, text) => (n > 1 ? `${text} tempos` : n === 1 ? `${text} tempo` : `${text} de tempo`),
          explain: (value, half) => `${value} mais a metade, ${half}.`,
        },
      },
    },
    't-bpm': {
      title: 'A conta do andamento', summary: 'De batidas por minuto a milissegundos',
      cards: {
        first: {
          title: '60 000 dividido pelo bpm',
          text: [
            'Um minuto tem 60 000 milissegundos. Divida pelo bpm e você sabe quanto dura cada batida. A 120 bpm:',
            tex`$$\frac{60 000}{120} = \dest{500}\,\text{ ms}$$ Uma colcheia dura metade: 250 ms.`,
            'Serve para ajustar o tempo do delay e para entender por que 10 bpm a mais pesam tanto na mão.',
          ],
        },
      },
      questions: {
        beat: {
          ask: (bpm) => `A ${bpm} bpm, quantos milissegundos dura uma batida?`,
          explain: (bpm, ms) => tex`$\frac{60 000}{${bpm}} = \dest{${ms}}$.`,
        },
        eighth: {
          ask: (bpm) => `A ${bpm} bpm, quantos milissegundos dura uma colcheia?`,
          explain: (beat, eighth) => `A batida dura ${beat}, e a colcheia é metade: ${eighth}.`,
        },
        bars: {
          ask: (minutes, bpm) => `Quantos compassos de 4 tempos cabem em ${plural(minutes, 'minuto', 'minutos')} a ${bpm} bpm?`,
          explain: (beats, bars) => tex`São ${beats} batidas em grupos de 4: $\frac{${beats}}{4} = \dest{${bars}}$.`,
        },
      },
    },
    't-triplets': {
      title: 'Tercinas e 6/8', summary: 'Quando o tempo se divide em três',
      cards: {
        first: {
          title: 'Três no lugar de duas',
          text: [
            'Um tempo costuma se dividir em 2 ou em 4. Na tercina ele se divide em 3 partes iguais, e cada uma vale ⅓ de tempo.',
            'Para sentir, bata o pé e diga gui-tar-ra em cada batida, uma sílaba por nota.',
          ],
          rows: ['Colcheias, 2 por tempo', 'Tercinas, 3 por tempo'],
        },
        second: {
          title: 'Compasso composto',
          text: [
            'Quando a música inteira anda de três em três, ela se escreve em 6/8 ou em 12/8: seis ou doze colcheias, em grupos de 3. O pé bate uma vez por grupo, 2 vezes no 6/8 e 4 no 12/8.',
            '3/4 e 6/8 têm as mesmas seis colcheias. No 3/4 elas andam de 2 em 2, no 6/8 de 3 em 3. É a diferença entre a valsa e The House of the Rising Sun.',
          ],
        },
      },
      questions: {
        'how-many': {
          ask: (beats) => `Quantas notas de tercina cabem em ${beats} tempos?`,
          explain: (beats, total) => tex`São 3 por tempo: $${beats} \times 3 = \dest{${total}}$.`,
        },
        'foot-on-floor': {
          ask: (eighths) => `Num compasso de ${eighths}/8, em grupos de 3, quantas vezes o pé bate?`,
          explain: (eighths, taps) => tex`${eighths} colcheias em grupos de 3: $\frac{${eighths}}{3} = \dest{${taps}}$.`,
        },
        complete: {
          ask: 'Complete o compasso de 6/8, que vale seis colcheias',
          explain: (had, missing) => `Já havia ${plural(had, 'colcheia', 'colcheias')}, ${missing === 1 ? 'faltava' : 'faltavam'} ${missing}. Uma semínima vale 2 colcheias e uma mínima vale 4.`,
        },
        duration: {
          ask: (bpm) => `A ${bpm} bpm, quantos milissegundos dura cada nota da tercina?`,
          explain: (bpm, beat, note) => tex`A batida dura $\frac{60 000}{${bpm}} = ${beat}$. Dividida em três: $\frac{${beat}}{3} = \dest{${note}}$.`,
        },
        listen: {
          ask: 'A nota aguda é o acento. De quantas em quantas notas ele vem?',
          option: (n) => `De ${n} em ${n}`,
          explain: { 2: 'Um forte e um fraco: divisão simples.', 3: 'Um forte e dois fracos: é o balanço do 6/8.', 4: 'Um forte e três fracos: semicolcheias num compasso comum.' },
        },
      },
    },
    't-syncopation': {
      title: 'Síncope', summary: 'Acentuar onde ninguém espera',
      cards: {
        first: {
          title: 'Tempos fortes e fracos',
          text: [
            'Num compasso de 4, o 1 é o mais forte e o 3 vem logo atrás. O 2 e o 4 são fracos, e os "e" do meio são mais fracos ainda.',
            'Síncope é atacar num ponto fraco e segurar por cima do forte. O corpo espera a batida, ela chega antes, e a cabeça balança sozinha.',
          ],
          rows: ['Tudo no tempo', 'O segundo ataque chega antes'],
        },
        second: {
          title: '3 + 3 + 2',
          text: [
            'Um compasso tem oito colcheias: 1 e 2 e 3 e 4 e. Agrupe em 4 + 4 e o acento cai certinho, no 1 e no 3. Agrupe em 3 + 3 + 2 e ele cai no 1, no "e" do 2 e no 4.',
            tex`$$3 + 3 + 2 = 4 + 4 = \dest{8}$$ A soma não muda, então a banda termina junto.`,
            ' Muito riff de rock e muita música latina vivem dessa conta.',
          ],
        },
        third: {
          title: 'O contra-acento do rock',
          text: [
            'No rock a caixa da bateria bate no 2 e no 4, justo nos tempos fracos. O nome disso é backbeat.',
            'Quando for bater palmas num show, bata no 2 e no 4.',
          ],
        },
      },
      questions: {
        where: {
          ask: (groups, accent) => `Oito colcheias em ${groups}. Onde cai o ${accent}º acento?`,
          option: spot,
          explain: (before) => `Antes dele passaram ${before} colcheias, então ele é a ${before + 1}ª: cai ${spotInside(before)}.`,
        },
        counting: {
          ask: (n) => `Conte 1 e 2 e 3 e 4 e. Onde cai a ${n}ª colcheia?`,
          option: spot,
          explain: (n) => `Colcheia ímpar cai no número, colcheia par cai no "e". A ${n}ª cai ${spotInside(n - 1)}.`,
          names: ['1', 'e', '2', 'e', '3', 'e', '4', 'e'],
        },
        'close-bar': {
          ask: (total, eighths, accents) => `O compasso tem ${total} ${eighths ? 'colcheias' : 'semicolcheias'}. Complete os acentos: ${accents}`,
          explain: (total, accents) => tex`Tem que fechar ${total}: $${accents} = \dest{${total}}$.`,
        },
        snare: {
          ask: 'Na batida mais comum do rock, em que tempos a caixa bate?',
          right: 'No 2 e no 4', wrong: ['No 1 e no 3', 'Só no 1', 'Nos quatro'],
          explain: 'O bumbo cuida do 1 e do 3, e a caixa responde no 2 e no 4. É o backbeat.',
        },
        listen: {
          ask: 'O acento é a nota aguda. Como as oito colcheias estão agrupadas?',
          explainEven: 'Acentos sempre à mesma distância: tudo no tempo.',
          explainSyncopated: 'Dois grupos longos e um curto: o último acento chega antes da hora.',
        },
      },
    },
    't-odd-meters': {
      title: 'Compassos ímpares', summary: 'Somar 2 e 3 até dar 5 ou 7',
      cards: {
        first: {
          title: 'O que a fração diz',
          text: [
            'O número de cima diz quantas figuras cabem no compasso. O de baixo diz qual figura: 4 é a semínima, 8 é a colcheia.',
            'Então 5/4 são cinco semínimas, e 7/8 são sete colcheias. Money, do Pink Floyd, anda em 7. Take Five, um clássico do jazz, anda em 5.',
          ],
        },
        second: {
          title: 'Pedaços de 2 e de 3',
          text: [
            'Ninguém conta até sete com calma. O truque é quebrar em pedaços:',
            tex`$$7 = 2 + 2 + \dest{3} \\ 5 = \dest{3} + 2$$ O pedaço de 3 é o tropeço que você sente.`,
            'Ouça e diga em voz alta: um-dois, um-dois, um-dois-três.',
          ],
        },
        third: {
          title: 'Riffs que se desencontram',
          text: [
            'Um riff de 3 colcheias em cima de um compasso de 8 começa cada vez num lugar. Os dois só voltam a começar juntos depois de 24 colcheias, o menor múltiplo comum de 3 e 8.',
            'O metal progressivo usa muito essa conta: a bateria segura o 4 e a guitarra gira por cima.',
          ],
          rows: ['Riff de 3', 'Compasso de 8'], shared: 'Os dois juntos',
        },
      },
      questions: {
        sixteenths: {
          ask: (signature) => `Quantas semicolcheias cabem num compasso de ${signature}?`,
          explain: (n, eighths, each, total) => tex`São ${n} ${eighths ? 'colcheias' : 'semínimas'}, cada uma com ${each} semicolcheias: $${n} \times ${each} = \dest{${total}}$.`,
        },
        complete: {
          ask: (signature) => `Complete o compasso de ${signature}`,
          explain: (signature, total, had, missing) => `${signature} soma ${total} tempos de semínima. Já havia ${had}, faltavam ${missing}.`,
        },
        split: { ask: (total, chunks) => `Quebre o ${total} em pedaços de 2 e de 3: ${chunks}` },
        meeting: {
          ask: (riff, bar) => `Um riff de ${riff} colcheias repete sobre um compasso de ${bar} colcheias. Depois de quantas colcheias os dois começam juntos de novo?`,
          explain: (riff, bar, total) => `É o menor múltiplo comum de ${riff} e ${bar}: ${total}. São ${total / riff} voltas do riff e ${total / bar} compassos.`,
        },
        listen: {
          ask: 'A nota aguda marca o começo do compasso. Quantas notas ele tem?',
          explainFour: 'Quatro: o chão de sempre.', explain: (n) => `Conte a partir da aguda até a próxima: ${n}.`,
        },
      },
    },
  },
}

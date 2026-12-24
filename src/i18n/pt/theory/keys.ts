import type { Texts } from '../..'
import { plural } from '../../shape'

export const keys: Texts['theory']['keys'] = {
  name: 'Tons', objective: 'O que quer dizer uma música estar "em Sol", e como mudar isso.',
  lessons: {
    't-fifths': {
      title: 'Círculo das quintas', summary: 'O mapa de todos os tons, de 7 em 7',
      cards: {
        first: {
          title: 'De sete em sete',
          text: [
            'Saia de Dó e some 7: Sol. Mais 7: Ré. Mais 7: Lá. Você passa por todas as doze notas antes de voltar, porque 7 e 12 não têm divisor em comum.',
            'Cada passo para a direita acrescenta um sustenido à escala. Para a esquerda, um bemol.',
          ],
          listen: ['De 7 em 7: todas as doze', 'De 3 em 3: só quatro', 'De 4 em 4: só três'],
        },
        second: {
          title: 'Contando acidentes',
          text: [
            'Dó tem zero. Sol tem 1 sustenido, Ré tem 2, Lá tem 3. Do outro lado, Fá tem 1 bemol, Si♭ tem 2, Mi♭ tem 3.',
            'E uma surpresa: sete notas seguidas do círculo, F C G D A E B, são exatamente a escala de Dó maior.',
          ],
        },
      },
      questions: {
        accidentals: {
          ask: (key) => `Quantos acidentes tem ${key} maior?`,
          count: (n) => (n > 0 ? plural(n, 'sustenido', 'sustenidos') : plural(-n, 'bemol', 'bemóis')),
          explain: (key, steps, notes) => `${key} está a ${plural(steps, 'passo', 'passos')} de Dó no círculo: ${notes}.`,
        },
        'fifth-above': { ask: (from) => `Marque a quinta acima de ${from}`, explain: (from, to) => `${from} mais 7 semitons é ${to}.` },
        'why-twelve': {
          ask: 'Por que andar de 7 em 7 passa por todas as doze notas?',
          right: 'Porque 7 e 12 não têm divisor em comum',
          wrong: ['Porque 7 é ímpar', 'Porque existem 7 teclas brancas', 'Porque 7 é mais da metade de 12'],
          explain: 'De 3 em 3 você só visita 4 notas, porque 3 divide 12. O 7 não divide nem compartilha divisor, então só volta depois das doze.',
        },
        sequence: { ask: (from) => `Continue o círculo das quintas a partir de ${from}`, explain: (notes) => `Sempre mais 7: ${notes}.` },
      },
    },
    't-degrees': {
      title: 'Graus', summary: 'Tônica, tensão e a volta para casa',
      cards: {
        first: {
          title: 'Números em vez de nomes',
          text: [
            'Numere as notas da escala de I a VII. O I é a casa. O V é a tensão que quer voltar para casa. O IV é o passeio.',
            'Pensando em graus, uma música vira receita: I V vi IV é a mesma em qualquer tom.',
          ],
          listen: ['I IV V I em Dó', 'I V vi IV em Sol', 'I V vi IV em Dó'],
        },
      },
      questions: {
        'note-name': { ask: (n, degree, key) => `Qual é a ${n}ª nota (grau ${degree}) de ${key} maior?` },
        'play-fifth': { ask: (key) => `Toque o V grau de ${key} maior`, explain: (note) => `O quinto grau está 7 semitons acima: ${note}.` },
        'hear-cadence': {
          ask: 'Essa sequência termina em casa ou fica no ar?', home: 'Termina em casa', open: 'Fica no ar',
          explainHome: 'O último acorde é o I: descansa.', explainOpen: 'Parou no V: o ouvido pede a volta.',
        },
      },
    },
    't-transpose': {
      title: 'Trocar de tom', summary: 'Somar o mesmo número em tudo',
      cards: {
        first: {
          title: 'Uma soma só',
          text: [
            'Transpor é somar a mesma distância a todas as notas. De Dó para Ré são 2: então C F G vira D G A.',
            'As distâncias entre os acordes não mudam, por isso a música continua a mesma. É o que o botão de tom faz na página de músicas.',
            'Capotraste é a mesma conta na guitarra: na casa 2, tudo soa 2 semitons acima.',
          ],
        },
      },
      questions: {
        sequence: { ask: (chords, from, to) => `Passe ${chords} de ${from} para ${to}`, explain: (n, chords) => `Some ${n} semitons a cada um: ${chords}.` },
        capo: { ask: (fret, shape) => `Capotraste na casa ${fret}, forma de ${shape}. Que acorde soa?`, explain: (shape, fret, chord) => `${shape} mais ${fret} é ${chord}.` },
        semitones: { ask: (from, to) => `Para passar de ${from} para ${to}, quantos semitons você soma?`, explain: (a, b, n) => `No relógio, de ${a} até ${b} são ${n}.` },
      },
    },
  },
}

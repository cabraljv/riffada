import type { Texts } from '../..'
import { tex } from '../../shape'

export const notes: Texts['theory']['notes'] = {
  name: 'Notas', objective: 'Os doze sons que existem e o que faz um ser mais agudo que o outro.',
  lessons: {
    't-twelve': {
      title: 'Doze sons', summary: 'Sete nomes e cinco vizinhos',
      cards: {
        first: {
          title: 'Só existem doze',
          text: [
            'Dó, Ré, Mi, Fá, Sol, Lá, Si. Em cifra: C, D, E, F, G, A, B. São as teclas brancas.',
            'Entre elas moram cinco teclas pretas. Subindo um degrau você põe ♯ (sustenido), descendo põe ♭ (bemol). O mesmo som pode ter dois nomes: C♯ e D♭ são a mesma tecla.',
          ],
          listen: ['As sete brancas', 'As doze, uma por uma', 'C♯ na subida, D♭ na descida'],
        },
        second: {
          title: 'Onde falta a tecla preta',
          text: [
            'Entre Mi e Fá não há preta. Entre Si e Dó também não. Esses pares já são vizinhos colados.',
            'Guarde essa assimetria: é ela que dá forma às escalas.',
          ],
          listen: ['Mi e Fá, colados', 'Si e Dó, colados', 'Dó e Ré, com a preta no meio', 'Mi e Fá num riff'],
        },
      },
      questions: {
        key: { ask: (note) => `Toque a nota ${note}`, explain: (note) => `${note} fica ali.` },
        enharmonic: {
          ask: (sharp) => `Qual é o outro nome de ${sharp}?`,
          explain: (sharp, below, flat, above) => `${sharp} é um degrau acima de ${below}, e ${flat} é um degrau abaixo de ${above}. A tecla é a mesma.`,
        },
        'no-black-key': {
          ask: 'Entre quais notas não existe tecla preta?',
          right: ['Mi e Fá', 'Si e Dó'], wrong: ['Dó e Ré', 'Fá e Sol', 'Lá e Si', 'Ré e Mi', 'Sol e Lá'],
          explain: 'Mi com Fá e Si com Dó já são vizinhos: não cabe nada no meio.',
        },
        letter: {
          names: ['Dó', 'Ré', 'Mi', 'Fá', 'Sol', 'Lá', 'Si'],
          ask: (name) => `Na cifra, ${name} é qual letra?`,
          explain: 'A ordem das letras começa em Lá: A é Lá, B é Si, C é Dó.',
        },
      },
    },
    't-octave': {
      title: 'Som é número', summary: 'Frequência, oitava e a raiz doze de dois',
      cards: {
        first: {
          title: 'Agudo é vibrar mais',
          text: [
            'Uma nota é algo vibrando muitas vezes por segundo. Essa contagem é a frequência, em hertz. O Lá do diapasão vibra 440 vezes.',
            'Dobre a frequência e você ouve a mesma nota, mais aguda. Isso é uma oitava: 220, 440, 880.',
          ],
          listen: ['Lá 220 e Lá 440'],
        },
        second: {
          title: 'Doze passos iguais',
          text: [
            'A oitava é dividida em doze passos, e todos multiplicam a frequência pelo mesmo número. Depois dos doze, ela tem que dobrar:',
            tex`$$x^{12} = 2 \\ x = \sqrt[12]{2} \approx \dest{1,0595}$$`,
            'Para achar qualquer nota, parta do Lá de 440 Hz e suba $n$ passos:',
            tex`$$f = 440 \times 2^{\frac{n}{12}}$$ Três passos acima, $n = 3$, dá 523 Hz: é o Dó.`,
          ],
        },
      },
      questions: {
        'octave-hz': {
          askUp: (f) => `Uma nota vibra a ${f} Hz. Quantos hertz tem a oitava de cima?`,
          askDown: (f) => `Uma nota vibra a ${f} Hz. Quantos hertz tem a oitava de baixo?`,
          explainUp: (f, to) => tex`Oitava acima dobra: $${f} \times 2 = \dest{${to}}$.`,
          explainDown: (f, to) => tex`Oitava abaixo divide por dois: $\frac{${f}}{2} = \dest{${to}}$.`,
        },
        'up-octaves': {
          ask: (octaves) => `Partindo de 110 Hz, quantos hertz depois de subir ${octaves} oitavas?`,
          explain: (octaves, to) => tex`Cada oitava dobra: $110 \times 2^{${octaves}} = \dest{${to}}$.`,
        },
        'twelfth-root': {
          ask: 'Por que cada semitom multiplica a frequência por cerca de 1,0595?',
          right: 'Porque doze vezes isso, multiplicando, dá 2',
          wrong: ['Porque 1,0595 × 12 dá 440', 'Porque é a metade de um tom', 'Porque foi medido no primeiro piano'],
          explain: tex`Multiplicado por ele mesmo doze vezes, dá exatamente uma oitava: $1,0595^{12} \approx \dest{2}$.`,
        },
        'hear-higher': {
          ask: 'Ouça as duas notas. A segunda é mais aguda ou mais grave?', higher: 'Mais aguda', lower: 'Mais grave', same: 'Igual',
          explainHigher: 'A segunda vibra mais rápido.', explainLower: 'A segunda vibra mais devagar.',
        },
        'hear-octave': {
          ask: 'É uma oitava?', yes: 'Sim, é a mesma nota', no: 'Não',
          explainYes: 'As duas se fundem: uma vibra exatamente o dobro da outra.',
          explainNo: (semitones) => `Aqui são ${semitones} semitons, e a oitava tem 12.`,
        },
      },
    },
  },
}

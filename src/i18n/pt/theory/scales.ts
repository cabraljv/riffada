import type { Texts } from '../..'
import { plural, tex } from '../../shape'

export const scales: Texts['theory']['scales'] = {
  name: 'Escalas', objective: 'Escolher algumas das doze notas. A escolha é o clima da música.',
  lessons: {
    't-major': {
      title: 'Escala maior', summary: 'A receita 2 2 1 2 2 2 1',
      cards: {
        first: {
          title: 'Uma receita de passos',
          text: [
            'Comece em qualquer nota e ande: tom, tom, semitom, tom, tom, tom, semitom. Em números: 2 2 1 2 2 2 1.',
            tex`$$2 + 2 + 1 + 2 + 2 + 2 + 1 = \dest{12}$$ Tem que dar 12, senão você não volta para casa.`,
          ],
        },
        second: {
          title: 'Cada letra uma vez',
          text: ['Em Fá maior a quarta nota é Si bemol, não Lá sustenido, mesmo sendo a mesma tecla. A regra é usar cada letra uma vez só: F G A B♭ C D E.'],
          listen: ['Só a 4ª nota: B♭', 'Se fosse B natural'],
        },
      },
      questions: {
        play: { ask: (key) => `Toque a escala de ${key} maior, em ordem, começando em ${key}`, explain: (notes) => `${notes}. Os passos são 2 2 1 2 2 2 1.` },
        recipe: { ask: 'Monte a receita da escala maior', tone: 'tom', semitone: 'semitom', explain: 'Tom, tom, semitom, tom, tom, tom, semitom.' },
        'missing-note': {
          ask: (key, notes) => `Que nota falta em ${key} maior? ${notes}`,
          explain: (from, steps, to) => `De ${from} até a próxima são ${plural(steps, 'semitom', 'semitons')}: ${to}.`,
        },
        spelling: { ask: (key) => `Qual é a grafia certa de ${key} maior?`, explain: 'Cada letra aparece uma vez, sem repetir nem pular.' },
      },
    },
    't-minor': {
      title: 'Escala menor', summary: 'As mesmas notas, outra casa',
      cards: {
        first: {
          title: 'A receita menor',
          text: ['Os passos agora são 2 1 2 2 1 2 2. O semitom chega cedo, entre a segunda e a terceira nota, e é isso que escurece.'],
          listen: ['Cavalgada menor'],
        },
        second: {
          title: 'O relativo',
          text: [
            'Lá menor usa exatamente as notas de Dó maior. Muda só a nota que é a casa.',
            'Todo tom maior tem um menor escondido três semitons abaixo. Dó é 0, e 0 − 3 = −3, que no relógio é 9: Lá.',
          ],
        },
      },
      questions: {
        relative: {
          ask: (key) => `Qual é o relativo menor de ${key} maior?`,
          explain: (key, minor) => `Três semitons abaixo de ${key}: ${minor} menor. Também é a sexta nota da escala.`,
        },
        play: { ask: (key) => `Toque a escala de ${key} menor, em ordem`, explain: (notes, major) => `${notes}. As mesmas notas de ${major} maior.` },
        recipe: { ask: 'Monte a receita da escala menor natural', tone: 'tom', semitone: 'semitom', explain: 'Tom, semitom, tom, tom, semitom, tom, tom.' },
        listen: {
          ask: 'Ouça a escala. É maior ou menor?', major: 'Maior', minor: 'Menor',
          explainMajor: 'A terceira nota fica 4 semitons acima da primeira.', explainMinor: 'A terceira nota fica só 3 semitons acima da primeira.',
        },
      },
    },
    't-penta': {
      title: 'Pentatônicas', summary: 'Tirar duas notas para nunca errar',
      cards: {
        first: {
          title: 'Subtraindo o conflito',
          text: [
            'Na escala maior, os dois semitons são os pontos de atrito. Tire uma nota de cada par, a 4ª e a 7ª, e sobram cinco que combinam entre si.',
            'A pentatônica maior é 2 2 3 2 3. Começando na sexta nota, as mesmas cinco viram a pentatônica menor: 3 2 2 3 2.',
          ],
          listen: ['As cinco começando em Lá', 'Frase de rock em Lá'],
        },
        second: {
          title: 'Preto no branco',
          text: [
            'As cinco teclas pretas do piano formam uma pentatônica: Sol♭ maior, ou Mi♭ menor. Improvise só nas pretas e tudo soa bem.',
            tex`$$7 + 5 = \dest{12}$$ Cinco é o que falta em sete: tire a escala de Dó maior do relógio e sobra uma pentatônica.`,
          ],
        },
      },
      questions: {
        'major-clock': { ask: (key) => `Marque as cinco notas da pentatônica maior de ${key}`, explain: (notes) => `${notes}: a escala maior sem a 4ª e a 7ª.` },
        'minor-play': { ask: (key) => `Toque a pentatônica menor de ${key}, em ordem`, explain: (notes) => `${notes}. Passos 3 2 2 3 2.` },
        'dropped-notes': {
          ask: 'Quais notas saem da escala maior para virar pentatônica?',
          right: 'A 4ª e a 7ª', wrong: ['A 2ª e a 5ª', 'A 3ª e a 6ª', 'A 1ª e a 5ª'],
          explain: 'São as duas que ficam a um semitom de uma vizinha.',
        },
        recipe: { ask: (steps) => `Complete a receita da pentatônica menor: ${steps}`, explain: (sum) => `A soma tem que dar 12: ${sum}.` },
      },
    },
    't-modes': {
      title: 'Modos', summary: 'Girar a escala como quem gira um volante',
      cards: {
        first: {
          title: 'Rotação',
          text: [
            'Pegue 2 2 1 2 2 2 1 e mande o primeiro número para o fim: 2 1 2 2 2 1 2. Nasceu o dórico. Gire de novo e vem o frígio.',
            'São sete números, então são sete rotações, e cada uma é um modo. As notas não mudam, muda quem é a casa.',
          ],
        },
        second: {
          title: 'O clima de cada um',
          text: ['Jônio é a própria maior. Dórico é um menor esperançoso. Frígio começa com semitom e soa ameaçador, o favorito do thrash. Lídio flutua. Mixolídio é rock e baião. Eólio é a menor natural. Lócrio nunca descansa.'],
          listen: ['Riff frígio', 'Frase dórica', 'Riff mixolídio', 'Frase lídia'],
        },
      },
      questions: {
        steps: {
          names: ['Jônio', 'Dórico', 'Frígio', 'Lídio', 'Mixolídio', 'Eólio', 'Lócrio'],
          ask: (steps) => `Qual modo tem os passos ${steps}?`,
          explain: (n, mode) => `É a escala maior começando na ${n}ª nota: ${mode}.`,
        },
        rotate: {
          ask: (n) => `Gire 2 2 1 2 2 2 1 em ${plural(n, 'posição', 'posições')} para a esquerda`,
          explain: (n, steps) => `${n === 1 ? 'O primeiro número vai' : `Os ${n} primeiros números vão`} para o fim: ${steps}.`,
        },
        listen: {
          ask: 'Qual destas escalas está tocando?',
          explain: {
            phrygian: 'Começa com um semitom, já tenso.', lydian: 'A quarta nota é mais alta que na maior: flutua.',
            major: '2 2 1 no começo: a escala de sempre.', minor: '2 1 2 no começo: triste, sem tensão extra.',
          },
        },
      },
    },
  },
}

import type { Texts } from '../..'

/** The start of tunes almost everybody knows, to give each leap an anchor. By number of half steps. */
const ANCHORS: Record<number, string> = {
  3: 'como o começo de Greensleeves', 4: 'como o começo de When the Saints Go Marching In', 5: 'como o começo da Marcha Nupcial de Wagner',
  7: 'como o começo de Brilha, Brilha, Estrelinha', 12: 'a mesma nota, mais aguda',
}

export const ear: Texts['theory']['ear'] = {
  name: 'Ouvido', objective: 'Reconhecer pelo som o que você já sabe explicar.',
  lessons: {
    't-hear-leaps': {
      title: 'Reconhecer saltos', summary: 'Cantar, comparar e só depois dar nome',
      cards: {
        first: {
          title: 'Cante antes de responder',
          text: [
            'Ouça, repita com a voz e só então dê o nome. Para cantar, a cabeça precisa medir a distância, e é essa medida que você quer treinar.',
            'Não precisa cantar bonito. Murmurar já serve.',
          ],
          listen: ['Cante isto', 'Agora desce', 'Um passo e um salto'],
        },
        second: {
          title: 'Melodias de apoio',
          text: [
            'Ligue cada salto ao começo de uma melodia que você já conhece. Terça menor: Greensleeves. Terça maior: When the Saints Go Marching In.',
            'Quarta justa: a Marcha Nupcial de Wagner. Quinta justa: Brilha, Brilha, Estrelinha, no salto entre os dois "brilha".',
          ],
          listen: ['Terça menor: Greensleeves', 'Terça maior: When the Saints', 'Quarta: Marcha Nupcial', 'Quinta: Brilha, Brilha'],
        },
      },
      questions: {
        leap: { ask: 'Que salto é este, de baixo para cima?', explain: (semitones) => `${semitones} semitons: ${ANCHORS[semitones]}.` },
        imitate: {
          ask: 'Ouça as três notas e toque igual, começando pela marcada',
          explain: (notes) => `Eram ${notes}. Se travou, cante a melodia e procure uma nota por vez.`,
        },
        bigger: {
          ask: 'Você vai ouvir dois saltos. Qual é o maior?', first: 'O primeiro', second: 'O segundo',
          explain: (first, second) => `O primeiro tem ${first} ${first === 1 ? 'semitom' : 'semitons'} e o segundo tem ${second}.`,
        },
        contour: {
          ask: 'Que desenho a melodia faz?', upUp: 'Sobe e sobe', downDown: 'Desce e desce', upDown: 'Sobe e desce', downUp: 'Desce e sobe',
          explain: 'Acompanhe com a mão no ar enquanto ouve: ela mostra para onde a voz foi.',
        },
      },
    },
    't-hear-chords': {
      title: 'Tirar acordes de ouvido', summary: 'Primeiro o baixo, depois maior ou menor',
      cards: {
        first: {
          title: 'Comece pelo baixo',
          text: [
            'Para tirar uma música, não cace o acorde inteiro. Cante a nota mais grave de cada compasso e procure essa nota no instrumento. Quase sempre ela é a tônica.',
            'Depois decida uma coisa só: é maior ou é menor?',
          ],
        },
        second: {
          title: 'Ache a casa',
          text: [
            'A casa é o acorde em que a música poderia acabar. Achou a casa, achou o tom, e com ele os sete acordes do campo harmônico.',
            'Teste primeiro o I, o IV, o V e o vi. No rock e no pop eles resolvem a maioria das músicas.',
          ],
          listen: ['Onde é a casa?'],
        },
      },
      questions: {
        'second-chord': {
          ask: (first) => `O primeiro acorde é ${first}. Qual é o segundo?`,
          explain: { 3: 'O baixo subiu 5 semitons: é o IV.', 4: 'O baixo subiu 7 semitons: é o V.', 5: 'O baixo subiu 9 semitons e o acorde é menor: é o vi.' },
        },
        intruder: {
          ask: 'Dois acordes são maiores e um é menor. Qual é o menor?', options: ['O primeiro', 'O segundo', 'O terceiro'],
          explain: 'No menor, a nota do meio é um semitom mais baixa e o som fecha.',
        },
        bass: {
          ask: 'Toque o baixo destes três acordes, em ordem, começando pela nota marcada',
          explain: (notes) => `O baixo fez ${notes}. Repare que é a tônica de cada acorde.`,
        },
        loop: {
          ask: 'Qual sequência está tocando?',
          explain: {
            4: 'O segundo baixo subiu bastante, até o G, e o terceiro acorde é menor.', 5: 'O segundo acorde já é menor: é o Am.',
            3: 'Nenhum acorde menor, e o último é igual ao primeiro.',
          },
        },
      },
    },
  },
}

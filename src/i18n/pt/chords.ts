import type { Texts } from '..'

export const chords: Texts['chords'] = {
  title: 'Acordes',
  search: 'Procurar um acorde',
  show: 'Ver',
  onNeck: (spoken) => `${spoken} no braço`,
  unknown: (name) => `Não conheço o acorde ${name}. Escreva como na cifra: Am, F#m7, C9, D/F#.`,
  shapes: 'Posição',
  easiest: 'Mais fácil',
  atFret: (n) => `Casa ${n}`,
  autoNext: (next) => `Acertou, vem o próximo: ${next}`,
  polished: 'Toquei, tirar a ferrugem',
  playedNow: 'Toquei agora',
  state: { new: 'Falta aprender', rusty: 'Enferrujando', known: 'Você sabe' },
  position: (fret) => `${fret}ª`,
  listener: {
    start: 'Ouvir minha guitarra',
    stop: 'Parar de ouvir',
    deaf: 'Não estou ouvindo',
    play: (chord) => `Toque o ${chord}`,
    strumAll: 'Bata todas as cordas do acorde na sua guitarra.',
    soundsLike: (heard) => `Parece ${heard}`,
    checkFingers: (chord) => `Confira os dedos do ${chord}.`,
    clean: (chord) => `${chord} limpo`,
    allRang: 'Todas as cordas soaram.',
  },
  peek: {
    label: (chord) => `Acorde ${chord}`,
    on3d: 'Ver na guitarra 3D',
    noShape: 'Ainda não tenho o desenho deste acorde.',
  },
}

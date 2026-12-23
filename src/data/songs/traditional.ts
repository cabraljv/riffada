import { chordChart, riff } from '../../music/chart'
import type { Song } from './types'

/** Canções populares, hinos e cantigas em domínio público. */
export const TRADITIONAL: Song[] = [
  {
    id: 'happy-birthday', title: 'Parabéns pra Você', artist: 'Melodia tradicional', type: 'riff', level: 1, rights: 'public',
    about: 'A mais pedida em qualquer festa. Compasso de três.',
    chart: riff('r*2 3:0*0.75 3:0*0.25 3:2*1 3:0*1 2:1*1 2:0*2 3:0*0.75 3:0*0.25 3:2*1 3:0*1 2:3*1 2:1*2 3:0*0.75 3:0*0.25 1:3*1 1:0*1 2:1*1 2:0*1 3:2*1 1:1*0.75 1:1*0.25 1:0*1 2:1*1 2:3*1 2:1*3', { bpm: 96, meter: 3, drums: 'waltz', tone: 'crunch' }),
  },
  {
    id: 'jingle-bells', title: 'Jingle Bells', artist: 'James Lord Pierpont', type: 'riff', level: 1, rights: 'public',
    about: 'O refrão inteiro cabe na 2ª e na 3ª corda, até a casa 3. Fica ótimo rápido e distorcido.',
    chart: riff(`2:0*1 2:0*1 2:0*2 | 2:0*1 2:0*1 2:0*2 | 2:0*1 2:3*1 3:0*1.5 3:2 | 2:0*4 | 2:1*1 2:1*1 2:1*1.5 2:1 | 2:1*1 2:0*1 2:0*1 2:0 2:0 | 2:0*1 3:2*1 3:2*1 2:0*1 | 3:2*2 2:3*2
      | 2:0*1 2:0*1 2:0*2 | 2:0*1 2:0*1 2:0*2 | 2:0*1 2:3*1 3:0*1.5 3:2 | 2:0*4 | 2:1*1 2:1*1 2:1*1.5 2:1 | 2:1*1 2:0*1 2:0*1 2:0 2:0 | 2:3*1 2:3*1 2:1*1 3:2*1 | 3:0*4`, { bpm: 132, drums: 'punk', tone: 'crunch' }),
  },
  {
    id: 'silent-night', title: 'Noite Feliz', artist: 'Franz Gruber', type: 'riff', level: 1, rights: 'public',
    about: 'Lenta, contando até seis. Passa por todas as cordas menos a 6ª, sem sair da ponta do braço.',
    chart: riff(`3:0*1.5 3:2 3:0*1 4:2*3 | 3:0*1.5 3:2 3:0*1 4:2*3 | 2:3*2 2:3*1 2:0*3 | 2:1*2 2:1*1 3:0*3
      | 3:2*2 3:2*1 2:1*1.5 2:0 3:2*1 | 3:0*1.5 3:2 3:0*1 4:2*3 | 3:2*2 3:2*1 2:1*1.5 2:0 3:2*1 | 3:0*1.5 3:2 3:0*1 4:2*3
      | 2:3*2 2:3*1 1:1*1.5 2:3 2:0*1 | 2:1*3 1:0*3 | 2:1*1.5 3:0 4:2*1 3:0*1.5 4:3 4:0*1 | 5:3*6`, { bpm: 132, meter: 6, drums: 'six', tone: 'crunch' }),
  },
  {
    id: 'casinha-pequenina', title: 'A Casinha Pequenina', artist: 'Modinha brasileira', type: 'riff', level: 1, rights: 'public',
    about: 'Já estava impressa em 1911. Frases curtas em tom menor, com pausa no fim de cada uma para achar a próxima corda.',
    chart: riff(`r 3:2 3:2 3:2 | 3:2 2:1 3:3 3:2 | 3:2 3:0 4:4 3:0 | 3:3*2 | r*1 4:2 4:2 | 4:3 3:0 3:2 3:3 | 3:2*2
      | r 3:2 3:2 3:2 | 3:2 2:1 3:3 3:2 | 3:2 3:0 4:4 3:0 | 3:3*2 | r*1 4:2 4:2 | 4:3 3:0 3:2 3:3 | 3:2*2
      | 3:3*1 3:3 3:2 | 3:0 3:0 3:3 3:2 | 3:0 4:3 3:2 3:0 | 4:3 3:2 3:0 4:3 | 4:2*1 3:0*1 | 4:3*1 4:2*1 | 3:2*2
      | 3:3*1 3:3 3:2 | 3:0 3:0 3:3 3:2 | 3:0 4:3 3:2 3:0 | 4:3 3:2 3:0 4:3 | 4:2*1 3:0*1 | 5:4*1 4:2*1 | 4:0*2`, { bpm: 72, meter: 2, drums: 'slow', tone: 'clean' }),
  },
  {
    id: 'greensleeves', title: 'Greensleeves', artist: 'Canção inglesa do século 16', type: 'riff', level: 2, rights: 'public',
    about: 'Melodia em três, boa com som limpo ou pesado. Nas notas pontuadas, segure a primeira sem pressa.',
    chart: riff(`r*2 3:2*1 | 2:1*2 2:3*1 | 1:0*1.5 1:1 1:0*1 | 2:3*2 2:0*1 | 3:0*1.5 3:2 2:0*1 | 2:1*2 3:2*1 | 3:2*1.5 3:1 3:2*1 | 2:0*2 3:1*1 | 4:2*2 3:2*1
      | 2:1*2 2:3*1 | 1:0*1.5 1:1 1:0*1 | 2:3*2 2:0*1 | 3:0*1.5 3:2 2:0*1 | 2:1*1.5 2:0 3:2*1 | 3:1*1.5 4:4 3:1*1 | 3:2*3 | 3:2*3
      | 1:3*3 | 1:3*1.5 1:2 1:0*1 | 2:3*2 2:0*1 | 3:0*1.5 3:2 2:0*1 | 2:1*2 3:2*1 | 3:2*1.5 3:1 3:2*1 | 2:0*2 3:1*1 | 4:2*3
      | 1:3*3 | 1:3*1.5 1:2 1:0*1 | 2:3*2 2:0*1 | 3:0*1.5 3:2 2:0*1 | 2:1*1.5 2:0 3:2*1 | 3:1*1.5 4:4 3:1*1 | 3:2*3 | 3:2*3`, { bpm: 126, meter: 3, drums: 'waltz', tone: 'crunch' }),
  },
  {
    id: 'drunken-sailor', title: 'Drunken Sailor', artist: 'Canção de marinheiros', type: 'riff', level: 2, rights: 'public',
    about: 'Muita nota repetida: a mão esquerda descansa e a direita treina palhetada alternada.',
    chart: riff(`2:0*1 2:0 2:0 2:0*1 2:0 2:0 | 2:0*1 4:2*1 3:0*1 2:0*1 | 3:2*1 3:2 3:2 3:2*1 3:2 3:2 | 3:2*1 4:0*1 4:4*1 3:2*1
      | 2:0*1 2:0 2:0 2:0*1 2:0 2:0 | 2:0*1 2:2*1 2:3*1 1:0*1 | 2:3*1 2:0*1 3:2*1 4:4*1 | 4:2*2 4:2*2`, { bpm: 116, repeat: 3, drums: 'punk' }),
  },
  {
    id: 'korobeiniki', title: 'Korobeiniki', artist: 'Canção folclórica russa', type: 'riff', level: 3, rights: 'public',
    about: 'O tema do jogo de blocos. Três cordas e muita agilidade.',
    chart: riff('1:0*1 2:0 2:1 2:3*1 2:1 2:0 3:2*1 3:2 2:1 1:0*1 2:3 2:1 2:0*1.5 2:1 2:3*1 1:0*1 2:1*1 3:2*1 3:2*2 r 2:3*1 1:1 1:5:4*1 1:3 1:1 1:0*1.5 2:1 1:0*1 2:3 2:1 2:0*1 2:0 2:1 2:3*1 1:0*1 2:1*1 3:2*1 3:2*1 r*1', { bpm: 126, repeat: 2, drums: 'metal' }),
  },
  {
    id: 'rising-sun', title: 'The House of the Rising Sun', artist: 'Canção tradicional', type: 'chords', level: 2, rights: 'public',
    about: 'Conta até seis. O Fmaj7 entra no lugar da pestana.',
    chart: chordChart('Am | C | D | Fmaj7 | Am | C | E | E | Am | C | D | Fmaj7 | Am | E | Am | E', 'six', { bpm: 168, repeat: 2, tone: 'clean' }),
  },
  {
    id: 'amazing', title: 'Amazing Grace', artist: 'Hino tradicional', type: 'chords', level: 1, rights: 'public',
    about: 'Três acordes, compasso de três, bem devagar.',
    chart: chordChart('G | G | C | G | G | G | D | D | G | G | C | G | G | D | G | G', 'waltz', { bpm: 84, repeat: 2, tone: 'clean' }),
  },
  {
    id: 'saints', title: 'When the Saints Go Marching In', artist: 'Spiritual tradicional', type: 'chords', level: 1, rights: 'public',
    about: 'Só G, C e D, e o G ocupa seis compassos seguidos. Dá para pensar na batida antes de pensar nas trocas.',
    chart: chordChart('G | G | G | G | G | G | D | D | G | G | C | C | G | D | G | G', 'classic', { bpm: 120, repeat: 2 }),
  },
  {
    id: 'in-the-pines', title: 'In the Pines', artist: 'Canção tradicional', type: 'chords', level: 2, rights: 'public',
    about: 'Também conhecida como Where Did You Sleep Last Night, que o Nirvana tocou no acústico. Compasso de três, com A e G trocando rápido.',
    chart: chordChart('E | E | A | G | B7 | B7 | E | E', 'waltz', { bpm: 108, repeat: 5 }),
  },
]

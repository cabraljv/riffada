import { chordChart, riff } from '../../music/chart'
import type { Song } from './tipos'

/** Canções populares, hinos e cantigas em domínio público. */
export const TRADICIONAIS: Song[] = [
  {
    id: 'parabens', titulo: 'Parabéns pra Você', artista: 'Melodia tradicional', tipo: 'riff', nivel: 1, dominio: 'publico',
    sobre: 'A mais pedida em qualquer festa. Compasso de três.',
    chart: riff('r*2 3:0*0.75 3:0*0.25 3:2*1 3:0*1 2:1*1 2:0*2 3:0*0.75 3:0*0.25 3:2*1 3:0*1 2:3*1 2:1*2 3:0*0.75 3:0*0.25 1:3*1 1:0*1 2:1*1 2:0*1 3:2*1 1:1*0.75 1:1*0.25 1:0*1 2:1*1 2:3*1 2:1*3', { bpm: 96, meter: 3, drums: 'valsa', tone: 'crunch' }),
  },
  {
    id: 'jingle-bells', titulo: 'Jingle Bells', artista: 'James Lord Pierpont', tipo: 'riff', nivel: 1, dominio: 'publico',
    sobre: 'O refrão inteiro cabe na 2ª e na 3ª corda, até a casa 3. Fica ótimo rápido e distorcido.',
    chart: riff(`2:0*1 2:0*1 2:0*2 | 2:0*1 2:0*1 2:0*2 | 2:0*1 2:3*1 3:0*1.5 3:2 | 2:0*4 | 2:1*1 2:1*1 2:1*1.5 2:1 | 2:1*1 2:0*1 2:0*1 2:0 2:0 | 2:0*1 3:2*1 3:2*1 2:0*1 | 3:2*2 2:3*2
      | 2:0*1 2:0*1 2:0*2 | 2:0*1 2:0*1 2:0*2 | 2:0*1 2:3*1 3:0*1.5 3:2 | 2:0*4 | 2:1*1 2:1*1 2:1*1.5 2:1 | 2:1*1 2:0*1 2:0*1 2:0 2:0 | 2:3*1 2:3*1 2:1*1 3:2*1 | 3:0*4`, { bpm: 132, drums: 'punk', tone: 'crunch' }),
  },
  {
    id: 'noite-feliz', titulo: 'Noite Feliz', artista: 'Franz Gruber', tipo: 'riff', nivel: 1, dominio: 'publico',
    sobre: 'Lenta, contando até seis. Passa por todas as cordas menos a 6ª, sem sair da ponta do braço.',
    chart: riff(`3:0*1.5 3:2 3:0*1 4:2*3 | 3:0*1.5 3:2 3:0*1 4:2*3 | 2:3*2 2:3*1 2:0*3 | 2:1*2 2:1*1 3:0*3
      | 3:2*2 3:2*1 2:1*1.5 2:0 3:2*1 | 3:0*1.5 3:2 3:0*1 4:2*3 | 3:2*2 3:2*1 2:1*1.5 2:0 3:2*1 | 3:0*1.5 3:2 3:0*1 4:2*3
      | 2:3*2 2:3*1 1:1*1.5 2:3 2:0*1 | 2:1*3 1:0*3 | 2:1*1.5 3:0 4:2*1 3:0*1.5 4:3 4:0*1 | 5:3*6`, { bpm: 132, meter: 6, drums: 'seis', tone: 'crunch' }),
  },
  {
    id: 'casinha-pequenina', titulo: 'A Casinha Pequenina', artista: 'Modinha brasileira', tipo: 'riff', nivel: 1, dominio: 'publico',
    sobre: 'Já estava impressa em 1911. Frases curtas em tom menor, com pausa no fim de cada uma para achar a próxima corda.',
    chart: riff(`r 3:2 3:2 3:2 | 3:2 2:1 3:3 3:2 | 3:2 3:0 4:4 3:0 | 3:3*2 | r*1 4:2 4:2 | 4:3 3:0 3:2 3:3 | 3:2*2
      | r 3:2 3:2 3:2 | 3:2 2:1 3:3 3:2 | 3:2 3:0 4:4 3:0 | 3:3*2 | r*1 4:2 4:2 | 4:3 3:0 3:2 3:3 | 3:2*2
      | 3:3*1 3:3 3:2 | 3:0 3:0 3:3 3:2 | 3:0 4:3 3:2 3:0 | 4:3 3:2 3:0 4:3 | 4:2*1 3:0*1 | 4:3*1 4:2*1 | 3:2*2
      | 3:3*1 3:3 3:2 | 3:0 3:0 3:3 3:2 | 3:0 4:3 3:2 3:0 | 4:3 3:2 3:0 4:3 | 4:2*1 3:0*1 | 5:4*1 4:2*1 | 4:0*2`, { bpm: 72, meter: 2, drums: 'lento', tone: 'limpo' }),
  },
  {
    id: 'greensleeves', titulo: 'Greensleeves', artista: 'Canção inglesa do século 16', tipo: 'riff', nivel: 2, dominio: 'publico',
    sobre: 'Melodia em três, boa com som limpo ou pesado. Nas notas pontuadas, segure a primeira sem pressa.',
    chart: riff(`r*2 3:2*1 | 2:1*2 2:3*1 | 1:0*1.5 1:1 1:0*1 | 2:3*2 2:0*1 | 3:0*1.5 3:2 2:0*1 | 2:1*2 3:2*1 | 3:2*1.5 3:1 3:2*1 | 2:0*2 3:1*1 | 4:2*2 3:2*1
      | 2:1*2 2:3*1 | 1:0*1.5 1:1 1:0*1 | 2:3*2 2:0*1 | 3:0*1.5 3:2 2:0*1 | 2:1*1.5 2:0 3:2*1 | 3:1*1.5 4:4 3:1*1 | 3:2*3 | 3:2*3
      | 1:3*3 | 1:3*1.5 1:2 1:0*1 | 2:3*2 2:0*1 | 3:0*1.5 3:2 2:0*1 | 2:1*2 3:2*1 | 3:2*1.5 3:1 3:2*1 | 2:0*2 3:1*1 | 4:2*3
      | 1:3*3 | 1:3*1.5 1:2 1:0*1 | 2:3*2 2:0*1 | 3:0*1.5 3:2 2:0*1 | 2:1*1.5 2:0 3:2*1 | 3:1*1.5 4:4 3:1*1 | 3:2*3 | 3:2*3`, { bpm: 126, meter: 3, drums: 'valsa', tone: 'crunch' }),
  },
  {
    id: 'drunken-sailor', titulo: 'Drunken Sailor', artista: 'Canção de marinheiros', tipo: 'riff', nivel: 2, dominio: 'publico',
    sobre: 'Muita nota repetida: a mão esquerda descansa e a direita treina palhetada alternada.',
    chart: riff(`2:0*1 2:0 2:0 2:0*1 2:0 2:0 | 2:0*1 4:2*1 3:0*1 2:0*1 | 3:2*1 3:2 3:2 3:2*1 3:2 3:2 | 3:2*1 4:0*1 4:4*1 3:2*1
      | 2:0*1 2:0 2:0 2:0*1 2:0 2:0 | 2:0*1 2:2*1 2:3*1 1:0*1 | 2:3*1 2:0*1 3:2*1 4:4*1 | 4:2*2 4:2*2`, { bpm: 116, repeat: 3, drums: 'punk' }),
  },
  {
    id: 'korobeiniki', titulo: 'Korobeiniki', artista: 'Canção folclórica russa', tipo: 'riff', nivel: 3, dominio: 'publico',
    sobre: 'O tema do jogo de blocos. Três cordas e muita agilidade.',
    chart: riff('1:0*1 2:0 2:1 2:3*1 2:1 2:0 3:2*1 3:2 2:1 1:0*1 2:3 2:1 2:0*1.5 2:1 2:3*1 1:0*1 2:1*1 3:2*1 3:2*2 r 2:3*1 1:1 1:5:4*1 1:3 1:1 1:0*1.5 2:1 1:0*1 2:3 2:1 2:0*1 2:0 2:1 2:3*1 1:0*1 2:1*1 3:2*1 3:2*1 r*1', { bpm: 126, repeat: 2, drums: 'metal' }),
  },
  {
    id: 'sol-nascente', titulo: 'The House of the Rising Sun', artista: 'Canção tradicional', tipo: 'acordes', nivel: 2, dominio: 'publico',
    sobre: 'Conta até seis. O F7M entra no lugar da pestana.',
    chart: chordChart('Am | C | D | F7M | Am | C | E | E | Am | C | D | F7M | Am | E | Am | E', 'seis', { bpm: 168, repeat: 2, tone: 'limpo' }),
  },
  {
    id: 'amazing', titulo: 'Amazing Grace', artista: 'Hino tradicional', tipo: 'acordes', nivel: 1, dominio: 'publico',
    sobre: 'Três acordes, compasso de três, bem devagar.',
    chart: chordChart('G | G | C | G | G | G | D | D | G | G | C | G | G | D | G | G', 'valsa', { bpm: 84, repeat: 2, tone: 'limpo' }),
  },
  {
    id: 'saints', titulo: 'When the Saints Go Marching In', artista: 'Spiritual tradicional', tipo: 'acordes', nivel: 1, dominio: 'publico',
    sobre: 'Só G, C e D, e o G ocupa seis compassos seguidos. Dá para pensar na batida antes de pensar nas trocas.',
    chart: chordChart('G | G | G | G | G | G | D | D | G | G | C | C | G | D | G | G', 'classica', { bpm: 120, repeat: 2 }),
  },
  {
    id: 'in-the-pines', titulo: 'In the Pines', artista: 'Canção tradicional', tipo: 'acordes', nivel: 2, dominio: 'publico',
    sobre: 'Também conhecida como Where Did You Sleep Last Night, que o Nirvana tocou no acústico. Compasso de três, com A e G trocando rápido.',
    chart: chordChart('E | E | A | G | B7 | B7 | E | E', 'valsa', { bpm: 108, repeat: 5 }),
  },
]

import { chordChart, riff, type Chart } from '../music/chart'

export type Song = {
  id: string
  titulo: string
  artista: string
  tipo: 'riff' | 'acordes'
  nivel: 1 | 2 | 3
  sobre: string
  /** Só a sequência de acordes, simplificada. */
  loop?: boolean
  chart: Chart
}

export const SONGS: Song[] = [
  {
    id: 'ode', titulo: 'Ode à Alegria', artista: 'Beethoven', tipo: 'riff', nivel: 1,
    sobre: 'Só a 1ª, a 2ª e a 3ª corda, até a casa 3. Ótima primeira melodia.',
    chart: riff('1:0*1 1:0*1 1:1*1 1:3*1 1:3*1 1:1*1 1:0*1 2:3*1 2:1*1 2:1*1 2:3*1 1:0*1 1:0*1.5 2:3 2:3*2 1:0*1 1:0*1 1:1*1 1:3*1 1:3*1 1:1*1 1:0*1 2:3*1 2:1*1 2:1*1 2:3*1 1:0*1 2:3*1.5 2:1 2:1*2 2:3*1 2:3*1 1:0*1 2:1*1 2:3*1 1:0 1:1 1:0*1 2:1*1 2:3*1 1:0 1:1 1:0*1 2:3*1 2:1*1 2:3*1 3:0*2 1:0*1 1:0*1 1:1*1 1:3*1 1:3*1 1:1*1 1:0*1 2:3*1 2:1*1 2:1*1 2:3*1 1:0*1 2:3*1.5 2:1 2:1*2', { bpm: 104, tone: 'crunch' }),
  },
  {
    id: 'parabens', titulo: 'Parabéns pra Você', artista: 'Melodia tradicional', tipo: 'riff', nivel: 1,
    sobre: 'A mais pedida em qualquer festa. Compasso de três.',
    chart: riff('r*2 3:0*0.75 3:0*0.25 3:2*1 3:0*1 2:1*1 2:0*2 3:0*0.75 3:0*0.25 3:2*1 3:0*1 2:3*1 2:1*2 3:0*0.75 3:0*0.25 1:3*1 1:0*1 2:1*1 2:0*1 3:2*1 1:1*0.75 1:1*0.25 1:0*1 2:1*1 2:3*1 2:1*3', { bpm: 96, meter: 3, drums: 'valsa', tone: 'crunch' }),
  },
  {
    id: 'marcha', titulo: 'Marcha Fúnebre', artista: 'Chopin', tipo: 'riff', nivel: 1,
    sobre: 'Doom metal de 1839. Lenta, grave e com poucas notas.',
    chart: riff('5:0*1 5:0*0.75 5:0*0.25 5:0*1 5:3*0.75 5:2*0.25 5:2*0.75 5:0*0.25 5:0*0.75 6:4*0.25 5:0*2', { bpm: 58, repeat: 4, drums: 'lento' }),
  },
  {
    id: 'quinta', titulo: '5ª Sinfonia', artista: 'Beethoven', tipo: 'riff', nivel: 1,
    sobre: 'O riff mais famoso da história, em quatro notas.',
    chart: riff('r 4:5 4:5 4:5 5:6*2 r 4:3 4:3 4:3 5:5*2', { bpm: 108, repeat: 4, pos: 3, drums: 'metal' }),
  },
  {
    id: 'montanha', titulo: 'No Salão do Rei da Montanha', artista: 'Edvard Grieg', tipo: 'riff', nivel: 2,
    sobre: 'Quase toda nas cordas graves. Acelere a cada volta.',
    chart: riff('6:0. 6:2. 6:3. 5:0. 5:2. 6:3. 5:2*1 5:1. 6:2. 5:1*1 5:0. 6:1. 5:0*1 6:0. 6:2. 6:3. 5:0. 5:2. 6:3. 5:2. 4:2 4:0 5:2 6:3 5:2 4:0*2', { bpm: 104, repeat: 3, drums: 'metal' }),
  },
  {
    id: 'toccata', titulo: 'Toccata em Ré menor', artista: 'Bach', tipo: 'riff', nivel: 2,
    sobre: 'A abertura de órgão que todo filme de terror usa.',
    chart: riff('3:2*0.25 3:0*0.25 3:2v*3.5 3:0*0.25 4:3*0.25 4:2*0.25 4:0*0.25 5:4*1 4:0v*2', { bpm: 66, repeat: 2, drums: 'nenhuma' }),
  },
  {
    id: 'korobeiniki', titulo: 'Korobeiniki', artista: 'Canção folclórica russa', tipo: 'riff', nivel: 3,
    sobre: 'O tema do jogo de blocos. Três cordas e muita agilidade.',
    chart: riff('1:0*1 2:0 2:1 2:3*1 2:1 2:0 3:2*1 3:2 2:1 1:0*1 2:3 2:1 2:0*1.5 2:1 2:3*1 1:0*1 2:1*1 3:2*1 3:2*2 r 2:3*1 1:1 1:5:4*1 1:3 1:1 1:0*1.5 2:1 1:0*1 2:3 2:1 2:0*1 2:0 2:1 2:3*1 1:0*1 2:1*1 3:2*1 3:2*1 r*1', { bpm: 126, repeat: 2, drums: 'metal' }),
  },
  {
    id: 'sol-nascente', titulo: 'The House of the Rising Sun', artista: 'Canção tradicional', tipo: 'acordes', nivel: 2,
    sobre: 'Conta até seis. O F7M entra no lugar da pestana.',
    chart: chordChart('Am | C | D | F7M | Am | C | E | E | Am | C | D | F7M | Am | E | Am | E', 'seis', { bpm: 168, repeat: 2, tone: 'limpo' }),
  },
  {
    id: 'amazing', titulo: 'Amazing Grace', artista: 'Hino tradicional', tipo: 'acordes', nivel: 1,
    sobre: 'Três acordes, compasso de três, bem devagar.',
    chart: chordChart('G | G | C | G | G | G | D | D | G | G | C | G | G | D | G | G', 'valsa', { bpm: 84, repeat: 2, tone: 'limpo' }),
  },
  {
    id: 'que-pais', titulo: 'Que País É Este', artista: 'Legião Urbana', tipo: 'acordes', nivel: 1, loop: true,
    sobre: 'Os mesmos três acordes do começo ao fim. Só para baixo.',
    chart: chordChart('Em | Em | C | D', 'baixo8', { bpm: 132, repeat: 6, drums: 'punk' }),
  },
  {
    id: 'zombie', titulo: 'Zombie', artista: 'The Cranberries', tipo: 'acordes', nivel: 1, loop: true,
    sobre: 'Quatro acordes em volta. Suave no verso, distorção no refrão.',
    chart: chordChart('Em | C | G | D', 'baixo8', { bpm: 84, repeat: 6 }),
  },
  {
    id: 'heavens-door', titulo: "Knockin' on Heaven's Door", artista: 'Bob Dylan, Guns N’ Roses', tipo: 'acordes', nivel: 1, loop: true,
    sobre: 'Lenta e com trocas fáceis. Boa para treinar a batida clássica.',
    chart: chordChart('G D | Am | G D | C', 'classica', { bpm: 70, repeat: 6 }),
  },
  {
    id: 'self-esteem', titulo: 'Self Esteem', artista: 'The Offspring', tipo: 'acordes', nivel: 2, loop: true,
    sobre: 'Power chords pesados. A mesma forma andando pelo braço.',
    chart: chordChart('A5 | F5 | C5 | G5', 'baixo8', { bpm: 104, repeat: 6, tone: 'metal' }),
  },
]
export const songById = (id: string) => SONGS.find((s) => s.id === id)

import { riff } from '../../music/chart'
import type { Song } from './types'

/** Compositores mortos há mais de 70 anos: aqui a melodia pode entrar inteira. */
export const CLASSICS: Song[] = [
  {
    id: 'ode', title: 'Ode à Alegria', artist: 'Beethoven', type: 'riff', level: 1, rights: 'public',
    about: 'Só a 1ª, a 2ª e a 3ª corda, até a casa 3. Ótima primeira melodia.',
    chart: riff('1:0*1 1:0*1 1:1*1 1:3*1 1:3*1 1:1*1 1:0*1 2:3*1 2:1*1 2:1*1 2:3*1 1:0*1 1:0*1.5 2:3 2:3*2 1:0*1 1:0*1 1:1*1 1:3*1 1:3*1 1:1*1 1:0*1 2:3*1 2:1*1 2:1*1 2:3*1 1:0*1 2:3*1.5 2:1 2:1*2 2:3*1 2:3*1 1:0*1 2:1*1 2:3*1 1:0 1:1 1:0*1 2:1*1 2:3*1 1:0 1:1 1:0*1 2:3*1 2:1*1 2:3*1 3:0*2 1:0*1 1:0*1 1:1*1 1:3*1 1:3*1 1:1*1 1:0*1 2:3*1 2:1*1 2:1*1 2:3*1 1:0*1 2:3*1.5 2:1 2:1*2', { bpm: 104, tone: 'crunch' }),
  },
  {
    id: 'funeral-march', title: 'Marcha Fúnebre', artist: 'Chopin', type: 'riff', level: 1, rights: 'public',
    about: 'Doom metal de 1839. Lenta, grave e com poucas notas.',
    chart: riff('5:0*1 5:0*0.75 5:0*0.25 5:0*1 5:3*0.75 5:2*0.25 5:2*0.75 5:0*0.25 5:0*0.75 6:4*0.25 5:0*2', { bpm: 58, repeat: 4, drums: 'slow' }),
  },
  {
    id: 'fifth-symphony', title: '5ª Sinfonia', artist: 'Beethoven', type: 'riff', level: 1, rights: 'public',
    about: 'O riff mais famoso da história, em quatro notas.',
    chart: riff('r 4:5 4:5 4:5 5:6*2 r 4:3 4:3 4:3 5:5*2', { bpm: 108, repeat: 4, pos: 3, drums: 'metal' }),
  },
  {
    id: 'dies-irae', title: 'Dies Irae', artist: 'Canto gregoriano', type: 'riff', level: 1, rights: 'public',
    about: 'Canto medieval sobre o fim do mundo, que Berlioz citou na Sinfonia Fantástica. Grave, lento e quase sem saltos.',
    chart: riff('4:3*1 4:2*1 4:3*1 4:0*1 | 4:2*1 5:3*1 4:0*1 4:0*1 | 4:3*1 4:3*1 3:0*1 4:3*1 | 4:2*1 4:0*1 5:3*1 4:2*1 | 4:3*1 4:2*1 4:0*2 | 5:0*1 5:3*1 4:0*1 4:0*1 | 4:0*1 5:3*1 4:2*1 4:3*1 | 4:2*1 4:0*3', { bpm: 84, repeat: 2, drums: 'slow' }),
  },
  {
    id: 'new-world', title: 'Sinfonia do Novo Mundo', artist: 'Dvořák', type: 'riff', level: 1, rights: 'public',
    about: 'O tema do quarto movimento, uma oitava abaixo. Notas longas na 4ª corda, perfeitas para ouvir a distorção segurar.',
    chart: riff('4:2*2 4:4*1 3:0*1 | 4:4*1.5 4:2 4:2*2 | 4:2*2 4:0*1 5:2 4:0 | 4:2*3 4:2*1 | 4:2*2 4:4*1 3:0*1 | 4:4*1.5 4:2 4:2*2 | 4:2*1 3:0*0.333 4:2*0.334 3:0*0.333 2:0*1 5:2*1 | 4:2*4', { bpm: 132, repeat: 3, drums: 'metal' }),
  },
  {
    id: 'mountain-king', title: 'No Salão do Rei da Montanha', artist: 'Edvard Grieg', type: 'riff', level: 2, rights: 'public',
    about: 'Quase toda nas cordas graves. Acelere a cada volta.',
    chart: riff('6:0. 6:2. 6:3. 5:0. 5:2. 6:3. 5:2*1 5:1. 6:2. 5:1*1 5:0. 6:1. 5:0*1 6:0. 6:2. 6:3. 5:0. 5:2. 6:3. 5:2. 4:2 4:0 5:2 6:3 5:2 4:0*2', { bpm: 104, repeat: 3, drums: 'metal' }),
  },
  {
    id: 'toccata', title: 'Toccata em Ré menor', artist: 'Bach', type: 'riff', level: 2, rights: 'public',
    about: 'A abertura de órgão que todo filme de terror usa.',
    chart: riff('3:2*0.25 3:0*0.25 3:2v*3.5 3:0*0.25 4:3*0.25 4:2*0.25 4:0*0.25 5:4*1 4:0v*2', { bpm: 66, repeat: 2, drums: 'none' }),
  },
  {
    id: 'fur-elise', title: 'Für Elise', artist: 'Beethoven', type: 'riff', level: 2, rights: 'public',
    about: 'O vai e vem entre a casa 4 da 2ª corda e a 1ª solta é o treino. Deixe o mínimo sempre perto.',
    chart: riff(`r*2 1:0 2:4 | 1:0 2:4 1:0 2:0 2:3 2:1 | 3:2*1 r 5:3 4:2 3:2 | 2:0*1 r 4:2 3:1 2:0 | 2:1*1 r 4:2 1:0 2:4
      | 1:0 2:4 1:0 2:0 2:3 2:1 | 3:2*1 r 5:3 4:2 3:2 | 2:0*1 r 4:2 2:1 2:0 | 3:2*2 1:0 2:4
      | 1:0 2:4 1:0 2:0 2:3 2:1 | 3:2*1 r 5:3 4:2 3:2 | 2:0*1 r 4:2 3:1 2:0 | 2:1*1 r 4:2 1:0 2:4
      | 1:0 2:4 1:0 2:0 2:3 2:1 | 3:2*1 r 5:3 4:2 3:2 | 2:0*1 r 4:2 2:1 2:0 | 3:2*3`, { bpm: 112, meter: 3, drums: 'none', tone: 'crunch' }),
  },
  {
    id: 'swan-lake', title: 'O Lago dos Cisnes', artist: 'Tchaikovsky', type: 'riff', level: 2, rights: 'public',
    about: 'A cena do lago. A mão fica entre as casas 2 e 3, então sobra atenção para o ritmo pontuado.',
    chart: riff(`1:2*2 2:0 2:2 2:3 1:0 | 1:2*1.5 2:3 1:2*1.5 2:3 | 1:2*1.5 2:0 2:3 2:0 3:0 2:3 | 2:0*2.5 1:0 2:3 2:2
      | 1:2*2 2:0 2:2 2:3 1:0 | 1:2*1.5 2:3 1:2*1.5 2:3 | 1:2*1.5 2:0 2:3 2:0 3:0 2:3 | 2:0*4`, { bpm: 84, repeat: 2, pos: 2, drums: 'slow' }),
  },
  {
    id: 'carol-of-the-bells', title: 'Carol of the Bells', artist: 'Mykola Leontovych', type: 'riff', level: 2, rights: 'public',
    about: 'Quatro notas que se repetem quase até o fim, em compasso de três. Não deixe a repetição correr.',
    chart: riff(`4:3*1 4:2 4:3 4:0*1 | 4:3*1 4:2 4:3 4:0*1 | 4:3*1 4:2 4:3 4:0*1 | 4:3*1 4:2 4:3 4:0*1
      | 3:2*1 3:0 3:2 4:3*1 | 3:2*1 3:0 3:2 4:3*1 | 3:2*1 3:0 3:2 4:3*1 | 3:2*1 3:0 3:2 4:3*1
      | 2:3*1 2:3 2:3 2:1 3:3 | 3:2*1 3:2 3:2 3:0 4:3 | 3:0*1 3:0 3:0 3:2 3:0 | 4:3*1 4:2 4:3 4:0*1
      | 4:3*1 4:2 4:3 4:0*1 | 4:3*1 4:2 4:3 4:0*1 | 4:3*1 4:2 4:3 4:0*1 | 4:3*1 4:2 4:3 4:0*1`, { bpm: 132, meter: 3, repeat: 2, drums: 'waltz' }),
  },
  {
    id: 'bourree', title: 'Bourrée em Mi menor', artist: 'Bach', type: 'riff', level: 2, rights: 'public',
    about: 'Só a voz de cima da primeira parte. Quase tudo em pares de notas rápidas: alterne a palheta.',
    chart: riff(`r*3 1:0 1:2 | 1:3*1 1:2 1:0 2:4*1 1:0 1:2 | 2:0*1 2:2 2:4 1:0*1 2:3 2:1 | 2:0*1 3:2 3:0 4:4*1 3:0 3:2 | 2:0 3:2 3:0 4:4 4:2*1 1:0 1:2
      | 1:3*1 1:2 1:0 2:4*1 1:0 1:2 | 2:0*1 2:2 2:4 1:0*1 2:3 2:1 | 2:0*1 3:2 3:0 4:4*1.5 3:0 | 3:0*3 1:0 1:2
      | 1:3*1 1:2 1:0 2:4*1 1:0 1:2 | 2:0*1 2:2 2:4 1:0*1 2:3 2:1 | 2:0*1 3:2 3:0 4:4*1 3:0 3:2 | 2:0 3:2 3:0 4:4 4:2*1 1:0 1:2
      | 1:3*1 1:2 1:0 2:4*1 1:0 1:2 | 2:0*1 2:2 2:4 1:0*1 2:3 2:1 | 2:0*1 3:2 3:0 4:4*1.5 3:0 | 3:0*4`, { bpm: 100, tone: 'crunch' }),
  },
  {
    id: 'hungarian-dance', title: 'Dança Húngara nº 5', artist: 'Brahms', type: 'riff', level: 3, rights: 'public',
    about: 'Começa grave e pesada, repete uma oitava acima e termina numa corrida de notas. Estude a corrida separada.',
    chart: riff(`4:0*1.5 3:0 | 3:3*1.5 3:0 | 4:4*1.5 3:0*0.25 3:2*0.25 | 3:0*2 | 4:1*1.5 4:3*0.25 3:0*0.25 | 4:0*2 | 5:3*0.25 5:1*0.25 5:1*0.25 5:0*0.25 5:0*0.75 4:0*0.25 | 6:3*2
      | 4:0*1.5 3:0*0.25 3:3*0.25 | 2:3*1.5 3:3 | 3:2*1.5 3:3*0.25 2:1*0.25 | 3:3*2
      | 2:4*0.25 1:1*0.25 1:3*0.25 2:4*0.25 2:3*0.25 2:4*0.25 1:1*0.25 2:3*0.25 | 2:1*0.25 2:3*0.25 2:4*0.25 2:1*0.25 3:3*0.25 2:1*0.25 2:3*0.25 3:3*0.25
      | 2:1*0.25 3:3*0.25 3:3*0.25 3:2*0.25 3:2*0.75 2:3*0.25 | 3:0*2`, { bpm: 84, meter: 2, repeat: 2 }),
  },
  {
    id: 'turkish-march', title: 'Marcha Turca', artist: 'Mozart', type: 'riff', level: 3, rights: 'public',
    about: 'O começo do rondó, sem os enfeites. A mão sai da ponta do braço e sobe até a casa 8 na 1ª corda.',
    chart: riff(`r*1 2:0*0.25 3:2*0.25 3:1*0.25 3:2*0.25 | 2:1 r 2:3*0.25 2:1*0.25 2:0*0.25 2:1*0.25 | 1:0 r 1:1*0.25 1:0*0.25 2:4*0.25 1:0*0.25
      | 1:7:4*0.25 1:5:2*0.25 1:4:1*0.25 1:5:2*0.25 1:7:4*0.25 1:5:2*0.25 1:4:1*0.25 1:5:2*0.25 | 1:8:4*1 1:5:1 1:8:4
      | 1:7:4 1:5:2 1:3:1 1:5:2 | 1:7:4 1:5:2 1:3:1 1:5:2 | 1:7:4 1:5:4 1:3:2 1:2:1 | 1:0*1 2:0*0.25 3:2*0.25 3:1*0.25 3:2*0.25
      | 2:1 r 2:3*0.25 2:1*0.25 2:0*0.25 2:1*0.25 | 1:0 r 1:1*0.25 1:0*0.25 2:4*0.25 1:0*0.25
      | 1:7:4*0.25 1:5:2*0.25 1:4:1*0.25 1:5:2*0.25 1:7:4*0.25 1:5:2*0.25 1:4:1*0.25 1:5:2*0.25 | 1:8:4*1 1:5:1 1:8:4
      | 1:7:4 1:5:2 1:3:1 1:5:2 | 1:7:4 1:5:2 1:3:1 1:5:2 | 1:7:4 1:5:4 1:3:2 1:2:1 | 1:0*2`, { bpm: 80, meter: 2 }),
  },
]

import { riff } from '../../music/chart'
import type { Song } from './tipos'

/** Compositores mortos há mais de 70 anos: aqui a melodia pode entrar inteira. */
export const CLASSICOS: Song[] = [
  {
    id: 'ode', titulo: 'Ode à Alegria', artista: 'Beethoven', tipo: 'riff', nivel: 1, dominio: 'publico',
    sobre: 'Só a 1ª, a 2ª e a 3ª corda, até a casa 3. Ótima primeira melodia.',
    chart: riff('1:0*1 1:0*1 1:1*1 1:3*1 1:3*1 1:1*1 1:0*1 2:3*1 2:1*1 2:1*1 2:3*1 1:0*1 1:0*1.5 2:3 2:3*2 1:0*1 1:0*1 1:1*1 1:3*1 1:3*1 1:1*1 1:0*1 2:3*1 2:1*1 2:1*1 2:3*1 1:0*1 2:3*1.5 2:1 2:1*2 2:3*1 2:3*1 1:0*1 2:1*1 2:3*1 1:0 1:1 1:0*1 2:1*1 2:3*1 1:0 1:1 1:0*1 2:3*1 2:1*1 2:3*1 3:0*2 1:0*1 1:0*1 1:1*1 1:3*1 1:3*1 1:1*1 1:0*1 2:3*1 2:1*1 2:1*1 2:3*1 1:0*1 2:3*1.5 2:1 2:1*2', { bpm: 104, tone: 'crunch' }),
  },
  {
    id: 'marcha', titulo: 'Marcha Fúnebre', artista: 'Chopin', tipo: 'riff', nivel: 1, dominio: 'publico',
    sobre: 'Doom metal de 1839. Lenta, grave e com poucas notas.',
    chart: riff('5:0*1 5:0*0.75 5:0*0.25 5:0*1 5:3*0.75 5:2*0.25 5:2*0.75 5:0*0.25 5:0*0.75 6:4*0.25 5:0*2', { bpm: 58, repeat: 4, drums: 'lento' }),
  },
  {
    id: 'quinta', titulo: '5ª Sinfonia', artista: 'Beethoven', tipo: 'riff', nivel: 1, dominio: 'publico',
    sobre: 'O riff mais famoso da história, em quatro notas.',
    chart: riff('r 4:5 4:5 4:5 5:6*2 r 4:3 4:3 4:3 5:5*2', { bpm: 108, repeat: 4, pos: 3, drums: 'metal' }),
  },
  {
    id: 'dies-irae', titulo: 'Dies Irae', artista: 'Canto gregoriano', tipo: 'riff', nivel: 1, dominio: 'publico',
    sobre: 'Canto medieval sobre o fim do mundo, que Berlioz citou na Sinfonia Fantástica. Grave, lento e quase sem saltos.',
    chart: riff('4:3*1 4:2*1 4:3*1 4:0*1 | 4:2*1 5:3*1 4:0*1 4:0*1 | 4:3*1 4:3*1 3:0*1 4:3*1 | 4:2*1 4:0*1 5:3*1 4:2*1 | 4:3*1 4:2*1 4:0*2 | 5:0*1 5:3*1 4:0*1 4:0*1 | 4:0*1 5:3*1 4:2*1 4:3*1 | 4:2*1 4:0*3', { bpm: 84, repeat: 2, drums: 'lento' }),
  },
  {
    id: 'novo-mundo', titulo: 'Sinfonia do Novo Mundo', artista: 'Dvořák', tipo: 'riff', nivel: 1, dominio: 'publico',
    sobre: 'O tema do quarto movimento, uma oitava abaixo. Notas longas na 4ª corda, perfeitas para ouvir a distorção segurar.',
    chart: riff('4:2*2 4:4*1 3:0*1 | 4:4*1.5 4:2 4:2*2 | 4:2*2 4:0*1 5:2 4:0 | 4:2*3 4:2*1 | 4:2*2 4:4*1 3:0*1 | 4:4*1.5 4:2 4:2*2 | 4:2*1 3:0*0.333 4:2*0.334 3:0*0.333 2:0*1 5:2*1 | 4:2*4', { bpm: 132, repeat: 3, drums: 'metal' }),
  },
  {
    id: 'montanha', titulo: 'No Salão do Rei da Montanha', artista: 'Edvard Grieg', tipo: 'riff', nivel: 2, dominio: 'publico',
    sobre: 'Quase toda nas cordas graves. Acelere a cada volta.',
    chart: riff('6:0. 6:2. 6:3. 5:0. 5:2. 6:3. 5:2*1 5:1. 6:2. 5:1*1 5:0. 6:1. 5:0*1 6:0. 6:2. 6:3. 5:0. 5:2. 6:3. 5:2. 4:2 4:0 5:2 6:3 5:2 4:0*2', { bpm: 104, repeat: 3, drums: 'metal' }),
  },
  {
    id: 'toccata', titulo: 'Toccata em Ré menor', artista: 'Bach', tipo: 'riff', nivel: 2, dominio: 'publico',
    sobre: 'A abertura de órgão que todo filme de terror usa.',
    chart: riff('3:2*0.25 3:0*0.25 3:2v*3.5 3:0*0.25 4:3*0.25 4:2*0.25 4:0*0.25 5:4*1 4:0v*2', { bpm: 66, repeat: 2, drums: 'nenhuma' }),
  },
  {
    id: 'fur-elise', titulo: 'Für Elise', artista: 'Beethoven', tipo: 'riff', nivel: 2, dominio: 'publico',
    sobre: 'O vai e vem entre a casa 4 da 2ª corda e a 1ª solta é o treino. Deixe o mínimo sempre perto.',
    chart: riff(`r*2 1:0 2:4 | 1:0 2:4 1:0 2:0 2:3 2:1 | 3:2*1 r 5:3 4:2 3:2 | 2:0*1 r 4:2 3:1 2:0 | 2:1*1 r 4:2 1:0 2:4
      | 1:0 2:4 1:0 2:0 2:3 2:1 | 3:2*1 r 5:3 4:2 3:2 | 2:0*1 r 4:2 2:1 2:0 | 3:2*2 1:0 2:4
      | 1:0 2:4 1:0 2:0 2:3 2:1 | 3:2*1 r 5:3 4:2 3:2 | 2:0*1 r 4:2 3:1 2:0 | 2:1*1 r 4:2 1:0 2:4
      | 1:0 2:4 1:0 2:0 2:3 2:1 | 3:2*1 r 5:3 4:2 3:2 | 2:0*1 r 4:2 2:1 2:0 | 3:2*3`, { bpm: 112, meter: 3, drums: 'nenhuma', tone: 'crunch' }),
  },
  {
    id: 'lago-dos-cisnes', titulo: 'O Lago dos Cisnes', artista: 'Tchaikovsky', tipo: 'riff', nivel: 2, dominio: 'publico',
    sobre: 'A cena do lago. A mão fica entre as casas 2 e 3, então sobra atenção para o ritmo pontuado.',
    chart: riff(`1:2*2 2:0 2:2 2:3 1:0 | 1:2*1.5 2:3 1:2*1.5 2:3 | 1:2*1.5 2:0 2:3 2:0 3:0 2:3 | 2:0*2.5 1:0 2:3 2:2
      | 1:2*2 2:0 2:2 2:3 1:0 | 1:2*1.5 2:3 1:2*1.5 2:3 | 1:2*1.5 2:0 2:3 2:0 3:0 2:3 | 2:0*4`, { bpm: 84, repeat: 2, pos: 2, drums: 'lento' }),
  },
  {
    id: 'carol-of-the-bells', titulo: 'Carol of the Bells', artista: 'Mykola Leontovych', tipo: 'riff', nivel: 2, dominio: 'publico',
    sobre: 'Quatro notas que se repetem quase até o fim, em compasso de três. Não deixe a repetição correr.',
    chart: riff(`4:3*1 4:2 4:3 4:0*1 | 4:3*1 4:2 4:3 4:0*1 | 4:3*1 4:2 4:3 4:0*1 | 4:3*1 4:2 4:3 4:0*1
      | 3:2*1 3:0 3:2 4:3*1 | 3:2*1 3:0 3:2 4:3*1 | 3:2*1 3:0 3:2 4:3*1 | 3:2*1 3:0 3:2 4:3*1
      | 2:3*1 2:3 2:3 2:1 3:3 | 3:2*1 3:2 3:2 3:0 4:3 | 3:0*1 3:0 3:0 3:2 3:0 | 4:3*1 4:2 4:3 4:0*1
      | 4:3*1 4:2 4:3 4:0*1 | 4:3*1 4:2 4:3 4:0*1 | 4:3*1 4:2 4:3 4:0*1 | 4:3*1 4:2 4:3 4:0*1`, { bpm: 132, meter: 3, repeat: 2, drums: 'valsa' }),
  },
  {
    id: 'bourree', titulo: 'Bourrée em Mi menor', artista: 'Bach', tipo: 'riff', nivel: 2, dominio: 'publico',
    sobre: 'Só a voz de cima da primeira parte. Quase tudo em pares de notas rápidas: alterne a palheta.',
    chart: riff(`r*3 1:0 1:2 | 1:3*1 1:2 1:0 2:4*1 1:0 1:2 | 2:0*1 2:2 2:4 1:0*1 2:3 2:1 | 2:0*1 3:2 3:0 4:4*1 3:0 3:2 | 2:0 3:2 3:0 4:4 4:2*1 1:0 1:2
      | 1:3*1 1:2 1:0 2:4*1 1:0 1:2 | 2:0*1 2:2 2:4 1:0*1 2:3 2:1 | 2:0*1 3:2 3:0 4:4*1.5 3:0 | 3:0*3 1:0 1:2
      | 1:3*1 1:2 1:0 2:4*1 1:0 1:2 | 2:0*1 2:2 2:4 1:0*1 2:3 2:1 | 2:0*1 3:2 3:0 4:4*1 3:0 3:2 | 2:0 3:2 3:0 4:4 4:2*1 1:0 1:2
      | 1:3*1 1:2 1:0 2:4*1 1:0 1:2 | 2:0*1 2:2 2:4 1:0*1 2:3 2:1 | 2:0*1 3:2 3:0 4:4*1.5 3:0 | 3:0*4`, { bpm: 100, tone: 'crunch' }),
  },
  {
    id: 'danca-hungara', titulo: 'Dança Húngara nº 5', artista: 'Brahms', tipo: 'riff', nivel: 3, dominio: 'publico',
    sobre: 'Começa grave e pesada, repete uma oitava acima e termina numa corrida de notas. Estude a corrida separada.',
    chart: riff(`4:0*1.5 3:0 | 3:3*1.5 3:0 | 4:4*1.5 3:0*0.25 3:2*0.25 | 3:0*2 | 4:1*1.5 4:3*0.25 3:0*0.25 | 4:0*2 | 5:3*0.25 5:1*0.25 5:1*0.25 5:0*0.25 5:0*0.75 4:0*0.25 | 6:3*2
      | 4:0*1.5 3:0*0.25 3:3*0.25 | 2:3*1.5 3:3 | 3:2*1.5 3:3*0.25 2:1*0.25 | 3:3*2
      | 2:4*0.25 1:1*0.25 1:3*0.25 2:4*0.25 2:3*0.25 2:4*0.25 1:1*0.25 2:3*0.25 | 2:1*0.25 2:3*0.25 2:4*0.25 2:1*0.25 3:3*0.25 2:1*0.25 2:3*0.25 3:3*0.25
      | 2:1*0.25 3:3*0.25 3:3*0.25 3:2*0.25 3:2*0.75 2:3*0.25 | 3:0*2`, { bpm: 84, meter: 2, repeat: 2 }),
  },
  {
    id: 'marcha-turca', titulo: 'Marcha Turca', artista: 'Mozart', tipo: 'riff', nivel: 3, dominio: 'publico',
    sobre: 'O começo do rondó, sem os enfeites. A mão sai da ponta do braço e sobe até a casa 8 na 1ª corda.',
    chart: riff(`r*1 2:0*0.25 3:2*0.25 3:1*0.25 3:2*0.25 | 2:1 r 2:3*0.25 2:1*0.25 2:0*0.25 2:1*0.25 | 1:0 r 1:1*0.25 1:0*0.25 2:4*0.25 1:0*0.25
      | 1:7:4*0.25 1:5:2*0.25 1:4:1*0.25 1:5:2*0.25 1:7:4*0.25 1:5:2*0.25 1:4:1*0.25 1:5:2*0.25 | 1:8:4*1 1:5:1 1:8:4
      | 1:7:4 1:5:2 1:3:1 1:5:2 | 1:7:4 1:5:2 1:3:1 1:5:2 | 1:7:4 1:5:4 1:3:2 1:2:1 | 1:0*1 2:0*0.25 3:2*0.25 3:1*0.25 3:2*0.25
      | 2:1 r 2:3*0.25 2:1*0.25 2:0*0.25 2:1*0.25 | 1:0 r 1:1*0.25 1:0*0.25 2:4*0.25 1:0*0.25
      | 1:7:4*0.25 1:5:2*0.25 1:4:1*0.25 1:5:2*0.25 1:7:4*0.25 1:5:2*0.25 1:4:1*0.25 1:5:2*0.25 | 1:8:4*1 1:5:1 1:8:4
      | 1:7:4 1:5:2 1:3:1 1:5:2 | 1:7:4 1:5:2 1:3:1 1:5:2 | 1:7:4 1:5:4 1:3:2 1:2:1 | 1:0*2`, { bpm: 80, meter: 2 }),
  },
]

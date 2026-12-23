import { chordChart } from '../../music/chart'
import type { Song } from './tipos'

/** Só sequências de acordes simplificadas. Nada de letra, riff ou solo. */
export const INTERNACIONAIS: Song[] = [
  {
    id: 'zombie', titulo: 'Zombie', artista: 'The Cranberries', tipo: 'acordes', nivel: 1, dominio: 'comercial', loop: true,
    sobre: 'Quatro acordes em volta. Suave no verso, distorção no refrão.',
    chart: chordChart('Em | C | G | D', 'baixo8', { bpm: 84, repeat: 6 }),
  },
  {
    id: 'heavens-door', titulo: "Knockin' on Heaven's Door", artista: 'Bob Dylan, Guns N’ Roses', tipo: 'acordes', nivel: 1, dominio: 'comercial', loop: true,
    sobre: 'Lenta e com trocas fáceis. Boa para treinar a batida clássica.',
    chart: chordChart('G D | Am | G D | C', 'classica', { bpm: 70, repeat: 6 }),
  },
  {
    id: 'self-esteem', titulo: 'Self Esteem', artista: 'The Offspring', tipo: 'acordes', nivel: 2, dominio: 'comercial', loop: true,
    sobre: 'Power chords pesados. A mesma forma andando pelo braço.',
    chart: chordChart('A5 | F5 | C5 | G5', 'baixo8', { bpm: 104, repeat: 6, tone: 'metal' }),
  },
  {
    id: 'about-a-girl', titulo: 'About a Girl', artista: 'Nirvana', tipo: 'acordes', nivel: 1, dominio: 'comercial', loop: true,
    sobre: 'O verso inteiro vai e volta entre dois acordes, dois tempos para cada um.',
    chart: chordChart('Em G', 'baixo4', { bpm: 132, repeat: 16 }),
  },
  {
    id: 'when-i-come-around', titulo: 'When I Come Around', artista: 'Green Day', tipo: 'acordes', nivel: 1, dominio: 'comercial', loop: true,
    sobre: 'Quatro acordes abertos, dois por compasso. A gravação soa meio tom abaixo.',
    chart: chordChart('G D | Em C', 'baixo8', { bpm: 98, repeat: 8 }),
  },
  {
    id: 'sweet-child', titulo: "Sweet Child O' Mine", artista: 'Guns N’ Roses', tipo: 'acordes', nivel: 1, dominio: 'comercial', loop: true,
    sobre: 'Os acordes do verso, dois compassos em cada um. A gravação soa meio tom abaixo.',
    chart: chordChart('D | D | C | C | G | G | D | D', 'classica', { bpm: 125, repeat: 3 }),
  },
  {
    id: 'seen-the-rain', titulo: 'Have You Ever Seen the Rain', artista: 'Creedence Clearwater Revival', tipo: 'acordes', nivel: 1, dominio: 'comercial', loop: true,
    sobre: 'Verso quase parado no C, refrão com uma troca por compasso. O F7M entra no lugar do F com pestana.',
    chart: chordChart('C | C | C | C | G | G | C | C | F7M | G | C | Am | F7M | G | C | Am | F7M | G | C | C', 'classica', { bpm: 116, repeat: 2 }),
  },
  {
    id: 'simple-man', titulo: 'Simple Man', artista: 'Lynyrd Skynyrd', tipo: 'acordes', nivel: 1, dominio: 'comercial', loop: true,
    sobre: 'C, G e Am em volta, com um compasso a mais no Am para respirar. A gravação soa meio tom abaixo.',
    chart: chordChart('C | G | Am | Am', 'classica', { bpm: 119, repeat: 6 }),
  },
  {
    id: 'fade-to-black', titulo: 'Fade to Black', artista: 'Metallica', tipo: 'acordes', nivel: 1, dominio: 'comercial', loop: true,
    sobre: 'A sequência do verso, com som limpo. Quatro acordes abertos, um por compasso.',
    chart: chordChart('Am | C | G | Em', 'classica', { bpm: 113, repeat: 6, tone: 'limpo' }),
  },
  {
    id: 'wild-thing', titulo: 'Wild Thing', artista: 'The Troggs', tipo: 'acordes', nivel: 1, dominio: 'comercial', loop: true,
    sobre: 'A, D e E, dois tempos em cada um. Rock de garagem para trocar de acorde sem parar a mão direita.',
    chart: chordChart('A D | E D', 'baixo4', { bpm: 102, repeat: 8 }),
  },
  {
    id: 'boulevard', titulo: 'Boulevard of Broken Dreams', artista: 'Green Day', tipo: 'acordes', nivel: 2, dominio: 'comercial', loop: true,
    sobre: 'Verso e refrão, sempre dois acordes por compasso. Para tocar junto com a gravação, capotraste na casa 1.',
    chart: chordChart('Em G | D A | Em G | D A | C G | D Em | C G | D Em', 'baixo8', { bpm: 84, repeat: 3 }),
  },
  {
    id: 'you-shook-me', titulo: 'You Shook Me All Night Long', artista: 'AC/DC', tipo: 'acordes', nivel: 2, dominio: 'comercial', loop: true,
    sobre: 'O refrão com três acordes. O desafio é o C, que dura só meio compasso. O G entra no lugar do G/B.',
    chart: chordChart('G | C G | D | C G', 'baixo8', { bpm: 127, repeat: 6 }),
  },
  {
    id: 'nothing-else-matters', titulo: 'Nothing Else Matters', artista: 'Metallica', tipo: 'acordes', nivel: 2, dominio: 'comercial', loop: true,
    sobre: 'Os acordes do verso, contando até seis. D e C dividem o mesmo compasso.',
    chart: chordChart('Em | D C | Em | D C | Em | D C | G B7 | Em', 'seis', { bpm: 142, repeat: 4, tone: 'limpo' }),
  },
  {
    id: 'paranoid', titulo: 'Paranoid', artista: 'Black Sabbath', tipo: 'acordes', nivel: 2, dominio: 'comercial', loop: true,
    sobre: 'A base do verso em power chords, com quatro batidas por compasso. É rápida: comece devagar e mantenha o pulso solto.',
    chart: chordChart('E5 | E5 | D5 | G5 D5', 'baixo4', { bpm: 163, repeat: 8, drums: 'metal', tone: 'metal' }),
  },
  {
    id: 'teen-spirit', titulo: 'Smells Like Teen Spirit', artista: 'Nirvana', tipo: 'acordes', nivel: 2, dominio: 'comercial', loop: true,
    sobre: 'Quatro power chords entre as casas 1 e 4. A forma é sempre a mesma, só muda de corda e de casa.',
    chart: chordChart('F5 Bb5 | Ab5 Db5', 'baixo8', { bpm: 117, repeat: 8, tone: 'metal' }),
  },
  {
    id: 'fear-of-the-dark', titulo: 'Fear of the Dark', artista: 'Iron Maiden', tipo: 'acordes', nivel: 2, dominio: 'comercial', loop: true,
    sobre: 'A base do verso em power chords. Treine a saída do D5 aberto para o Bb5 na casa 1.',
    chart: chordChart('D5 | Bb5 | C5 | C5', 'baixo4', { bpm: 150, repeat: 6, drums: 'metal', tone: 'metal' }),
  },
  {
    id: 'creep', titulo: 'Creep', artista: 'Radiohead', tipo: 'acordes', nivel: 2, dominio: 'comercial', loop: true,
    sobre: 'Dois compassos por acorde, tempo de sobra para montar as pestanas do B e do Cm.',
    chart: chordChart('G | G | B | B | C | C | Cm | Cm', 'classica', { bpm: 92, repeat: 3, tone: 'limpo' }),
  },
  {
    id: 'blitzkrieg-bop', titulo: 'Blitzkrieg Bop', artista: 'Ramones', tipo: 'acordes', nivel: 2, dominio: 'comercial', loop: true,
    sobre: 'Três power chords, os do verso. Aqui são quatro batidas por compasso. Quando ficar fácil, dobre para oito.',
    chart: chordChart('A5 | D5 E5 | A5 | D5 E5 | A5 | D5 E5 | A5 | D5 A5', 'baixo4', { bpm: 177, repeat: 4, drums: 'punk', tone: 'metal' }),
  },
  {
    id: 'basket-case', titulo: 'Basket Case', artista: 'Green Day', tipo: 'acordes', nivel: 3, dominio: 'comercial', loop: true,
    sobre: 'Um power chord por compasso, bem rápido e sem corda solta para descansar. Comece pela metade da velocidade.',
    chart: chordChart('Eb5 | Bb5 | C5 | G5 | Ab5 | Eb5 | Bb5 | Bb5', 'baixo8', { bpm: 170, repeat: 3, drums: 'punk', tone: 'metal' }),
  },
]

import { chordChart } from '../../music/chart'
import type { Song } from './types'

/** Só sequências de acordes simplificadas. Nada de letra, riff ou solo. */
export const INTERNATIONAL: Song[] = [
  {
    id: 'zombie', title: 'Zombie', artist: 'The Cranberries', type: 'chords', level: 1, rights: 'commercial', loop: true,
    about: 'Quatro acordes em volta. Suave no verso, distorção no refrão.',
    chart: chordChart('Em | C | G | D', 'down8', { bpm: 84, repeat: 6 }),
  },
  {
    id: 'heavens-door', title: "Knockin' on Heaven's Door", artist: 'Bob Dylan, Guns N’ Roses', type: 'chords', level: 1, rights: 'commercial', loop: true,
    about: 'Lenta e com trocas fáceis. Boa para treinar a batida clássica.',
    chart: chordChart('G D | Am | G D | C', 'classic', { bpm: 70, repeat: 6 }),
  },
  {
    id: 'self-esteem', title: 'Self Esteem', artist: 'The Offspring', type: 'chords', level: 2, rights: 'commercial', loop: true,
    about: 'Power chords pesados. A mesma forma andando pelo braço.',
    chart: chordChart('A5 F5 | C5 G5', 'down8', { bpm: 104, repeat: 12, tone: 'metal' }),
  },
  {
    id: 'about-a-girl', title: 'About a Girl', artist: 'Nirvana', type: 'chords', level: 1, rights: 'commercial', loop: true,
    about: 'O verso inteiro vai e volta entre dois acordes, dois tempos para cada um.',
    chart: chordChart('Em G', 'down4', { bpm: 132, repeat: 16 }),
  },
  {
    id: 'when-i-come-around', title: 'When I Come Around', artist: 'Green Day', type: 'chords', level: 1, rights: 'commercial', loop: true,
    about: 'Quatro acordes abertos, dois por compasso. A gravação soa meio tom abaixo.',
    chart: chordChart('G D | Em C', 'down8', { bpm: 98, repeat: 8 }),
  },
  {
    id: 'sweet-child', title: "Sweet Child O' Mine", artist: 'Guns N’ Roses', type: 'chords', level: 1, rights: 'commercial', loop: true,
    about: 'Os acordes do verso, dois compassos em cada um. A gravação soa meio tom abaixo.',
    chart: chordChart('D | D | C | C | G | G | D | D', 'classic', { bpm: 125, repeat: 3 }),
  },
  {
    id: 'seen-the-rain', title: 'Have You Ever Seen the Rain', artist: 'Creedence Clearwater Revival', type: 'chords', level: 1, rights: 'commercial', loop: true,
    about: 'Verso quase parado no C, refrão com uma troca por compasso. O Fmaj7 entra no lugar do F com pestana.',
    chart: chordChart('C | C | C | C | G | G | C | C | Fmaj7 | G | C | Am | Fmaj7 | G | C | Am | Fmaj7 | G | C | C', 'classic', { bpm: 116, repeat: 2 }),
  },
  {
    id: 'simple-man', title: 'Simple Man', artist: 'Lynyrd Skynyrd', type: 'chords', level: 1, rights: 'commercial', loop: true,
    about: 'C, G e Am em volta, com um compasso a mais no Am para respirar. A gravação soa meio tom abaixo.',
    chart: chordChart('C | G | Am | Am', 'classic', { bpm: 119, repeat: 6 }),
  },
  {
    id: 'fade-to-black', title: 'Fade to Black', artist: 'Metallica', type: 'chords', level: 1, rights: 'commercial', loop: true,
    about: 'A sequência do verso, com som limpo. Quatro acordes abertos, um por compasso.',
    chart: chordChart('Am | C | G | Em', 'classic', { bpm: 113, repeat: 6, tone: 'clean' }),
  },
  {
    id: 'wild-thing', title: 'Wild Thing', artist: 'The Troggs', type: 'chords', level: 1, rights: 'commercial', loop: true,
    about: 'A, D e E, dois tempos em cada um. Rock de garagem para trocar de acorde sem parar a mão direita.',
    chart: chordChart('A D | E D', 'down4', { bpm: 102, repeat: 8 }),
  },
  {
    id: 'boulevard', title: 'Boulevard of Broken Dreams', artist: 'Green Day', type: 'chords', level: 2, rights: 'commercial', loop: true,
    about: 'Verso e refrão, sempre dois acordes por compasso. Para tocar junto com a gravação, capotraste na casa 1.',
    chart: chordChart('Em G | D A | Em G | D A | C G | D Em | C G | D Em', 'down8', { bpm: 84, repeat: 3 }),
  },
  {
    id: 'you-shook-me', title: 'You Shook Me All Night Long', artist: 'AC/DC', type: 'chords', level: 2, rights: 'commercial', loop: true,
    about: 'O refrão com três acordes. O desafio é o C, que dura só meio compasso. O G entra no lugar do G/B.',
    chart: chordChart('G | C G | D | C G', 'down8', { bpm: 127, repeat: 6 }),
  },
  {
    id: 'nothing-else-matters', title: 'Nothing Else Matters', artist: 'Metallica', type: 'chords', level: 2, rights: 'commercial', loop: true,
    about: 'Os acordes do verso, contando até seis. D e C dividem o mesmo compasso.',
    chart: chordChart('Em | D C | Em | D C | Em | D C | G B7 | Em', 'six', { bpm: 142, repeat: 4, tone: 'clean' }),
  },
  {
    id: 'paranoid', title: 'Paranoid', artist: 'Black Sabbath', type: 'chords', level: 2, rights: 'commercial', loop: true,
    about: 'A base do verso em power chords, com quatro batidas por compasso. É rápida: comece devagar e mantenha o pulso solto.',
    chart: chordChart('E5 | E5 | D5 | G5 D5', 'down4', { bpm: 163, repeat: 8, drums: 'metal', tone: 'metal' }),
  },
  {
    id: 'teen-spirit', title: 'Smells Like Teen Spirit', artist: 'Nirvana', type: 'chords', level: 2, rights: 'commercial', loop: true,
    about: 'Quatro power chords entre as casas 1 e 4. A forma é sempre a mesma, só muda de corda e de casa.',
    chart: chordChart('F5 Bb5 | Ab5 Db5', 'down8', { bpm: 117, repeat: 8, tone: 'metal' }),
  },
  {
    id: 'fear-of-the-dark', title: 'Fear of the Dark', artist: 'Iron Maiden', type: 'chords', level: 2, rights: 'commercial', loop: true,
    about: 'A base do verso em power chords. Treine a saída do D5 aberto para o Bb5 na casa 1.',
    chart: chordChart('D5 | Bb5 | C5 | C5', 'down4', { bpm: 150, repeat: 6, drums: 'metal', tone: 'metal' }),
  },
  {
    id: 'creep', title: 'Creep', artist: 'Radiohead', type: 'chords', level: 2, rights: 'commercial', loop: true,
    about: 'Dois compassos por acorde, tempo de sobra para montar as pestanas do B e do Cm.',
    chart: chordChart('G | G | B | B | C | C | Cm | Cm', 'classic', { bpm: 92, repeat: 3, tone: 'clean' }),
  },
  {
    id: 'blitzkrieg-bop', title: 'Blitzkrieg Bop', artist: 'Ramones', type: 'chords', level: 2, rights: 'commercial', loop: true,
    about: 'Três power chords, os do verso. Aqui são quatro batidas por compasso. Quando ficar fácil, dobre para oito.',
    chart: chordChart('A5 | D5 E5 | A5 | D5 E5 | A5 | D5 E5 | A5 | D5 A5', 'down4', { bpm: 177, repeat: 4, drums: 'punk', tone: 'metal' }),
  },
  {
    id: 'basket-case', title: 'Basket Case', artist: 'Green Day', type: 'chords', level: 3, rights: 'commercial', loop: true,
    about: 'Um power chord por compasso, bem rápido e sem corda solta para descansar. Comece pela metade da velocidade.',
    chart: chordChart('Eb5 | Bb5 | C5 | G5 | Ab5 | Eb5 | Bb5 | Bb5', 'down8', { bpm: 170, repeat: 3, drums: 'punk', tone: 'metal' }),
  },
]

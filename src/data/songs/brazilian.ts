import { chordChart } from '../../music/chart'
import type { Song } from './types'

/** Only simplified chord progressions. No lyrics, riffs or solos. */
export const BRAZILIAN: Song[] = [
  {
    id: 'que-pais', title: 'Que País É Este', artist: 'Legião Urbana', type: 'chords', level: 1, rights: 'commercial', loop: true,
    chart: chordChart('Em | Em | C | D', 'down8', { bpm: 145, repeat: 6, drums: 'punk' }),
  },
  {
    id: 'pais-e-filhos', title: 'Pais e Filhos', artist: 'Legião Urbana', type: 'chords', level: 1, rights: 'commercial', loop: true,
    chart: chordChart('C D | G', 'classic', { bpm: 89, repeat: 10, tone: 'clean' }),
  },
  {
    id: 'sera', title: 'Será', artist: 'Legião Urbana', type: 'chords', level: 1, rights: 'commercial', loop: true,
    chart: chordChart('C G | Am Fmaj7', 'down8', { bpm: 97, repeat: 8 }),
  },
  {
    id: 'metamorfose', title: 'Metamorfose Ambulante', artist: 'Raul Seixas', type: 'chords', level: 1, rights: 'commercial', loop: true,
    chart: chordChart('A | A | G | D', 'classic', { bpm: 138, repeat: 6 }),
  },
  {
    id: 'natasha', title: 'Natasha', artist: 'Capital Inicial', type: 'chords', level: 1, rights: 'commercial', loop: true,
    chart: chordChart('D | G | Em | A', 'down4', { bpm: 145, repeat: 6 }),
  },
  {
    id: 'loucos-sabem', title: 'Só os Loucos Sabem', artist: 'Charlie Brown Jr.', type: 'chords', level: 1, rights: 'commercial', loop: true,
    chart: chordChart('Em C | G | Em G | D | Em C | G | Am | C', 'classic', { bpm: 96, repeat: 3, tone: 'clean' }),
  },
  {
    id: 'envelheco-na-cidade', title: 'Envelheço na Cidade', artist: 'Ira!', type: 'chords', level: 2, rights: 'commercial', loop: true,
    chart: chordChart('G Em | G A | G Em | G A | C A | C A | C A | C A', 'down8', { bpm: 118, repeat: 3 }),
  },
  {
    id: 'tempo-perdido', title: 'Tempo Perdido', artist: 'Legião Urbana', type: 'chords', level: 2, rights: 'commercial', loop: true,
    chart: chordChart('C | Am7 | Bm | Em', 'classic', { bpm: 93, repeat: 6, tone: 'clean' }),
  },
  {
    id: 'maluco-beleza', title: 'Maluco Beleza', artist: 'Raul Seixas', type: 'chords', level: 2, rights: 'commercial', loop: true,
    chart: chordChart('C G/B | Am F | G | C | C G/B | Am F | G | C | C | E7 | F | G | C | E7 | F | G', 'classic', { bpm: 92, repeat: 2, tone: 'clean' }),
  },
  {
    id: 'epitafio', title: 'Epitáfio', artist: 'Titãs', type: 'chords', level: 2, rights: 'commercial', loop: true,
    chart: chordChart('G D/F# | Em G7 | C Cm | G', 'classic', { bpm: 112, repeat: 6, tone: 'clean' }),
  },
  {
    id: 'a-sua-maneira', title: 'À Sua Maneira', artist: 'Capital Inicial', type: 'chords', level: 2, rights: 'commercial', loop: true,
    chart: chordChart('Bm G | D A', 'down8', { bpm: 110, repeat: 8 }),
  },
  {
    id: 'mulher-de-fases', title: 'Mulher de Fases', artist: 'Raimundos', type: 'chords', level: 2, rights: 'commercial', loop: true,
    chart: chordChart('G5 | C5 | G5 | D5 | E5 | A5 | C5 | C5', 'down8', { bpm: 132, repeat: 3, drums: 'punk', tone: 'metal' }),
  },
  {
    id: 'infinita-highway', title: 'Infinita Highway', artist: 'Engenheiros do Hawaii', type: 'chords', level: 2, rights: 'commercial', loop: true,
    chart: chordChart('A | C#m | D | E', 'classic', { bpm: 138, repeat: 6 }),
  },
  {
    id: 'ate-quando-esperar', title: 'Até Quando Esperar', artist: 'Plebe Rude', type: 'chords', level: 2, rights: 'commercial', loop: true,
    chart: chordChart('Am | G | F | D', 'down8', { bpm: 95, repeat: 6 }),
  },
  {
    id: 'equalize', title: 'Equalize', artist: 'Pitty', type: 'chords', level: 2, rights: 'commercial', loop: true,
    chart: chordChart('Bm | A | G | D', 'classic', { bpm: 88, repeat: 6 }),
  },
]

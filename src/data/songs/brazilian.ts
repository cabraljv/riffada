import { chordChart } from '../../music/chart'
import type { Song } from './types'

/** Só sequências de acordes simplificadas. Nada de letra, riff ou solo. */
export const BRAZILIAN: Song[] = [
  {
    id: 'que-pais', title: 'Que País É Este', artist: 'Legião Urbana', type: 'chords', level: 1, rights: 'commercial', loop: true,
    about: 'Os mesmos três acordes do começo ao fim. Só para baixo.',
    chart: chordChart('Em | Em | C | D', 'down8', { bpm: 145, repeat: 6, drums: 'punk' }),
  },
  {
    id: 'pais-e-filhos', title: 'Pais e Filhos', artist: 'Legião Urbana', type: 'chords', level: 1, rights: 'commercial', loop: true,
    about: 'Os três acordes do verso: C e D dividem um compasso, o G fica com o outro inteiro.',
    chart: chordChart('C D | G', 'classic', { bpm: 89, repeat: 10, tone: 'clean' }),
  },
  {
    id: 'sera', title: 'Será', artist: 'Legião Urbana', type: 'chords', level: 1, rights: 'commercial', loop: true,
    about: 'Quatro acordes, dois por compasso. O Fmaj7 entra no lugar do F com pestana.',
    chart: chordChart('C G | Am Fmaj7', 'down8', { bpm: 97, repeat: 8 }),
  },
  {
    id: 'metamorfose', title: 'Metamorfose Ambulante', artist: 'Raul Seixas', type: 'chords', level: 1, rights: 'commercial', loop: true,
    about: 'A, G e D em volta. Use o segundo compasso de A para preparar a mão.',
    chart: chordChart('A | A | G | D', 'classic', { bpm: 138, repeat: 6 }),
  },
  {
    id: 'natasha', title: 'Natasha', artist: 'Capital Inicial', type: 'chords', level: 1, rights: 'commercial', loop: true,
    about: 'Quatro acordes abertos, um por compasso. O pulo do D para o G é o ponto de treino.',
    chart: chordChart('D | G | Em | A', 'down4', { bpm: 145, repeat: 6 }),
  },
  {
    id: 'loucos-sabem', title: 'Só os Loucos Sabem', artist: 'Charlie Brown Jr.', type: 'chords', level: 1, rights: 'commercial', loop: true,
    about: 'Oito compassos que se repetem, só com acordes abertos. O C entra no lugar do C9, e o G/B de passagem ficou de fora.',
    chart: chordChart('Em C | G | Em G | D | Em C | G | Am | C', 'classic', { bpm: 96, repeat: 3, tone: 'clean' }),
  },
  {
    id: 'envelheco-na-cidade', title: 'Envelheço na Cidade', artist: 'Ira!', type: 'chords', level: 2, rights: 'commercial', loop: true,
    about: 'Acordes abertos, mas sempre dois por compasso. Treine primeiro só o C e o A da segunda parte.',
    chart: chordChart('G Em | G A | G Em | G A | C A | C A | C A | C A', 'down8', { bpm: 118, repeat: 3 }),
  },
  {
    id: 'tempo-perdido', title: 'Tempo Perdido', artist: 'Legião Urbana', type: 'chords', level: 2, rights: 'commercial', loop: true,
    about: 'Uma volta só, com a pestana do Bm no meio. O C e o Bm entram no lugar do C7M e do Bm7.',
    chart: chordChart('C | Am7 | Bm | Em', 'classic', { bpm: 93, repeat: 6, tone: 'clean' }),
  },
  {
    id: 'maluco-beleza', title: 'Maluco Beleza', artist: 'Raul Seixas', type: 'chords', level: 2, rights: 'commercial', loop: true,
    about: 'Verso com o baixo descendo do C para o G/B e o Am, depois o refrão com E7 e F.',
    chart: chordChart('C G/B | Am F | G | C | C G/B | Am F | G | C | C | E7 | F | G | C | E7 | F | G', 'classic', { bpm: 92, repeat: 2, tone: 'clean' }),
  },
  {
    id: 'epitafio', title: 'Epitáfio', artist: 'Titãs', type: 'chords', level: 2, rights: 'commercial', loop: true,
    about: 'Seis acordes em quatro compassos. O ponto de treino é o C que vira Cm com pestana.',
    chart: chordChart('G D/F# | Em G7 | C Cm | G', 'classic', { bpm: 112, repeat: 6, tone: 'clean' }),
  },
  {
    id: 'a-sua-maneira', title: 'À Sua Maneira', artist: 'Capital Inicial', type: 'chords', level: 2, rights: 'commercial', loop: true,
    about: 'Versão de De Música Ligera, do Soda Stereo. Quatro acordes, dois por compasso, com pestana só no Bm.',
    chart: chordChart('Bm G | D A', 'down8', { bpm: 110, repeat: 8 }),
  },
  {
    id: 'mulher-de-fases', title: 'Mulher de Fases', artist: 'Raimundos', type: 'chords', level: 2, rights: 'commercial', loop: true,
    about: 'O refrão em power chords, um por compasso. O caminho é longo: decore de quatro em quatro.',
    chart: chordChart('G5 | C5 | G5 | D5 | E5 | A5 | C5 | C5', 'down8', { bpm: 132, repeat: 3, drums: 'punk', tone: 'metal' }),
  },
  {
    id: 'infinita-highway', title: 'Infinita Highway', artist: 'Engenheiros do Hawaii', type: 'chords', level: 2, rights: 'commercial', loop: true,
    about: 'A pestana do C#m fica na casa 4, entre acordes abertos. Olhe a casa antes de sair do A.',
    chart: chordChart('A | C#m | D | E', 'classic', { bpm: 138, repeat: 6 }),
  },
  {
    id: 'ate-quando-esperar', title: 'Até Quando Esperar', artist: 'Plebe Rude', type: 'chords', level: 2, rights: 'commercial', loop: true,
    about: 'A descida Am, G, F e D, um acorde por compasso. Andamento bom para firmar a pestana do F.',
    chart: chordChart('Am | G | F | D', 'down8', { bpm: 95, repeat: 6 }),
  },
  {
    id: 'equalize', title: 'Equalize', artist: 'Pitty', type: 'chords', level: 2, rights: 'commercial', loop: true,
    about: 'Começa na pestana do Bm e descansa em três acordes abertos. Lenta, boa para limpar o som.',
    chart: chordChart('Bm | A | G | D', 'classic', { bpm: 88, repeat: 6 }),
  },
]

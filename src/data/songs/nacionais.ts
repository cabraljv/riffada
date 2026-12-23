import { chordChart } from '../../music/chart'
import type { Song } from './tipos'

/** Só sequências de acordes simplificadas. Nada de letra, riff ou solo. */
export const NACIONAIS: Song[] = [
  {
    id: 'que-pais', titulo: 'Que País É Este', artista: 'Legião Urbana', tipo: 'acordes', nivel: 1, dominio: 'comercial', loop: true,
    sobre: 'Os mesmos três acordes do começo ao fim. Só para baixo.',
    chart: chordChart('Em | Em | C | D', 'baixo8', { bpm: 145, repeat: 6, drums: 'punk' }),
  },
  {
    id: 'pais-e-filhos', titulo: 'Pais e Filhos', artista: 'Legião Urbana', tipo: 'acordes', nivel: 1, dominio: 'comercial', loop: true,
    sobre: 'Os três acordes do verso: C e D dividem um compasso, o G fica com o outro inteiro.',
    chart: chordChart('C D | G', 'classica', { bpm: 89, repeat: 10, tone: 'limpo' }),
  },
  {
    id: 'sera', titulo: 'Será', artista: 'Legião Urbana', tipo: 'acordes', nivel: 1, dominio: 'comercial', loop: true,
    sobre: 'Quatro acordes, dois por compasso. O F7M entra no lugar do F com pestana.',
    chart: chordChart('C G | Am F7M', 'baixo8', { bpm: 97, repeat: 8 }),
  },
  {
    id: 'metamorfose', titulo: 'Metamorfose Ambulante', artista: 'Raul Seixas', tipo: 'acordes', nivel: 1, dominio: 'comercial', loop: true,
    sobre: 'A, G e D em volta. Use o segundo compasso de A para preparar a mão.',
    chart: chordChart('A | A | G | D', 'classica', { bpm: 138, repeat: 6 }),
  },
  {
    id: 'natasha', titulo: 'Natasha', artista: 'Capital Inicial', tipo: 'acordes', nivel: 1, dominio: 'comercial', loop: true,
    sobre: 'Quatro acordes abertos, um por compasso. O pulo do D para o G é o ponto de treino.',
    chart: chordChart('D | G | Em | A', 'baixo4', { bpm: 145, repeat: 6 }),
  },
  {
    id: 'loucos-sabem', titulo: 'Só os Loucos Sabem', artista: 'Charlie Brown Jr.', tipo: 'acordes', nivel: 1, dominio: 'comercial', loop: true,
    sobre: 'Oito compassos que se repetem, só com acordes abertos. O C entra no lugar do C9, e o G/B de passagem ficou de fora.',
    chart: chordChart('Em C | G | Em G | D | Em C | G | Am | C', 'classica', { bpm: 96, repeat: 3, tone: 'limpo' }),
  },
  {
    id: 'envelheco-na-cidade', titulo: 'Envelheço na Cidade', artista: 'Ira!', tipo: 'acordes', nivel: 2, dominio: 'comercial', loop: true,
    sobre: 'Acordes abertos, mas sempre dois por compasso. Treine primeiro só o C e o A da segunda parte.',
    chart: chordChart('G Em | G A | G Em | G A | C A | C A | C A | C A', 'baixo8', { bpm: 118, repeat: 3 }),
  },
  {
    id: 'tempo-perdido', titulo: 'Tempo Perdido', artista: 'Legião Urbana', tipo: 'acordes', nivel: 2, dominio: 'comercial', loop: true,
    sobre: 'Uma volta só, com a pestana do Bm no meio. O C e o Bm entram no lugar do C7M e do Bm7.',
    chart: chordChart('C | Am7 | Bm | Em', 'classica', { bpm: 93, repeat: 6, tone: 'limpo' }),
  },
  {
    id: 'maluco-beleza', titulo: 'Maluco Beleza', artista: 'Raul Seixas', tipo: 'acordes', nivel: 2, dominio: 'comercial', loop: true,
    sobre: 'Verso com o baixo descendo do C para o G/B e o Am, depois o refrão com E7 e F.',
    chart: chordChart('C G/B | Am F | G | C | C G/B | Am F | G | C | C | E7 | F | G | C | E7 | F | G', 'classica', { bpm: 92, repeat: 2, tone: 'limpo' }),
  },
  {
    id: 'epitafio', titulo: 'Epitáfio', artista: 'Titãs', tipo: 'acordes', nivel: 2, dominio: 'comercial', loop: true,
    sobre: 'Seis acordes em quatro compassos. O ponto de treino é o C que vira Cm com pestana.',
    chart: chordChart('G D/F# | Em G7 | C Cm | G', 'classica', { bpm: 112, repeat: 6, tone: 'limpo' }),
  },
  {
    id: 'a-sua-maneira', titulo: 'À Sua Maneira', artista: 'Capital Inicial', tipo: 'acordes', nivel: 2, dominio: 'comercial', loop: true,
    sobre: 'Versão de De Música Ligera, do Soda Stereo. Quatro acordes, dois por compasso, com pestana só no Bm.',
    chart: chordChart('Bm G | D A', 'baixo8', { bpm: 110, repeat: 8 }),
  },
  {
    id: 'mulher-de-fases', titulo: 'Mulher de Fases', artista: 'Raimundos', tipo: 'acordes', nivel: 2, dominio: 'comercial', loop: true,
    sobre: 'O refrão em power chords, um por compasso. O caminho é longo: decore de quatro em quatro.',
    chart: chordChart('G5 | C5 | G5 | D5 | E5 | A5 | C5 | C5', 'baixo8', { bpm: 132, repeat: 3, drums: 'punk', tone: 'metal' }),
  },
  {
    id: 'infinita-highway', titulo: 'Infinita Highway', artista: 'Engenheiros do Hawaii', tipo: 'acordes', nivel: 2, dominio: 'comercial', loop: true,
    sobre: 'A pestana do C#m fica na casa 4, entre acordes abertos. Olhe a casa antes de sair do A.',
    chart: chordChart('A | C#m | D | E', 'classica', { bpm: 138, repeat: 6 }),
  },
  {
    id: 'ate-quando-esperar', titulo: 'Até Quando Esperar', artista: 'Plebe Rude', tipo: 'acordes', nivel: 2, dominio: 'comercial', loop: true,
    sobre: 'A descida Am, G, F e D, um acorde por compasso. Andamento bom para firmar a pestana do F.',
    chart: chordChart('Am | G | F | D', 'baixo8', { bpm: 95, repeat: 6 }),
  },
  {
    id: 'equalize', titulo: 'Equalize', artista: 'Pitty', tipo: 'acordes', nivel: 2, dominio: 'comercial', loop: true,
    sobre: 'Começa na pestana do Bm e descansa em três acordes abertos. Lenta, boa para limpar o som.',
    chart: chordChart('Bm | A | G | D', 'classica', { bpm: 88, repeat: 6 }),
  },
]

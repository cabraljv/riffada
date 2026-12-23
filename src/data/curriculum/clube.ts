import { chordChart } from '../../music/chart'
import type { Stage } from '../types'

export const clube: Stage = {
  id: 'clube', nome: 'Clube', publico: 'Casa cheia, 300 pessoas', icon: 'clube', cor: '#9b6bff',
  objetivo: 'Completar os acordes abertos e aprender a batida que serve para quase tudo.',
  lessons: [
    {
      id: 'sol', titulo: 'Sol maior', resumo: 'O acorde que abre a mão', icon: 'amp', patch: 'escudo', minutos: 7, ensina: ['G'],
      steps: [
        { t: 'acorde', acorde: 'G', dicas: ['Médio na 6ª corda, indicador na 5ª, mínimo lá na 1ª.', 'Todas as cordas tocam. Se a 4ª estiver muda, curve mais o indicador.'] },
        { t: 'troca', acordes: ['Em', 'G'], segundos: 60, meta: 22, dica: 'Os dois acordes moram perto. Mova o médio primeiro, os outros seguem.' },
        { t: 'troca', acordes: ['G', 'D'], segundos: 60, meta: 18, dica: 'É a troca mais comum do rock. Vale treinar por semanas.' },
      ],
    },
    {
      id: 'do', titulo: 'Dó maior', resumo: 'A escadinha', icon: 'vinil', patch: 'circulo', minutos: 7, ensina: ['C'],
      steps: [
        { t: 'acorde', acorde: 'C', dicas: ['Os dedos descem como uma escada: casa 3, casa 2, casa 1.', 'A 1ª corda solta costuma morrer aqui. Fique na pontinha do indicador.'] },
        { t: 'troca', acordes: ['C', 'Am'], segundos: 60, meta: 26, dica: 'Só o anelar muda de lugar. Indicador e médio ficam parados.' },
        { t: 'troca', acordes: ['G', 'C'], segundos: 60, meta: 18, dica: 'Médio e anelar pulam juntos uma corda para o lado.' },
      ],
    },
    {
      id: 'dm', titulo: 'Ré menor', resumo: 'O mais triste de todos', icon: 'ampulheta', patch: 'caixao', minutos: 6, ensina: ['Dm'],
      steps: [
        { t: 'acorde', acorde: 'Dm', dicas: ['Parece o D, mas o indicador vai para a 1ª corda, casa 1.', 'Compare com o D. Uma nota desce e o clima muda inteiro.'] },
        { t: 'troca', acordes: ['Am', 'Dm'], segundos: 60, meta: 22, dica: 'O médio desce uma corda e o resto se ajeita em volta.' },
      ],
    },
    {
      id: 'batida-classica', titulo: 'A batida clássica', resumo: 'Baixo, baixo, cima, cima, baixo, cima', icon: 'metronomo', patch: 'hexagono', minutos: 9,
      steps: [
        { t: 'ler', titulo: 'O braço nunca para', texto: ['O braço desce e sobe o tempo todo, como um pêndulo. Você só escolhe quando a palheta encosta nas cordas.', 'Na batida clássica ela desce no 1 e no 2, sobe no "e" do 2, passa em branco no 3, sobe, desce e sobe.'], dica: 'Diga em voz alta: baixo, baixo-cima, cima, baixo-cima.', foco: 'captadores' },
        { t: 'tocar', titulo: 'Só em Em', texto: 'Um acorde só, para a cabeça ficar livre para a mão direita.', chart: chordChart('Em | Em | Em | Em', 'classica', { bpm: 66, repeat: 3 }) },
        { t: 'tocar', titulo: 'Com troca', texto: 'A última subida cai entre os acordes. Pode bater nas cordas soltas, ninguém percebe.', chart: chordChart('G | D | Em | C', 'classica', { bpm: 70, repeat: 3 }) },
      ],
    },
    {
      id: 'um-minuto', titulo: 'Um minuto de troca', resumo: 'O treino que destrava os acordes', icon: 'ampulheta', patch: 'losango', minutos: 8,
      steps: [
        { t: 'ler', titulo: 'Conte e anote', texto: ['Escolha dois acordes, ligue um minuto e conte as trocas. O app guarda seu recorde.', 'Com 30 trocas por minuto, você toca a maioria das músicas sem travar. Com 60, para de pensar nisso.'], dica: 'Sempre soe limpo pelo menos uma vez por troca. Rápido e sujo não conta.' },
        { t: 'troca', acordes: ['C', 'G'], segundos: 60, meta: 24, dica: 'Tire o olho da mão direita. Ela sabe onde está.' },
        { t: 'troca', acordes: ['D', 'Em'], segundos: 60, meta: 24, dica: 'Solte a pressão antes de mover. Mão dura é mão lenta.' },
      ],
    },
    {
      id: 'show-clube', titulo: 'Show no clube', resumo: 'The House of the Rising Sun, versão fácil', icon: 'clube', patch: 'faixa', minutos: 12, show: true,
      steps: [
        { t: 'ler', titulo: 'Um clássico em seis', texto: ['Esta canção tradicional conta até seis em vez de quatro. O acento cai no 1 e no 4.', 'No lugar do F de pestana, usamos o F7M: três dedos e a 1ª corda solta.'], acorde: 'F7M' },
        { t: 'acorde', acorde: 'F7M', dicas: ['É o C com a mão escorregando uma corda para baixo.', 'Só da 4ª corda para a 1ª.'] },
        { t: 'tocar', titulo: 'The House of the Rising Sun', texto: 'Um compasso por acorde. Baixo, baixo, baixo-cima, baixo.', chart: chordChart('Am | C | D | F7M | Am | C | E | E | Am | C | D | F7M | Am | E | Am | E', 'seis', { bpm: 168, repeat: 2, tone: 'limpo' }) },
      ],
    },
  ],
}

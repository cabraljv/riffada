import { chordChart, riff } from '../../music/chart'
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
      id: 'batidas-novas', titulo: 'Duas batidas novas', resumo: 'O mesmo braço, outro desenho', icon: 'bateria', patch: 'escudo', minutos: 9,
      steps: [
        { t: 'ler', titulo: 'Oito passadas, você escolhe quais', texto: ['O braço passa oito vezes por compasso: desce nos números e sobe em cada "e". A batida é só a escolha de quais passadas encostam nas cordas.', 'Encostou em todas? Som cheio, de refrão. Pulou algumas? Sobra ar para a voz.'], dica: 'Bata um pouco mais forte no 2 e no 4, onde a caixa da bateria bate. A mesma batida ganha vida.', foco: 'captadores' },
        { t: 'tocar', titulo: 'Todas as passadas', texto: 'Baixo e cima sem parar. Na subida, pegue só as três cordas mais finas.', chart: chordChart('G | Em | C | D', 'vaivem', { bpm: 66, repeat: 3 }) },
        { t: 'tocar', titulo: 'Com respiro', texto: 'Baixo, baixo-cima, cima, baixo. A última subida some, e é nela que você troca de acorde.', chart: chordChart('Am | C | G | D', 'respiro', { bpm: 72, repeat: 3 }) },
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
      id: 'dedilhado', titulo: 'Dedilhado', resumo: 'O acorde nota por nota', icon: 'diapasao', patch: 'palheta', minutos: 9,
      steps: [
        { t: 'ler', titulo: 'Segure o acorde e ande com a palheta', texto: ['Dedilhar é tocar o acorde uma corda por vez e deixar todas soarem juntas. Monte o acorde inteiro e segure: só a mão direita trabalha.', 'Comece sempre pelo baixo, a nota mais grave, que dá nome ao acorde. No Am e no C ele está na 5ª corda.'], dica: 'Se uma nota morrer, não pare. Descubra depois qual dedo encostou nela.', acorde: 'Am' },
        { t: 'tocar', titulo: 'Sobe e desce', texto: 'Do grave para o agudo e de volta. Não solte o acorde no meio do caminho.', chart: riff('5:0 4:2:2 3:2:3 2:1:1 1:0 2:1:1 3:2:3 4:2:2 5:3:3 4:2:2 3:0 2:1:1 1:0 2:1:1 3:0 4:2:2', { bpm: 60, repeat: 3, drums: 'lento', tone: 'limpo' }) },
        { t: 'tocar', titulo: 'Quatro acordes', texto: 'O baixo muda de corda: 6ª no Em e no G, 5ª no C, 4ª no D. Mire nele e o resto vem.', chart: riff('6:0 4:2:3 3:0 2:0 1:0 2:0 3:0 4:2:3 5:3:3 4:2:2 3:0 2:1:1 1:0 2:1:1 3:0 4:2:2 6:3:2 4:0 3:0 2:0 1:3:3 2:0 3:0 4:0 4:0 3:2:1 2:3:3 1:2:2 2:3:3 3:2:1 2:3:3 3:2:1', { bpm: 63, repeat: 2, drums: 'lento', tone: 'limpo' }) },
      ],
    },
    {
      id: 'setimas', titulo: 'Acordes com sétima', resumo: 'E7, A7 e D7, o tempero do blues', icon: 'pedal', patch: 'circulo', minutos: 9, ensina: ['E7', 'A7', 'D7'],
      steps: [
        { t: 'ler', titulo: 'Uma nota a mais, um dedo a menos', texto: ['O 7 na cifra é uma quarta nota somada ao acorde. O som fica inquieto, com vontade de ir para outro lugar.', 'A boa notícia: na guitarra isso costuma tirar dedo em vez de pôr. O E7 é o E sem o anelar.'], acorde: 'E7' },
        { t: 'acorde', acorde: 'E7', dicas: ['Monte o E e levante o anelar. A 4ª corda agora toca solta.'] },
        { t: 'acorde', acorde: 'A7', dicas: ['São dois dedos na casa 2, com a 3ª corda solta no meio deles.', 'Se a 3ª corda morrer, curve mais o médio.'] },
        { t: 'acorde', acorde: 'D7', dicas: ['É o triângulo do D virado: agora a ponta é o indicador, na casa 1.'] },
        { t: 'troca', acordes: ['E7', 'A7'], segundos: 60, meta: 22, dica: 'O médio pula uma corda e continua na casa 2. Mova ele primeiro.' },
        { t: 'tocar', titulo: 'Vontade de ir embora', texto: 'Ouça como cada acorde parece empurrar o próximo.', chart: chordChart('E7 | A7 | D7 | A7 | E7 | D7 | A7 | A7', 'baixo4', { bpm: 76, repeat: 2 }) },
      ],
    },
    {
      id: 'blues', titulo: 'Blues de doze compassos', resumo: 'O molde de onde saiu o rock', icon: 'bar', patch: 'caixao', minutos: 12,
      steps: [
        { t: 'ler', titulo: 'Três frases de quatro', texto: ['O blues repete um molde de doze compassos. Primeira frase: quatro de A7. Segunda: dois de D7 e dois de A7. Terceira: E7, D7, A7 e E7, que joga você de volta ao começo.', 'Decorou o molde, você toca com qualquer banda de blues do mundo, mesmo sem nunca ter ensaiado.'], dica: 'Conte os compassos em voz alta, não as batidas: um dois três quatro, dois dois três quatro.', acorde: 'A7' },
        { t: 'tocar', titulo: 'Duas voltas no molde', texto: 'Quatro para baixo em cada compasso. A segunda volta termina em casa, no A7.', chart: chordChart('A7 | A7 | A7 | A7 | D7 | D7 | A7 | A7 | E7 | D7 | A7 | E7 | A7 | A7 | A7 | A7 | D7 | D7 | A7 | A7 | E7 | D7 | A7 | A7', 'baixo4', { bpm: 96 }) },
        { t: 'tocar', titulo: 'O motor', texto: 'Duas cordas por vez, tudo para baixo. O indicador fica na casa 2 e o anelar vai e volta da casa 4.', chart: riff([[5, 4], [5, 4], [4, 3], [5, 4], [6, 5], [4, 3], [5, 4], [5, 4]].map(([a, b]) => { const x = `${a}:0+${b}:2:1`; const y = `${a}:0+${b}:4:3`; return `${x} ${x} ${y} ${y} ${x} ${x} ${y} ${y}` }).join(' '), { bpm: 84, repeat: 2, tone: 'crunch' }) },
      ],
    },
    {
      id: 'musica-inteira', titulo: 'Do começo ao fim', resumo: 'O mapa de uma música e as emendas', icon: 'vinil', patch: 'losango', minutos: 10,
      steps: [
        { t: 'ler', titulo: 'Leia o mapa antes de tocar', texto: ['Toda música é feita de blocos: intro, verso, refrão, final. Antes de tocar, passe o olho na cifra inteira e conte quantas voltas cada bloco tem.', 'Quase todo mundo trava na emenda, quando um bloco vira outro. Treine a emenda sozinha, e a música inteira aparece.'], dica: 'Errou no meio? Deixe a mão direita andando e entre no próximo acorde. Quem ouve percebe a parada, não o erro.', acorde: 'G' },
        { t: 'tocar', titulo: 'Só a emenda', texto: 'Os dois últimos compassos do verso e os dois primeiros do refrão, em volta.', chart: chordChart('G | D | C | G', 'classica', { bpm: 76, repeat: 3 }) },
        { t: 'tocar', titulo: 'Poeira na estrada', texto: 'Música original do app. Intro de 4 compassos, verso de 8, refrão de 8, verso, refrão e fim.', chart: chordChart(['Em | C | Em | C', 'Em | C | G | D | Em | C | G | D', 'C | G | D | Em | C | G | D | D', 'Em | C | G | D | Em | C | G | D', 'C | G | D | Em | C | G | D | Em'].join(' | '), 'classica', { bpm: 84 }) },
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

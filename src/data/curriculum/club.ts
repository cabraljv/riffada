import { chordChart, bluesShuffle, riff } from '../../music/chart'
import type { Stage } from '../types'

export const club: Stage = {
  id: 'club', name: 'Clube', crowd: 'Casa cheia, 300 pessoas', icon: 'club', color: '#9b6bff',
  objective: 'Completar os acordes abertos e aprender a batida que serve para quase tudo.',
  lessons: [
    {
      id: 'g', title: 'Sol maior', summary: 'O acorde que abre a mão', icon: 'amp', patch: 'shield', minutes: 7, teaches: ['G'],
      steps: [
        { t: 'chord', chord: 'G', tips: ['Médio na 6ª corda, indicador na 5ª, mínimo lá na 1ª.', 'Todas as cordas tocam. Se a 4ª estiver muda, curve mais o indicador.'] },
        { t: 'change', chords: ['Em', 'G'], seconds: 60, goal: 22, tip: 'Os dois acordes moram perto. Mova o médio primeiro, os outros seguem.' },
        { t: 'change', chords: ['G', 'D'], seconds: 60, goal: 18, tip: 'É a troca mais comum do rock. Vale treinar por semanas.' },
      ],
    },
    {
      id: 'c', title: 'Dó maior', summary: 'A escadinha', icon: 'vinyl', patch: 'circle', minutes: 7, teaches: ['C'],
      steps: [
        { t: 'chord', chord: 'C', tips: ['Os dedos descem como uma escada: casa 3, casa 2, casa 1.', 'A 1ª corda solta costuma morrer aqui. Fique na pontinha do indicador.'] },
        { t: 'change', chords: ['C', 'Am'], seconds: 60, goal: 26, tip: 'Só o anelar muda de lugar. Indicador e médio ficam parados.' },
        { t: 'change', chords: ['G', 'C'], seconds: 60, goal: 18, tip: 'Médio e anelar pulam juntos uma corda para o lado.' },
      ],
    },
    {
      id: 'dm', title: 'Ré menor', summary: 'O mais triste de todos', icon: 'hourglass', patch: 'coffin', minutes: 6, teaches: ['Dm'],
      steps: [
        { t: 'chord', chord: 'Dm', tips: ['Parece o D, mas o indicador vai para a 1ª corda, casa 1.', 'Compare com o D. Uma nota desce e o clima muda inteiro.'] },
        { t: 'change', chords: ['Am', 'Dm'], seconds: 60, goal: 22, tip: 'O médio desce uma corda e o resto se ajeita em volta.' },
      ],
    },
    {
      id: 'classic-strum', title: 'A batida clássica', summary: 'Baixo, baixo, cima, cima, baixo, cima', icon: 'metronome', patch: 'hexagon', minutes: 9,
      steps: [
        { t: 'read', title: 'O braço nunca para', text: ['O braço desce e sobe o tempo todo, como um pêndulo. Você só escolhe quando a palheta encosta nas cordas.', 'Na batida clássica ela desce no 1 e no 2, sobe no "e" do 2, passa em branco no 3, sobe, desce e sobe.'], tip: 'Diga em voz alta: baixo, baixo-cima, cima, baixo-cima.', focus: 'pickups' },
        { t: 'play', title: 'Só em Em', text: 'Um acorde só, para a cabeça ficar livre para a mão direita.', chart: chordChart('Em | Em | Em | Em', 'classic', { bpm: 66, repeat: 3 }) },
        { t: 'play', title: 'Com troca', text: 'A última subida cai entre os acordes. Pode bater nas cordas soltas, ninguém percebe.', chart: chordChart('G | D | Em | C', 'classic', { bpm: 70, repeat: 3 }) },
      ],
    },
    {
      id: 'new-strums', title: 'Duas batidas novas', summary: 'O mesmo braço, outro desenho', icon: 'drums', patch: 'shield', minutes: 9,
      steps: [
        { t: 'read', title: 'Oito passadas, você escolhe quais', text: ['O braço passa oito vezes por compasso: desce nos números e sobe em cada "e". A batida é só a escolha de quais passadas encostam nas cordas.', 'Encostou em todas? Som cheio, de refrão. Pulou algumas? Sobra ar para a voz.'], tip: 'Bata um pouco mais forte no 2 e no 4, onde a caixa da bateria bate. A mesma batida ganha vida.', focus: 'pickups' },
        { t: 'play', title: 'Todas as passadas', text: 'Baixo e cima sem parar. Na subida, pegue só as três cordas mais finas.', chart: chordChart('G | Em | C | D', 'upDown', { bpm: 66, repeat: 3 }) },
        { t: 'play', title: 'Com respiro', text: 'Baixo, baixo-cima, cima, baixo. A última subida some, e é nela que você troca de acorde.', chart: chordChart('Am | C | G | D', 'breath', { bpm: 72, repeat: 3 }) },
      ],
    },
    {
      id: 'one-minute', title: 'Um minuto de troca', summary: 'O treino que destrava os acordes', icon: 'hourglass', patch: 'diamond', minutes: 8,
      steps: [
        { t: 'read', title: 'Conte e anote', text: ['Escolha dois acordes, ligue um minuto e conte as trocas. O app guarda seu recorde.', 'Com 30 trocas por minuto, você toca a maioria das músicas sem travar. Com 60, para de pensar nisso.'], tip: 'Sempre soe limpo pelo menos uma vez por troca. Rápido e sujo não conta.' },
        { t: 'change', chords: ['C', 'G'], seconds: 60, goal: 24, tip: 'Tire o olho da mão direita. Ela sabe onde está.' },
        { t: 'change', chords: ['D', 'Em'], seconds: 60, goal: 24, tip: 'Solte a pressão antes de mover. Mão dura é mão lenta.' },
      ],
    },
    {
      id: 'fingerpicking', title: 'Dedilhado', summary: 'O acorde nota por nota', icon: 'tuningFork', patch: 'pick', minutes: 9,
      steps: [
        { t: 'read', title: 'Segure o acorde e ande com a palheta', text: ['Dedilhar é tocar o acorde uma corda por vez e deixar todas soarem juntas. Monte o acorde inteiro e segure: só a mão direita trabalha.', 'Comece sempre pelo baixo, a nota mais grave, que dá nome ao acorde. No Am e no C ele está na 5ª corda.'], tip: 'Se uma nota morrer, não pare. Descubra depois qual dedo encostou nela.', chord: 'Am' },
        { t: 'play', title: 'Sobe e desce', text: 'Do grave para o agudo e de volta. Não solte o acorde no meio do caminho.', chart: riff('5:0 4:2:2 3:2:3 2:1:1 1:0 2:1:1 3:2:3 4:2:2 5:3:3 4:2:2 3:0 2:1:1 1:0 2:1:1 3:0 4:2:2', { bpm: 60, repeat: 3, drums: 'slow', tone: 'clean' }) },
        { t: 'play', title: 'Quatro acordes', text: 'O baixo muda de corda: 6ª no Em e no G, 5ª no C, 4ª no D. Mire nele e o resto vem.', chart: riff('6:0 4:2:3 3:0 2:0 1:0 2:0 3:0 4:2:3 5:3:3 4:2:2 3:0 2:1:1 1:0 2:1:1 3:0 4:2:2 6:3:2 4:0 3:0 2:0 1:3:3 2:0 3:0 4:0 4:0 3:2:1 2:3:3 1:2:2 2:3:3 3:2:1 2:3:3 3:2:1', { bpm: 63, repeat: 2, drums: 'slow', tone: 'clean' }) },
      ],
    },
    {
      id: 'sevenths', title: 'Acordes com sétima', summary: 'E7, A7 e D7, o tempero do blues', icon: 'pedal', patch: 'circle', minutes: 9, teaches: ['E7', 'A7', 'D7'],
      steps: [
        { t: 'read', title: 'Uma nota a mais, um dedo a menos', text: ['O 7 na cifra é uma quarta nota somada ao acorde. O som fica inquieto, com vontade de ir para outro lugar.', 'A boa notícia: na guitarra isso costuma tirar dedo em vez de pôr. O E7 é o E sem o anelar.'], chord: 'E7' },
        { t: 'chord', chord: 'E7', tips: ['Monte o E e levante o anelar. A 4ª corda agora toca solta.'] },
        { t: 'chord', chord: 'A7', tips: ['São dois dedos na casa 2, com a 3ª corda solta no meio deles.', 'Se a 3ª corda morrer, curve mais o médio.'] },
        { t: 'chord', chord: 'D7', tips: ['É o triângulo do D virado: agora a ponta é o indicador, na casa 1.'] },
        { t: 'change', chords: ['E7', 'A7'], seconds: 60, goal: 22, tip: 'O médio pula uma corda e continua na casa 2. Mova ele primeiro.' },
        { t: 'play', title: 'Vontade de ir embora', text: 'Ouça como cada acorde parece empurrar o próximo.', chart: chordChart('E7 | A7 | D7 | A7 | E7 | D7 | A7 | A7', 'down4', { bpm: 76, repeat: 2 }) },
      ],
    },
    {
      id: 'blues', title: 'Blues de doze compassos', summary: 'O molde de onde saiu o rock', icon: 'bar', patch: 'coffin', minutes: 12,
      steps: [
        { t: 'read', title: 'Três frases de quatro', text: ['O blues repete um molde de doze compassos. Primeira frase: quatro de A7. Segunda: dois de D7 e dois de A7. Terceira: E7, D7, A7 e E7, que joga você de volta ao começo.', 'Decorou o molde, você toca com qualquer banda de blues do mundo, mesmo sem nunca ter ensaiado.'], tip: 'Conte os compassos em voz alta, não as batidas: um dois três quatro, dois dois três quatro.', chord: 'A7' },
        { t: 'play', title: 'Duas voltas no molde', text: 'Quatro para baixo em cada compasso. A segunda volta termina em casa, no A7.', chart: chordChart('A7 | A7 | A7 | A7 | D7 | D7 | A7 | A7 | E7 | D7 | A7 | E7 | A7 | A7 | A7 | A7 | D7 | D7 | A7 | A7 | E7 | D7 | A7 | A7', 'down4', { bpm: 96 }) },
        { t: 'play', title: 'O motor', text: 'Duas cordas por vez, tudo para baixo. O indicador fica na casa 2 e o anelar vai e volta da casa 4.', chart: riff(bluesShuffle([[5, 4], [5, 4], [4, 3], [5, 4], [6, 5], [4, 3], [5, 4], [5, 4]]), { bpm: 84, repeat: 2, tone: 'crunch' }) },
      ],
    },
    {
      id: 'whole-song', title: 'Do começo ao fim', summary: 'O mapa de uma música e as emendas', icon: 'vinyl', patch: 'diamond', minutes: 10,
      steps: [
        { t: 'read', title: 'Leia o mapa antes de tocar', text: ['Toda música é feita de blocos: intro, verso, refrão, final. Antes de tocar, passe o olho na cifra inteira e conte quantas voltas cada bloco tem.', 'Quase todo mundo trava na emenda, quando um bloco vira outro. Treine a emenda sozinha, e a música inteira aparece.'], tip: 'Errou no meio? Deixe a mão direita andando e entre no próximo acorde. Quem ouve percebe a parada, não o erro.', chord: 'G' },
        { t: 'play', title: 'Só a emenda', text: 'Os dois últimos compassos do verso e os dois primeiros do refrão, em volta.', chart: chordChart('G | D | C | G', 'classic', { bpm: 76, repeat: 3 }) },
        { t: 'play', title: 'Poeira na estrada', text: 'Música original do app. Intro de 4 compassos, verso de 8, refrão de 8, verso, refrão e fim.', chart: chordChart(['Em | C | Em | C', 'Em | C | G | D | Em | C | G | D', 'C | G | D | Em | C | G | D | D', 'Em | C | G | D | Em | C | G | D', 'C | G | D | Em | C | G | D | Em'].join(' | '), 'classic', { bpm: 84 }) },
      ],
    },
    {
      id: 'show-club', title: 'Show no clube', summary: 'The House of the Rising Sun, versão fácil', icon: 'club', patch: 'banner', minutes: 12, show: true,
      steps: [
        { t: 'read', title: 'Um clássico em seis', text: ['Esta canção tradicional conta até seis em vez de quatro. O acento cai no 1 e no 4.', 'No lugar do F de pestana, usamos o F7M: três dedos e a 1ª corda solta.'], chord: 'Fmaj7' },
        { t: 'chord', chord: 'Fmaj7', tips: ['É o C com a mão escorregando uma corda para baixo.', 'Só da 4ª corda para a 1ª.'] },
        { t: 'play', title: 'The House of the Rising Sun', text: 'Um compasso por acorde. Baixo, baixo, baixo-cima, baixo.', chart: chordChart('Am | C | D | Fmaj7 | Am | C | E | E | Am | C | D | Fmaj7 | Am | E | Am | E', 'six', { bpm: 168, repeat: 2, tone: 'clean' }) },
      ],
    },
  ],
}

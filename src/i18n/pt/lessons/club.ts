import type { Texts } from '../..'

export const club: Texts['lessons']['club'] = {
  name: 'Clube', crowd: 'Casa cheia, 300 pessoas',
  objective: 'Completar os acordes abertos e aprender a batida que serve para quase tudo.',
  lessons: {
    g: {
      title: 'Sol maior', summary: 'O acorde que abre a mão',
      steps: {
        G: { tips: ['Médio na 6ª corda, indicador na 5ª, mínimo lá na 1ª.', 'Todas as cordas tocam. Se a 4ª estiver muda, curve mais o indicador.'] },
        'Em>G': { tip: 'Os dois acordes moram perto. Mova o médio primeiro, os outros seguem.' },
        'G>D': { tip: 'É a troca mais comum do rock. Vale treinar por semanas.' },
      },
    },
    c: {
      title: 'Dó maior', summary: 'A escadinha',
      steps: {
        C: { tips: ['Os dedos descem como uma escada: casa 3, casa 2, casa 1.', 'A 1ª corda solta costuma morrer aqui. Fique na pontinha do indicador.'] },
        'C>Am': { tip: 'Só o anelar muda de lugar. Indicador e médio ficam parados.' },
        'G>C': { tip: 'Médio e anelar pulam juntos uma corda para o lado.' },
      },
    },
    dm: {
      title: 'Ré menor', summary: 'O mais triste de todos',
      steps: {
        Dm: { tips: ['Parece o D, mas o indicador vai para a 1ª corda, casa 1.', 'Compare com o D. Uma nota desce e o clima muda inteiro.'] },
        'Am>Dm': { tip: 'O médio desce uma corda e o resto se ajeita em volta.' },
      },
    },
    'classic-strum': {
      title: 'A batida clássica', summary: 'Baixo, baixo, cima, cima, baixo, cima',
      steps: {
        read1: { title: 'O braço nunca para', text: ['O braço desce e sobe o tempo todo, como um pêndulo. Você só escolhe quando a palheta encosta nas cordas.', 'Na batida clássica ela desce no 1 e no 2, sobe no "e" do 2, passa em branco no 3, sobe, desce e sobe.'], tip: 'Diga em voz alta: baixo, baixo-cima, cima, baixo-cima.' },
        play1: { title: 'Só em Em', text: 'Um acorde só, para a cabeça ficar livre para a mão direita.' },
        play2: { title: 'Com troca', text: 'A última subida cai entre os acordes. Pode bater nas cordas soltas, ninguém percebe.' },
      },
    },
    'new-strums': {
      title: 'Duas batidas novas', summary: 'O mesmo braço, outro desenho',
      steps: {
        read1: { title: 'Oito passadas, você escolhe quais', text: ['O braço passa oito vezes por compasso: desce nos números e sobe em cada "e". A batida é só a escolha de quais passadas encostam nas cordas.', 'Encostou em todas? Som cheio, de refrão. Pulou algumas? Sobra ar para a voz.'], tip: 'Bata um pouco mais forte no 2 e no 4, onde a caixa da bateria bate. A mesma batida ganha vida.' },
        play1: { title: 'Todas as passadas', text: 'Baixo e cima sem parar. Na subida, pegue só as três cordas mais finas.' },
        play2: { title: 'Com respiro', text: 'Baixo, baixo-cima, cima, baixo. A última subida some, e é nela que você troca de acorde.' },
      },
    },
    'one-minute': {
      title: 'Um minuto de troca', summary: 'O treino que destrava os acordes',
      steps: {
        read1: { title: 'Conte e anote', text: ['Escolha dois acordes, ligue um minuto e conte as trocas. O app guarda seu recorde.', 'Com 30 trocas por minuto, você toca a maioria das músicas sem travar. Com 60, para de pensar nisso.'], tip: 'Sempre soe limpo pelo menos uma vez por troca. Rápido e sujo não conta.' },
        'C>G': { tip: 'Tire o olho da mão direita. Ela sabe onde está.' },
        'D>Em': { tip: 'Solte a pressão antes de mover. Mão dura é mão lenta.' },
      },
    },
    fingerpicking: {
      title: 'Dedilhado', summary: 'O acorde nota por nota',
      steps: {
        read1: { title: 'Segure o acorde e ande com a palheta', text: ['Dedilhar é tocar o acorde uma corda por vez e deixar todas soarem juntas. Monte o acorde inteiro e segure: só a mão direita trabalha.', 'Comece sempre pelo baixo, a nota mais grave, que dá nome ao acorde. No Am e no C ele está na 5ª corda.'], tip: 'Se uma nota morrer, não pare. Descubra depois qual dedo encostou nela.' },
        play1: { title: 'Sobe e desce', text: 'Do grave para o agudo e de volta. Não solte o acorde no meio do caminho.' },
        play2: { title: 'Quatro acordes', text: 'O baixo muda de corda: 6ª no Em e no G, 5ª no C, 4ª no D. Mire nele e o resto vem.' },
      },
    },
    sevenths: {
      title: 'Acordes com sétima', summary: 'E7, A7 e D7, o tempero do blues',
      steps: {
        read1: { title: 'Uma nota a mais, um dedo a menos', text: ['O 7 na cifra é uma quarta nota somada ao acorde. O som fica inquieto, com vontade de ir para outro lugar.', 'A boa notícia: na guitarra isso costuma tirar dedo em vez de pôr. O E7 é o E sem o anelar.'] },
        E7: { tips: ['Monte o E e levante o anelar. A 4ª corda agora toca solta.'] },
        A7: { tips: ['São dois dedos na casa 2, com a 3ª corda solta no meio deles.', 'Se a 3ª corda morrer, curve mais o médio.'] },
        D7: { tips: ['É o triângulo do D virado: agora a ponta é o indicador, na casa 1.'] },
        'E7>A7': { tip: 'O médio pula uma corda e continua na casa 2. Mova ele primeiro.' },
        play1: { title: 'Vontade de ir embora', text: 'Ouça como cada acorde parece empurrar o próximo.' },
      },
    },
    blues: {
      title: 'Blues de doze compassos', summary: 'O molde de onde saiu o rock',
      steps: {
        read1: { title: 'Três frases de quatro', text: ['O blues repete um molde de doze compassos. Primeira frase: quatro de A7. Segunda: dois de D7 e dois de A7. Terceira: E7, D7, A7 e E7, que joga você de volta ao começo.', 'Decorou o molde, você toca com qualquer banda de blues do mundo, mesmo sem nunca ter ensaiado.'], tip: 'Conte os compassos em voz alta, não as batidas: um dois três quatro, dois dois três quatro.' },
        play1: { title: 'Duas voltas no molde', text: 'Quatro para baixo em cada compasso. A segunda volta termina em casa, no A7.' },
        play2: { title: 'O motor', text: 'Duas cordas por vez, tudo para baixo. O indicador fica na casa 2 e o anelar vai e volta da casa 4.' },
      },
    },
    'whole-song': {
      title: 'Do começo ao fim', summary: 'O mapa de uma música e as emendas',
      steps: {
        read1: { title: 'Leia o mapa antes de tocar', text: ['Toda música é feita de blocos: intro, verso, refrão, final. Antes de tocar, passe o olho na cifra inteira e conte quantas voltas cada bloco tem.', 'Quase todo mundo trava na emenda, quando um bloco vira outro. Treine a emenda sozinha, e a música inteira aparece.'], tip: 'Errou no meio? Deixe a mão direita andando e entre no próximo acorde. Quem ouve percebe a parada, não o erro.' },
        play1: { title: 'Só a emenda', text: 'Os dois últimos compassos do verso e os dois primeiros do refrão, em volta.' },
        play2: { title: 'Poeira na estrada', text: 'Música original do app. Intro de 4 compassos, verso de 8, refrão de 8, verso, refrão e fim.' },
      },
    },
    'show-club': {
      title: 'Show no clube', summary: 'The House of the Rising Sun, versão fácil',
      steps: {
        read1: { title: 'Um clássico em seis', text: ['Esta canção tradicional conta até seis em vez de quatro. O acento cai no 1 e no 4.', 'No lugar do F de pestana, usamos o F7M: três dedos e a 1ª corda solta.'] },
        Fmaj7: { tips: ['É o C com a mão escorregando uma corda para baixo.', 'Só da 4ª corda para a 1ª.'] },
        play1: { title: 'The House of the Rising Sun', text: 'Um compasso por acorde. Baixo, baixo, baixo-cima, baixo.' },
      },
    },
  },
}

import type { Texts } from '../..'

export const festival: Texts['lessons']['festival'] = {
  name: 'Festival', crowd: 'Cem mil pessoas e fogo no palco',
  objective: 'Velocidade, técnica avançada e a sua própria assinatura.',
  lessons: {
    alternate: {
      title: 'Palhetada rápida', summary: 'Velocidade nasce do relaxamento',
      steps: {
        read1: { title: 'Movimento mínimo', text: ['A ponta da palheta quase não sai da corda. Quanto menor o movimento, mais rápido ele cabe.', 'Suba de 5 em 5 batidas. Quando o antebraço endurecer, esse é o seu limite de hoje.'] },
        play1: { title: 'Rajada', text: 'Quatro notas por batida, tudo abafado.' },
      },
    },
    tapping: {
      title: 'Tapping', summary: 'As duas mãos no braço',
      steps: {
        read1: { title: 'A mão direita também martela', text: ['Bata o dedo médio da mão direita na casa 12 e puxe. A esquerda completa com as casas 5 e 8.', 'As três notas formam um Lá menor. Repetido rápido, soa como dois guitarristas.'], tip: 'Prenda as cordas que não usa com a lateral da mão, para não roncarem.' },
        play1: { title: 'Doze, cinco, oito', text: 'Comece lento. As três notas com o mesmo volume.' },
      },
    },
    'own-riff': {
      title: 'Escreva seu riff', summary: 'Três regras para sair do zero',
      steps: {
        read1: { title: 'Pedal, pausa e surpresa', text: ['Escolha uma nota pedal, como a 6ª corda solta abafada. Ela volta o tempo todo.', 'Entre as pedais, coloque duas ou três notas da pentatônica. Deixe um buraco de silêncio.', 'Na quarta repetição, mude o final. O ouvido adora ser enganado uma vez.'] },
        play1: { title: 'Um exemplo pronto', text: 'Repare na pausa e no final diferente. Depois mude as notas e faça o seu.' },
      },
    },
    'show-festival': {
      title: 'Show no festival', summary: 'Korobeiniki: o final apoteótico',
      steps: {
        read1: { title: 'Uma canção russa que virou metal', text: ['Você já ouviu esta melodia num famoso jogo de blocos. Ela é uma canção folclórica de 1861.', 'Fica nas três cordas finas. A segunda parte sobe até a casa 5 da 1ª corda, com o mínimo.'] },
        play1: { title: 'Korobeiniki', text: 'Do início ao fim. O fogo do palco é por sua conta.' },
      },
    },
  },
}

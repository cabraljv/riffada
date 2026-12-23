import { riff } from '../../music/chart'
import type { Stage } from '../types'

export const festival: Stage = {
  id: 'festival', name: 'Festival', crowd: 'Cem mil pessoas e fogo no palco', icon: 'festival', color: '#ff5b8a',
  objective: 'Velocidade, técnica avançada e a sua própria assinatura.',
  lessons: [
    {
      id: 'alternate', title: 'Palhetada rápida', summary: 'Velocidade nasce do relaxamento', icon: 'bolt', patch: 'shield', minutes: 9,
      steps: [
        { t: 'read', title: 'Movimento mínimo', text: ['A ponta da palheta quase não sai da corda. Quanto menor o movimento, mais rápido ele cabe.', 'Suba de 5 em 5 batidas. Quando o antebraço endurecer, esse é o seu limite de hoje.'], focus: 'pickups' },
        { t: 'play', title: 'Rajada', text: 'Quatro notas por batida, tudo abafado.', chart: riff('6:0.*0.25 6:0.*0.25 6:0.*0.25 6:0.*0.25 6:0.*0.25 6:0.*0.25 6:0.*0.25 6:0.*0.25 6:3.*0.25 6:3.*0.25 6:3.*0.25 6:3.*0.25 6:2.*0.25 6:2.*0.25 6:2.*0.25 6:2.*0.25', { bpm: 72, repeat: 4, drums: 'metal' }) },
      ],
    },
    {
      id: 'tapping', title: 'Tapping', summary: 'As duas mãos no braço', icon: 'horns', patch: 'pick', minutes: 9,
      steps: [
        { t: 'read', title: 'A mão direita também martela', text: ['Bata o dedo médio da mão direita na casa 12 e puxe. A esquerda completa com as casas 5 e 8.', 'As três notas formam um Lá menor. Repetido rápido, soa como dois guitarristas.'], tip: 'Prenda as cordas que não usa com a lateral da mão, para não roncarem.', focus: 'neck', marks: '2:5:1 2:8:4 2:12:2' },
        { t: 'play', title: 'Doze, cinco, oito', text: 'Comece lento. As três notas com o mesmo volume.', chart: riff('2:12:2t 2:5:1p 2:8:4h 2:12:2t 2:5:1p 2:8:4h 2:12:2t 2:5:1p 2:13:2t 2:5:1p 2:8:4h 2:13:2t 2:5:1p 2:8:4h 2:13:2t 2:5:1p', { bpm: 72, repeat: 3, drums: 'rock' }) },
      ],
    },
    {
      id: 'own-riff', title: 'Escreva seu riff', summary: 'Três regras para sair do zero', icon: 'tape', patch: 'diamond', minutes: 10,
      steps: [
        { t: 'read', title: 'Pedal, pausa e surpresa', text: ['Escolha uma nota pedal, como a 6ª corda solta abafada. Ela volta o tempo todo.', 'Entre as pedais, coloque duas ou três notas da pentatônica. Deixe um buraco de silêncio.', 'Na quarta repetição, mude o final. O ouvido adora ser enganado uma vez.'] },
        { t: 'play', title: 'Um exemplo pronto', text: 'Repare na pausa e no final diferente. Depois mude as notas e faça o seu.', chart: riff('6:0. 6:0. 5:2 6:0. 6:0. 5:0 6:3 r 6:0. 6:0. 5:2 6:0. 6:0. 5:0 6:3 r 6:0. 6:0. 5:2 6:0. 6:0. 5:0 6:3 r 6:0. 6:0. 5:1 5:0 6:3 6:2 6:0*1', { bpm: 96, repeat: 2, drums: 'metal' }) },
      ],
    },
    {
      id: 'show-festival', title: 'Show no festival', summary: 'Korobeiniki: o final apoteótico', icon: 'festival', patch: 'banner', minutes: 15, show: true,
      steps: [
        { t: 'read', title: 'Uma canção russa que virou metal', text: ['Você já ouviu esta melodia num famoso jogo de blocos. Ela é uma canção folclórica de 1861.', 'Fica nas três cordas finas. A segunda parte sobe até a casa 5 da 1ª corda, com o mínimo.'], focus: 'hand', marks: '1:0 2:1:1 2:3:3 3:2:2' },
        { t: 'play', title: 'Korobeiniki', text: 'Do início ao fim. O fogo do palco é por sua conta.', chart: riff('1:0*1 2:0 2:1 2:3*1 2:1 2:0 3:2*1 3:2 2:1 1:0*1 2:3 2:1 2:0*1.5 2:1 2:3*1 1:0*1 2:1*1 3:2*1 3:2*2 r 2:3*1 1:1 1:5:4*1 1:3 1:1 1:0*1.5 2:1 1:0*1 2:3 2:1 2:0*1 2:0 2:1 2:3*1 1:0*1 2:1*1 3:2*1 3:2*1 r*1', { bpm: 120, repeat: 2, drums: 'metal' }) },
      ],
    },
  ],
}

import { chordChart, riff } from '../../music/chart'
import type { Stage } from '../types'

export const theater: Stage = {
  id: 'theater', name: 'Teatro', crowd: 'Mil e duzentas pessoas sentadas, por enquanto', icon: 'theater', color: '#f0453a',
  objective: 'Entrar no peso: power chords, abafamento e galope.',
  lessons: [
    {
      id: 'open-power', title: 'Power chords abertos', summary: 'E5, A5 e D5: som de parede', icon: 'amp', patch: 'shield', minutes: 7, teaches: ['E5', 'A5', 'D5'],
      steps: [
        { t: 'read', title: 'Só tônica e quinta', text: ['Power chord não é maior nem menor. Sem a terça, a distorção soa firme em vez de embolada.', 'Toque só três cordas. As outras ficam mudas, encostadas pela mão esquerda e pela palma da direita.'], chord: 'E5' },
        { t: 'chord', chord: 'E5', tips: ['Bata curto. Só da 6ª à 4ª corda.'] },
        { t: 'chord', chord: 'A5', tips: ['A mesma forma, uma corda para o lado.', 'A ponta do indicador encosta na 6ª corda e cala ela.'] },
        { t: 'play', title: 'Parede de som', text: 'Oito para baixo, movimento curto e reto.', chart: chordChart('E5 | E5 | A5 | D5', 'down8', { bpm: 88, repeat: 3, tone: 'metal' }) },
      ],
    },
    {
      id: 'movable-power', title: 'Power chords móveis', summary: 'Uma forma, doze acordes', icon: 'van', patch: 'hexagon', minutes: 8, teaches: ['F5', 'G5', 'C5', 'B5'],
      steps: [
        { t: 'read', title: 'A forma que anda', text: ['Indicador na tônica, anelar e mínimo duas casas à frente, nas duas cordas seguintes.', 'Na 6ª corda: casa 1 é F, 3 é G, 5 é A. Na 5ª corda: casa 2 é B, 3 é C, 5 é D. A forma não muda nunca.'], chord: 'G5' },
        { t: 'chord', chord: 'G5', tips: ['Deite de leve o indicador para abafar as cordas finas.'] },
        { t: 'change', chords: ['G5', 'C5'], seconds: 60, goal: 28, tip: 'A mão não abre nem fecha. Ela só desloca.' },
        { t: 'play', title: 'Punk de três acordes', text: 'Levante a pressão para deslizar, mas não tire os dedos das cordas.', chart: chordChart('G5 | C5 | F5 | C5', 'down8', { bpm: 96, repeat: 3, tone: 'metal', drums: 'punk' }) },
      ],
    },
    {
      id: 'palm-mute', title: 'Palm mute', summary: 'O "chug" que faz o metal ser metal', icon: 'pedal', patch: 'circle', minutes: 8,
      steps: [
        { t: 'read', title: 'A palma na ponte', text: ['Apoie a lateral da mão direita bem em cima da ponte, onde as cordas saem.', 'Muito à frente, a nota morre. Muito atrás, soa aberta. O ponto certo dá um som curto e gordo.'], focus: 'bridge' },
        { t: 'play', title: 'Abafado e aberto', text: 'As notas marcadas com PM são abafadas. As outras explodem.', chart: riff('6:0. 6:0. 6:0. 6:0. 6:0+5:2+4:2*2 6:0. 6:0. 6:0. 6:0. 6:3:1+5:5:3+4:5:4*2', { bpm: 84, repeat: 4, drums: 'metal' }) },
      ],
    },
    {
      id: 'accent-riff', title: 'Riff com acentos', summary: 'Abafa, abafa, abre', icon: 'skull', patch: 'shield', minutes: 9,
      steps: [
        { t: 'read', title: 'O peso está no contraste', text: ['Se tudo soa forte, nada soa forte. A palma segura quase todas as notas e deixa escapar algumas, abertas. Essas são os acentos.', 'Conte oito batidas em três grupos: 3, 3 e 2. Abra só a primeira de cada grupo e abafe o resto.'], tip: 'Diga em voz alta: um-dois-três, um-dois-três, um-dois. O acento é sempre o um.', focus: 'bridge' },
        { t: 'play', title: 'Três, três, dois', text: 'E5 aberto no acento e a 6ª corda abafada no resto. Tudo para baixo.', chart: riff('6:0+5:2:1+4:2:2 6:0. 6:0. 6:0+5:2:1+4:2:2 6:0. 6:0. 6:0+5:2:1+4:2:2 6:0.', { bpm: 76, repeat: 6, drums: 'metal' }) },
        { t: 'play', title: 'Ferro quente', text: 'Riff original. A mesma conta, agora com os power chords andando.', chart: riff('6:3:1+5:5:3+4:5:4 6:0. 6:0. 6:5:1+5:7:3+4:7:4 6:0. 6:0. 6:3:1+5:5:3+4:5:4 6:0. 6:3:1+5:5:3+4:5:4 6:0. 6:0. 6:2:1+5:4:3+4:4:4 6:0. 6:0. 6:0+5:2:1+4:2:2*1', { bpm: 80, repeat: 4, drums: 'metal' }) },
      ],
    },
    {
      id: 'gallop', title: 'Galope', summary: 'Tá, tá-tá, tá, tá-tá', icon: 'bolt', patch: 'diamond', minutes: 8,
      steps: [
        { t: 'read', title: 'Uma longa, duas curtas', text: ['O galope é uma nota longa e duas curtas, repetidas. Baixo, baixo-cima. É o motor do heavy metal clássico.', 'Comece ridiculamente devagar. O pulso solto importa mais que a velocidade.'], focus: 'pickups' },
        { t: 'play', title: 'Galope em Mi', text: 'Tudo abafado na 6ª corda.', chart: riff('6:0. 6:0.*0.25 6:0.*0.25 6:0. 6:0.*0.25 6:0.*0.25 6:0. 6:0.*0.25 6:0.*0.25 6:0. 6:0.*0.25 6:0.*0.25', { bpm: 70, repeat: 4, drums: 'metal' }) },
        { t: 'play', title: 'Galope que anda', text: 'Mesma mão direita, agora com G5 e A5.', chart: chordChart('E5 | E5 | G5 | A5', 'gallop', { bpm: 72, repeat: 3, tone: 'metal', drums: 'metal' }) },
      ],
    },
    {
      id: 'legato', title: 'Hammer-on e pull-off', summary: 'Duas notas com uma palhetada', icon: 'cable', patch: 'pick', minutes: 7,
      steps: [
        { t: 'read', title: 'Martele e puxe', text: ['No hammer-on você palheta uma vez e o segundo dedo cai na corda como um martelo.', 'No pull-off o dedo sai puxando a corda de leve para baixo, e a nota de trás soa.'], tip: 'Na tablatura, h é hammer-on e p é pull-off.', focus: 'hand', marks: '3:2:1 3:4:3' },
        { t: 'play', title: 'Martelinho', text: 'As duas notas têm que sair com o mesmo volume.', chart: riff('3:0 3:2h 3:4h 3:2p 3:0p*1 r*1 2:0 2:1h 2:3h 2:1p 2:0p*1 r*1', { bpm: 66, repeat: 3, tone: 'crunch', drums: 'slow' }) },
      ],
    },
    {
      id: 'slide', title: 'Slide', summary: 'Chegar na nota escorregando', icon: 'van', patch: 'diamond', minutes: 7,
      steps: [
        { t: 'read', title: 'Arraste sem aliviar', text: ['Palhete a primeira nota e arraste o mesmo dedo até a casa nova, com a corda apertada o tempo todo. A segunda nota soa sem palhetada.', 'Olhe para a casa de chegada, não para o dedo. A mão vai para onde o olho está.'], tip: 'Na tablatura o slide é uma barra: 5/7 sobe da casa 5 para a 7.', focus: 'hand', marks: '4:5:3 4:7:3' },
        { t: 'play', title: 'Vai e volta', text: 'Uma palhetada para cada duas notas. Se a segunda sumir, aperte mais durante a viagem.', chart: riff('4:5:3*1 4:7:3s*1 4:7:3*1 4:5:3s*1 3:5:3*1 3:7:3s*1 3:7:3*1 3:5:3s*1', { bpm: 72, repeat: 3, tone: 'crunch', drums: 'slow' }) },
        { t: 'play', title: 'Power chord de patins', text: 'A forma inteira escorrega de G5 para A5. Os dedos não abrem nem fecham.', chart: riff('6:3:1+5:5:3+4:5:4*1 6:5:1+5:7:3+4:7:4s*1 6:0. 6:0. 6:0. 6:0. 6:5:1+5:7:3+4:7:4*1 6:3:1+5:5:3+4:5:4s*1 6:0. 6:0. 6:0*1', { bpm: 80, repeat: 4 }) },
      ],
    },
    {
      id: 'show-theater', title: 'Show no teatro', summary: 'No Salão do Rei da Montanha, versão metal', icon: 'theater', patch: 'banner', minutes: 12, show: true,
      steps: [
        { t: 'read', title: 'Grieg escreveu metal em 1875', text: ['Esta melodia fica quase toda nas cordas graves, até a casa 3. É perfeita para distorção.', 'Comece a 60% da velocidade. O charme dela é acelerar a cada volta.'], focus: 'hand', marks: '6:2:2 6:3:3 5:2:2 4:2:2' },
        { t: 'play', title: 'No Salão do Rei da Montanha', text: 'Palheta alternada. Abafe de leve com a palma.', chart: riff('6:0. 6:2. 6:3. 5:0. 5:2. 6:3. 5:2*1 5:1. 6:2. 5:1*1 5:0. 6:1. 5:0*1 6:0. 6:2. 6:3. 5:0. 5:2. 6:3. 5:2. 4:2 4:0 5:2 6:3 5:2 4:0*2', { bpm: 92, repeat: 3, drums: 'metal' }) },
      ],
    },
  ],
}

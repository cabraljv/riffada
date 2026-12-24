import type { Texts } from '../..'

export const theater: Texts['lessons']['theater'] = {
  name: 'Teatro', crowd: 'Mil e duzentas pessoas sentadas, por enquanto',
  objective: 'Entrar no peso: power chords, abafamento e galope.',
  lessons: {
    'open-power': {
      title: 'Power chords abertos', summary: 'E5, A5 e D5: som de parede',
      steps: {
        read1: { title: 'Só tônica e quinta', text: ['Power chord não é maior nem menor. Sem a terça, a distorção soa firme em vez de embolada.', 'Toque só três cordas. As outras ficam mudas, encostadas pela mão esquerda e pela palma da direita.'] },
        E5: { tips: ['Bata curto. Só da 6ª à 4ª corda.'] },
        A5: { tips: ['A mesma forma, uma corda para o lado.', 'A ponta do indicador encosta na 6ª corda e cala ela.'] },
        play1: { title: 'Parede de som', text: 'Oito para baixo, movimento curto e reto.' },
      },
    },
    'movable-power': {
      title: 'Power chords móveis', summary: 'Uma forma, doze acordes',
      steps: {
        read1: { title: 'A forma que anda', text: ['Indicador na tônica, anelar e mínimo duas casas à frente, nas duas cordas seguintes.', 'Na 6ª corda: casa 1 é F, 3 é G, 5 é A. Na 5ª corda: casa 2 é B, 3 é C, 5 é D. A forma não muda nunca.'] },
        G5: { tips: ['Deite de leve o indicador para abafar as cordas finas.'] },
        'G5>C5': { tip: 'A mão não abre nem fecha. Ela só desloca.' },
        play1: { title: 'Punk de três acordes', text: 'Levante a pressão para deslizar, mas não tire os dedos das cordas.' },
      },
    },
    'palm-mute': {
      title: 'Palm mute', summary: 'O "chug" que faz o metal ser metal',
      steps: {
        read1: { title: 'A palma na ponte', text: ['Apoie a lateral da mão direita bem em cima da ponte, onde as cordas saem.', 'Muito à frente, a nota morre. Muito atrás, soa aberta. O ponto certo dá um som curto e gordo.'] },
        play1: { title: 'Abafado e aberto', text: 'As notas marcadas com PM são abafadas. As outras explodem.' },
      },
    },
    'accent-riff': {
      title: 'Riff com acentos', summary: 'Abafa, abafa, abre',
      steps: {
        read1: { title: 'O peso está no contraste', text: ['Se tudo soa forte, nada soa forte. A palma segura quase todas as notas e deixa escapar algumas, abertas. Essas são os acentos.', 'Conte oito batidas em três grupos: 3, 3 e 2. Abra só a primeira de cada grupo e abafe o resto.'], tip: 'Diga em voz alta: um-dois-três, um-dois-três, um-dois. O acento é sempre o um.' },
        play1: { title: 'Três, três, dois', text: 'E5 aberto no acento e a 6ª corda abafada no resto. Tudo para baixo.' },
        play2: { title: 'Ferro quente', text: 'Riff original. A mesma conta, agora com os power chords andando.' },
      },
    },
    gallop: {
      title: 'Galope', summary: 'Tá, tá-tá, tá, tá-tá',
      steps: {
        read1: { title: 'Uma longa, duas curtas', text: ['O galope é uma nota longa e duas curtas, repetidas. Baixo, baixo-cima. É o motor do heavy metal clássico.', 'Comece ridiculamente devagar. O pulso solto importa mais que a velocidade.'] },
        play1: { title: 'Galope em Mi', text: 'Tudo abafado na 6ª corda.' },
        play2: { title: 'Galope que anda', text: 'Mesma mão direita, agora com G5 e A5.' },
      },
    },
    legato: {
      title: 'Hammer-on e pull-off', summary: 'Duas notas com uma palhetada',
      steps: {
        read1: { title: 'Martele e puxe', text: ['No hammer-on você palheta uma vez e o segundo dedo cai na corda como um martelo.', 'No pull-off o dedo sai puxando a corda de leve para baixo, e a nota de trás soa.'], tip: 'Na tablatura, h é hammer-on e p é pull-off.' },
        play1: { title: 'Martelinho', text: 'As duas notas têm que sair com o mesmo volume.' },
      },
    },
    slide: {
      title: 'Slide', summary: 'Chegar na nota escorregando',
      steps: {
        read1: { title: 'Arraste sem aliviar', text: ['Palhete a primeira nota e arraste o mesmo dedo até a casa nova, com a corda apertada o tempo todo. A segunda nota soa sem palhetada.', 'Olhe para a casa de chegada, não para o dedo. A mão vai para onde o olho está.'], tip: 'Na tablatura o slide é uma barra: 5/7 sobe da casa 5 para a 7.' },
        play1: { title: 'Vai e volta', text: 'Uma palhetada para cada duas notas. Se a segunda sumir, aperte mais durante a viagem.' },
        play2: { title: 'Power chord de patins', text: 'A forma inteira escorrega de G5 para A5. Os dedos não abrem nem fecham.' },
      },
    },
    'show-theater': {
      title: 'Show no teatro', summary: 'No Salão do Rei da Montanha, versão metal',
      steps: {
        read1: { title: 'Grieg escreveu metal em 1875', text: ['Esta melodia fica quase toda nas cordas graves, até a casa 3. É perfeita para distorção.', 'Comece a 60% da velocidade. O charme dela é acelerar a cada volta.'] },
        play1: { title: 'No Salão do Rei da Montanha', text: 'Palheta alternada. Abafe de leve com a palma.' },
      },
    },
  },
}

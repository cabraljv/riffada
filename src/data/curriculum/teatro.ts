import { chordChart, riff } from '../../music/chart'
import type { Stage } from '../types'

export const teatro: Stage = {
  id: 'teatro', nome: 'Teatro', publico: 'Mil e duzentas pessoas sentadas, por enquanto', icon: 'teatro', cor: '#f0453a',
  objetivo: 'Entrar no peso: power chords, abafamento e galope.',
  lessons: [
    {
      id: 'power-aberto', titulo: 'Power chords abertos', resumo: 'E5, A5 e D5: som de parede', icon: 'amp', patch: 'escudo', minutos: 7, ensina: ['E5', 'A5', 'D5'],
      steps: [
        { t: 'ler', titulo: 'Só tônica e quinta', texto: ['Power chord não é maior nem menor. Sem a terça, a distorção soa firme em vez de embolada.', 'Toque só três cordas. As outras ficam mudas, encostadas pela mão esquerda e pela palma da direita.'], acorde: 'E5' },
        { t: 'acorde', acorde: 'E5', dicas: ['Bata curto. Só da 6ª à 4ª corda.'] },
        { t: 'acorde', acorde: 'A5', dicas: ['A mesma forma, uma corda para o lado.', 'A ponta do indicador encosta na 6ª corda e cala ela.'] },
        { t: 'tocar', titulo: 'Parede de som', texto: 'Oito para baixo, movimento curto e reto.', chart: chordChart('E5 | E5 | A5 | D5', 'baixo8', { bpm: 88, repeat: 3, tone: 'metal' }) },
      ],
    },
    {
      id: 'power-movel', titulo: 'Power chords móveis', resumo: 'Uma forma, doze acordes', icon: 'van', patch: 'hexagono', minutos: 8, ensina: ['F5', 'G5', 'C5', 'B5'],
      steps: [
        { t: 'ler', titulo: 'A forma que anda', texto: ['Indicador na tônica, anelar e mínimo duas casas à frente, nas duas cordas seguintes.', 'Na 6ª corda: casa 1 é F, 3 é G, 5 é A. Na 5ª corda: casa 2 é B, 3 é C, 5 é D. A forma não muda nunca.'], acorde: 'G5' },
        { t: 'acorde', acorde: 'G5', dicas: ['Deite de leve o indicador para abafar as cordas finas.'] },
        { t: 'troca', acordes: ['G5', 'C5'], segundos: 60, meta: 28, dica: 'A mão não abre nem fecha. Ela só desloca.' },
        { t: 'tocar', titulo: 'Punk de três acordes', texto: 'Levante a pressão para deslizar, mas não tire os dedos das cordas.', chart: chordChart('G5 | C5 | F5 | C5', 'baixo8', { bpm: 96, repeat: 3, tone: 'metal', drums: 'punk' }) },
      ],
    },
    {
      id: 'palm-mute', titulo: 'Palm mute', resumo: 'O "chug" que faz o metal ser metal', icon: 'pedal', patch: 'circulo', minutos: 8,
      steps: [
        { t: 'ler', titulo: 'A palma na ponte', texto: ['Apoie a lateral da mão direita bem em cima da ponte, onde as cordas saem.', 'Muito à frente, a nota morre. Muito atrás, soa aberta. O ponto certo dá um som curto e gordo.'], foco: 'ponte' },
        { t: 'tocar', titulo: 'Abafado e aberto', texto: 'As notas marcadas com PM são abafadas. As outras explodem.', chart: riff('6:0. 6:0. 6:0. 6:0. 6:0+5:2+4:2*2 6:0. 6:0. 6:0. 6:0. 6:3:1+5:5:3+4:5:4*2', { bpm: 84, repeat: 4, drums: 'metal' }) },
      ],
    },
    {
      id: 'riff-acentos', titulo: 'Riff com acentos', resumo: 'Abafa, abafa, abre', icon: 'caveira', patch: 'escudo', minutos: 9,
      steps: [
        { t: 'ler', titulo: 'O peso está no contraste', texto: ['Se tudo soa forte, nada soa forte. A palma segura quase todas as notas e deixa escapar algumas, abertas. Essas são os acentos.', 'Conte oito batidas em três grupos: 3, 3 e 2. Abra só a primeira de cada grupo e abafe o resto.'], dica: 'Diga em voz alta: um-dois-três, um-dois-três, um-dois. O acento é sempre o um.', foco: 'ponte' },
        { t: 'tocar', titulo: 'Três, três, dois', texto: 'E5 aberto no acento e a 6ª corda abafada no resto. Tudo para baixo.', chart: riff('6:0+5:2:1+4:2:2 6:0. 6:0. 6:0+5:2:1+4:2:2 6:0. 6:0. 6:0+5:2:1+4:2:2 6:0.', { bpm: 76, repeat: 6, drums: 'metal' }) },
        { t: 'tocar', titulo: 'Ferro quente', texto: 'Riff original. A mesma conta, agora com os power chords andando.', chart: riff('6:3:1+5:5:3+4:5:4 6:0. 6:0. 6:5:1+5:7:3+4:7:4 6:0. 6:0. 6:3:1+5:5:3+4:5:4 6:0. 6:3:1+5:5:3+4:5:4 6:0. 6:0. 6:2:1+5:4:3+4:4:4 6:0. 6:0. 6:0+5:2:1+4:2:2*1', { bpm: 80, repeat: 4, drums: 'metal' }) },
      ],
    },
    {
      id: 'galope', titulo: 'Galope', resumo: 'Tá, tá-tá, tá, tá-tá', icon: 'raio', patch: 'losango', minutos: 8,
      steps: [
        { t: 'ler', titulo: 'Uma longa, duas curtas', texto: ['O galope é uma nota longa e duas curtas, repetidas. Baixo, baixo-cima. É o motor do heavy metal clássico.', 'Comece ridiculamente devagar. O pulso solto importa mais que a velocidade.'], foco: 'captadores' },
        { t: 'tocar', titulo: 'Galope em Mi', texto: 'Tudo abafado na 6ª corda.', chart: riff('6:0. 6:0.*0.25 6:0.*0.25 6:0. 6:0.*0.25 6:0.*0.25 6:0. 6:0.*0.25 6:0.*0.25 6:0. 6:0.*0.25 6:0.*0.25', { bpm: 70, repeat: 4, drums: 'metal' }) },
        { t: 'tocar', titulo: 'Galope que anda', texto: 'Mesma mão direita, agora com G5 e A5.', chart: chordChart('E5 | E5 | G5 | A5', 'galope', { bpm: 72, repeat: 3, tone: 'metal', drums: 'metal' }) },
      ],
    },
    {
      id: 'ligados', titulo: 'Hammer-on e pull-off', resumo: 'Duas notas com uma palhetada', icon: 'cabo', patch: 'palheta', minutos: 7,
      steps: [
        { t: 'ler', titulo: 'Martele e puxe', texto: ['No hammer-on você palheta uma vez e o segundo dedo cai na corda como um martelo.', 'No pull-off o dedo sai puxando a corda de leve para baixo, e a nota de trás soa.'], dica: 'Na tablatura, h é hammer-on e p é pull-off.', foco: 'mao', marcas: '3:2:1 3:4:3' },
        { t: 'tocar', titulo: 'Martelinho', texto: 'As duas notas têm que sair com o mesmo volume.', chart: riff('3:0 3:2h 3:4h 3:2p 3:0p*1 r*1 2:0 2:1h 2:3h 2:1p 2:0p*1 r*1', { bpm: 66, repeat: 3, tone: 'crunch', drums: 'lento' }) },
      ],
    },
    {
      id: 'slide', titulo: 'Slide', resumo: 'Chegar na nota escorregando', icon: 'van', patch: 'losango', minutos: 7,
      steps: [
        { t: 'ler', titulo: 'Arraste sem aliviar', texto: ['Palhete a primeira nota e arraste o mesmo dedo até a casa nova, com a corda apertada o tempo todo. A segunda nota soa sem palhetada.', 'Olhe para a casa de chegada, não para o dedo. A mão vai para onde o olho está.'], dica: 'Na tablatura o slide é uma barra: 5/7 sobe da casa 5 para a 7.', foco: 'mao', marcas: '4:5:3 4:7:3' },
        { t: 'tocar', titulo: 'Vai e volta', texto: 'Uma palhetada para cada duas notas. Se a segunda sumir, aperte mais durante a viagem.', chart: riff('4:5:3*1 4:7:3s*1 4:7:3*1 4:5:3s*1 3:5:3*1 3:7:3s*1 3:7:3*1 3:5:3s*1', { bpm: 72, repeat: 3, tone: 'crunch', drums: 'lento' }) },
        { t: 'tocar', titulo: 'Power chord de patins', texto: 'A forma inteira escorrega de G5 para A5. Os dedos não abrem nem fecham.', chart: riff('6:3:1+5:5:3+4:5:4*1 6:5:1+5:7:3+4:7:4s*1 6:0. 6:0. 6:0. 6:0. 6:5:1+5:7:3+4:7:4*1 6:3:1+5:5:3+4:5:4s*1 6:0. 6:0. 6:0*1', { bpm: 80, repeat: 4 }) },
      ],
    },
    {
      id: 'show-teatro', titulo: 'Show no teatro', resumo: 'No Salão do Rei da Montanha, versão metal', icon: 'teatro', patch: 'faixa', minutos: 12, show: true,
      steps: [
        { t: 'ler', titulo: 'Grieg escreveu metal em 1875', texto: ['Esta melodia fica quase toda nas cordas graves, até a casa 3. É perfeita para distorção.', 'Comece a 60% da velocidade. O charme dela é acelerar a cada volta.'], foco: 'mao', marcas: '6:2:2 6:3:3 5:2:2 4:2:2' },
        { t: 'tocar', titulo: 'No Salão do Rei da Montanha', texto: 'Palheta alternada. Abafe de leve com a palma.', chart: riff('6:0. 6:2. 6:3. 5:0. 5:2. 6:3. 5:2*1 5:1. 6:2. 5:1*1 5:0. 6:1. 5:0*1 6:0. 6:2. 6:3. 5:0. 5:2. 6:3. 5:2. 4:2 4:0 5:2 6:3 5:2 4:0*2', { bpm: 92, repeat: 3, drums: 'metal' }) },
      ],
    },
  ],
}

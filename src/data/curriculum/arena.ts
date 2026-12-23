import { chordChart, riff } from '../../music/chart'
import type { Stage } from '../types'

export const arena: Stage = {
  id: 'arena', name: 'Arena', crowd: 'Vinte mil vozes no refrão', icon: 'arena', color: '#ff8a2a',
  objective: 'Vencer a pestana e começar a solar.',
  lessons: [
    {
      id: 'mini-barre', title: 'Meia pestana', summary: 'Duas cordas hoje, seis depois', icon: 'rust', patch: 'circle', minutes: 9, teaches: ['Dm7'],
      steps: [
        { t: 'read', title: 'Comece por duas cordas', text: ['Pestana é um dedo só apertando várias cordas. Antes das seis, comece com duas: deite a ponta do indicador sobre a 1ª e a 2ª.', 'Vire o dedo um pouco de lado, onde ele é mais duro, e chegue perto do traste. Vamos treinar no meio do braço, nas casas 3, 5 e 7: ali a corda cede mais fácil do que perto da pestana.'], focus: 'hand', marks: '2:3:1 1:3:1 2:5:1 1:5:1 2:7:1 1:7:1' },
        { t: 'play', title: 'Uma, outra, as duas', text: 'Toque cada corda sozinha para conferir, depois as duas juntas. O dedo não se mexe.', chart: riff('2:5:1*1 1:5:1*1 2:5:1+1:5:1*2 2:7:1*1 1:7:1*1 2:7:1+1:7:1*2 2:5:1*1 1:5:1*1 2:5:1+1:5:1*2 2:3:1*1 1:3:1*1 2:3:1+1:3:1*2', { bpm: 72, repeat: 2, drums: 'slow', tone: 'crunch' }) },
        { t: 'play', title: 'Agora três', text: 'O indicador deita até a 3ª corda. Descanse nas pausas: solte a mão de verdade.', chart: riff('3:5:1+2:5:1+1:5:1*2 r*2 3:7:1+2:7:1+1:7:1*2 r*2 3:5:1+2:5:1+1:5:1*2 r*2 3:3:1+2:3:1+1:3:1*4', { bpm: 72, repeat: 2, drums: 'slow', tone: 'crunch' }) },
        { t: 'chord', chord: 'Dm7', tips: ['O indicador deita na casa 1, só na 1ª e na 2ª corda. O médio completa na 3ª.', 'Toque da 4ª corda para baixo.'] },
        { t: 'play', title: 'Dm7 na roda', text: 'O indicador deita e levanta no tempo. Prepare o Dm7 durante o Am.', chart: chordChart('Dm7 | G | C | Am', 'down4', { bpm: 69, repeat: 3, tone: 'clean' }) },
      ],
    },
    {
      id: 'barre', title: 'A pestana', summary: 'O chefão de todo iniciante', icon: 'padlock', patch: 'shield', minutes: 10, teaches: ['F'],
      steps: [
        { t: 'read', title: 'O dedo que vira pestana', text: ['O indicador deita sobre as seis cordas e faz o papel da pestana da guitarra. O resto da mão monta um E na frente dele.', 'Gire o indicador um pouco, para usar a lateral, que é mais dura. Puxe com o peso do braço em vez de esmagar com o polegar.'], tip: 'Ninguém acerta na primeira semana. Dois minutos por dia, e um dia sai.', chord: 'F' },
        { t: 'chord', chord: 'F', tips: ['Treine só o indicador primeiro. Depois acrescente os outros.', 'As cordas 5, 4 e 3 são apertadas pelos outros dedos. O indicador só precisa segurar a 6ª, a 2ª e a 1ª.'] },
        { t: 'change', chords: ['C', 'F'], seconds: 60, goal: 14, tip: 'Pouse o indicador primeiro. Os outros três chegam juntos.' },
      ],
    },
    {
      id: 'movable-barre', title: 'Pestana que anda', summary: 'F#m, Gm e Bm sem decorar nada novo', icon: 'van', patch: 'hexagon', minutes: 9, teaches: ['F#m', 'Gm', 'Bm'],
      steps: [
        { t: 'read', title: 'Duas formas, todos os acordes', text: ['A forma do Em com pestana anda pela 6ª corda: casa 2 é F#m, casa 3 é Gm.', 'A forma do Am com pestana anda pela 5ª corda: casa 2 é Bm, casa 3 é Cm.'], chord: 'Bm' },
        { t: 'chord', chord: 'Bm', tips: ['Monte um Am com médio, anelar e mínimo, ande duas casas e deite o indicador atrás.'] },
        { t: 'play', title: 'Balada de arena', text: 'Isqueiros para cima.', chart: chordChart('Bm | G | D | A', 'classic', { bpm: 68, repeat: 3 }) },
      ],
    },
    {
      id: 'pentatonic', title: 'Pentatônica menor', summary: 'Cinco notas, quase todos os solos de rock', icon: 'neck', patch: 'diamond', minutes: 9,
      steps: [
        { t: 'read', title: 'A caixa na casa 5', text: ['Em Lá menor, a primeira caixa começa na casa 5. Indicador sempre na 5, e anelar ou mínimo na 7 ou 8.', 'Decore com os dedos, não com a cabeça. Suba e desça até a mão ir sozinha.'], focus: 'hand', marks: '6:5:1 6:8:4 5:5:1 5:7:3 4:5:1 4:7:3 3:5:1 3:7:3 2:5:1 2:8:4 1:5:1 1:8:4' },
        { t: 'play', title: 'Sobe e desce', text: 'Palheta alternada: baixo, cima, baixo, cima.', chart: riff('6:5 6:8 5:5 5:7:3 4:5 4:7:3 3:5 3:7:3 2:5 2:8 1:5 1:8 1:8 1:5 2:8 2:5 3:7:3 3:5 4:7:3 4:5 5:7:3 5:5 6:8 6:5', { bpm: 66, repeat: 2, pos: 5, tone: 'crunch', drums: 'slow' }) },
      ],
    },
    {
      id: 'phrases', title: 'Frases na pentatônica', summary: 'Da escala para a melodia', icon: 'tape', patch: 'pick', minutes: 9,
      steps: [
        { t: 'read', title: 'Escala é alfabeto', text: ['Subir e descer a escala é recitar o alfabeto. Frase é dizer alguma coisa: poucas notas, um ritmo claro e uma pausa no fim.', 'Três truques servem para quase todo solo: repetir a frase, mudar só o final e terminar na tônica, a nota que dá nome ao tom. Em Lá menor ela está na 4ª corda, casa 7, e na 1ª corda, casa 5.'], focus: 'hand', marks: '4:7:3 1:5:1' },
        { t: 'play', title: 'Pergunta e resposta', text: 'As duas frases começam iguais. A primeira fica no ar, a segunda chega em casa.', chart: riff('3:5 3:7 2:5*1 3:7 3:5 3:7*1 3:5 3:7 2:5*1 3:7 3:5 4:7*1', { bpm: 66, repeat: 4, pos: 5, tone: 'crunch' }) },
        { t: 'play', title: 'A frase que sobe', text: 'A mesma ideia sobe de corda em corda e depois desce para descansar no Lá.', chart: riff('4:5 4:7 3:5*1 4:7 3:5 3:7*1 3:5 3:7 2:5*1 3:7 2:5 2:8*1 1:5*1 2:8 2:5 3:7*1 3:5*1 4:7v*3 r*1', { bpm: 69, repeat: 2, pos: 5, tone: 'crunch' }) },
      ],
    },
    {
      id: 'bend', title: 'Bend e vibrato', summary: 'Faça a guitarra cantar', icon: 'microphone', patch: 'circle', minutes: 8,
      steps: [
        { t: 'read', title: 'Empurre até a nota de cima', text: ['No bend você empurra a corda com o anelar até a nota subir. Médio e indicador ajudam por trás.', 'Toque antes a nota de destino para saber onde chegar. Bend que não chega soa desafinado.', 'No vibrato, balance a corda num movimento pequeno e regular, girando o antebraço.'], focus: 'hand', marks: '3:7:3' },
        { t: 'play', title: 'Chore, guitarra', text: 'A nota alvo vem primeiro, depois o bend tem que alcançar a mesma altura.', chart: riff('3:9:4*1 3:7:3b*2 r*1 3:9:4*1 3:7:3b*2 3:5:1*1 4:7:3v*3 r*1', { bpm: 66, repeat: 3, pos: 5, tone: 'crunch', drums: 'slow' }) },
      ],
    },
    {
      id: 'improv', title: 'Improvisar', summary: 'O app pergunta e você responde', icon: 'star', patch: 'hexagon', minutes: 10,
      steps: [
        { t: 'read', title: 'Inventar com poucas notas', text: ['Improvisar é montar frases na hora com notas que você já sabe que combinam. Em Lá menor, tudo o que está na caixa da casa 5 combina.', 'O app toca uma frase e depois a pista fica vazia. O espaço é seu. Comece com uma nota só, repetida num ritmo bom, e vá abrindo.'], tip: 'Travou? Repita o que o app tocou e mude a última nota.', focus: 'hand', marks: '4:5:1 4:7:3 3:5:1 3:7:3 2:5:1 2:8:4 1:5:1 1:8:4' },
        { t: 'play', title: 'Um meu, um seu', text: 'Toque a frase junto com o app. No compasso vazio, invente a resposta com a bateria.', chart: riff('4:7 3:5 3:7*1 3:5 4:7 4:5*1 r*4 3:5 3:7 2:5*1 3:7 3:5 4:7*1 r*4 2:5 2:8 1:5*1 2:8 2:5 3:7*1 r*4 3:7 3:5 4:7*1 4:5*1 4:7*1 r*4 4:7v*4', { bpm: 72, pos: 5, tone: 'crunch' }) },
        { t: 'play', title: 'Dois meus, dois seus', text: 'Agora sobra mais espaço. Use pausas: silêncio também é resposta.', chart: riff('3:7 3:5 4:7*1 3:5*1 3:7*1 2:5 3:7 3:5*1 4:7v*2 r*8 1:5 2:8 2:5*1 3:7*1 2:5*1 3:7 3:5 4:7*1 4:7v*2 r*8 4:7v*4', { bpm: 76, pos: 5, tone: 'crunch' }) },
        { t: 'play', title: 'Por cima da base', text: 'Escolha "Só tocar" e deixe a guitarra-guia fazer os acordes. Você toca por cima, só com a caixa. Quer mais tempo? Ligue o "Repetir".', chart: chordChart('Am | F | C | G', 'down4', { bpm: 76, repeat: 4, tone: 'clean' }) },
      ],
    },
    {
      id: 'show-arena', title: 'Show na arena', summary: 'Seu primeiro solo, em Lá menor', icon: 'arena', patch: 'banner', minutes: 12, show: true,
      steps: [
        { t: 'read', title: 'Quatro frases', text: ['O solo inteiro mora na caixa da casa 5. São quatro frases, com respiro entre elas.', 'Aprenda uma frase por vez. Solo bom respira como quem canta.'], focus: 'hand', marks: '4:7:3 3:5:1 3:7:3 2:5:1 2:8:4 1:5:1' },
        { t: 'play', title: 'Luz no fundo do estádio', text: 'Solo original do app. Deixe as notas longas cantarem.', chart: riff('4:7:3 3:5 3:7:3b*2 3:5 4:7:3 | 4:5 4:7:3v*3 r | 2:5 2:8 1:5*1 2:8 2:5 3:7:3 3:5 | 3:7:3b*1.5 3:5 4:7:3v*2', { bpm: 72, repeat: 2, pos: 5, tone: 'metal' }) },
      ],
    },
  ],
}

import { chordChart, riff } from '../../music/chart'
import type { Stage } from '../types'

export const arena: Stage = {
  id: 'arena', nome: 'Arena', publico: 'Vinte mil vozes no refrão', icon: 'arena', cor: '#ff8a2a',
  objetivo: 'Vencer a pestana e começar a solar.',
  lessons: [
    {
      id: 'mini-pestana', titulo: 'Meia pestana', resumo: 'Duas cordas hoje, seis depois', icon: 'ferrugem', patch: 'circulo', minutos: 9, ensina: ['Dm7'],
      steps: [
        { t: 'ler', titulo: 'Comece por duas cordas', texto: ['Pestana é um dedo só apertando várias cordas. Antes das seis, comece com duas: deite a ponta do indicador sobre a 1ª e a 2ª.', 'Vire o dedo um pouco de lado, onde ele é mais duro, e chegue perto do traste. Vamos treinar no meio do braço, nas casas 3, 5 e 7: ali a corda cede mais fácil do que perto da pestana.'], foco: 'mao', marcas: '2:3:1 1:3:1 2:5:1 1:5:1 2:7:1 1:7:1' },
        { t: 'tocar', titulo: 'Uma, outra, as duas', texto: 'Toque cada corda sozinha para conferir, depois as duas juntas. O dedo não se mexe.', chart: riff('2:5:1*1 1:5:1*1 2:5:1+1:5:1*2 2:7:1*1 1:7:1*1 2:7:1+1:7:1*2 2:5:1*1 1:5:1*1 2:5:1+1:5:1*2 2:3:1*1 1:3:1*1 2:3:1+1:3:1*2', { bpm: 72, repeat: 2, drums: 'lento', tone: 'crunch' }) },
        { t: 'tocar', titulo: 'Agora três', texto: 'O indicador deita até a 3ª corda. Descanse nas pausas: solte a mão de verdade.', chart: riff('3:5:1+2:5:1+1:5:1*2 r*2 3:7:1+2:7:1+1:7:1*2 r*2 3:5:1+2:5:1+1:5:1*2 r*2 3:3:1+2:3:1+1:3:1*4', { bpm: 72, repeat: 2, drums: 'lento', tone: 'crunch' }) },
        { t: 'acorde', acorde: 'Dm7', dicas: ['O indicador deita na casa 1, só na 1ª e na 2ª corda. O médio completa na 3ª.', 'Toque da 4ª corda para baixo.'] },
        { t: 'tocar', titulo: 'Dm7 na roda', texto: 'O indicador deita e levanta no tempo. Prepare o Dm7 durante o Am.', chart: chordChart('Dm7 | G | C | Am', 'baixo4', { bpm: 69, repeat: 3, tone: 'limpo' }) },
      ],
    },
    {
      id: 'pestana', titulo: 'A pestana', resumo: 'O chefão de todo iniciante', icon: 'cadeado', patch: 'escudo', minutos: 10, ensina: ['F'],
      steps: [
        { t: 'ler', titulo: 'O dedo que vira pestana', texto: ['O indicador deita sobre as seis cordas e faz o papel da pestana da guitarra. O resto da mão monta um E na frente dele.', 'Gire o indicador um pouco, para usar a lateral, que é mais dura. Puxe com o peso do braço em vez de esmagar com o polegar.'], dica: 'Ninguém acerta na primeira semana. Dois minutos por dia, e um dia sai.', acorde: 'F' },
        { t: 'acorde', acorde: 'F', dicas: ['Treine só o indicador primeiro. Depois acrescente os outros.', 'As cordas 5, 4 e 3 são apertadas pelos outros dedos. O indicador só precisa segurar a 6ª, a 2ª e a 1ª.'] },
        { t: 'troca', acordes: ['C', 'F'], segundos: 60, meta: 14, dica: 'Pouse o indicador primeiro. Os outros três chegam juntos.' },
      ],
    },
    {
      id: 'pestana-movel', titulo: 'Pestana que anda', resumo: 'F#m, Gm e Bm sem decorar nada novo', icon: 'van', patch: 'hexagono', minutos: 9, ensina: ['F#m', 'Gm', 'Bm'],
      steps: [
        { t: 'ler', titulo: 'Duas formas, todos os acordes', texto: ['A forma do Em com pestana anda pela 6ª corda: casa 2 é F#m, casa 3 é Gm.', 'A forma do Am com pestana anda pela 5ª corda: casa 2 é Bm, casa 3 é Cm.'], acorde: 'Bm' },
        { t: 'acorde', acorde: 'Bm', dicas: ['Monte um Am com médio, anelar e mínimo, ande duas casas e deite o indicador atrás.'] },
        { t: 'tocar', titulo: 'Balada de arena', texto: 'Isqueiros para cima.', chart: chordChart('Bm | G | D | A', 'classica', { bpm: 68, repeat: 3 }) },
      ],
    },
    {
      id: 'pentatonica', titulo: 'Pentatônica menor', resumo: 'Cinco notas, quase todos os solos de rock', icon: 'braco', patch: 'losango', minutos: 9,
      steps: [
        { t: 'ler', titulo: 'A caixa na casa 5', texto: ['Em Lá menor, a primeira caixa começa na casa 5. Indicador sempre na 5, e anelar ou mínimo na 7 ou 8.', 'Decore com os dedos, não com a cabeça. Suba e desça até a mão ir sozinha.'], foco: 'mao', marcas: '6:5:1 6:8:4 5:5:1 5:7:3 4:5:1 4:7:3 3:5:1 3:7:3 2:5:1 2:8:4 1:5:1 1:8:4' },
        { t: 'tocar', titulo: 'Sobe e desce', texto: 'Palheta alternada: baixo, cima, baixo, cima.', chart: riff('6:5 6:8 5:5 5:7:3 4:5 4:7:3 3:5 3:7:3 2:5 2:8 1:5 1:8 1:8 1:5 2:8 2:5 3:7:3 3:5 4:7:3 4:5 5:7:3 5:5 6:8 6:5', { bpm: 66, repeat: 2, pos: 5, tone: 'crunch', drums: 'lento' }) },
      ],
    },
    {
      id: 'frases', titulo: 'Frases na pentatônica', resumo: 'Da escala para a melodia', icon: 'fita', patch: 'palheta', minutos: 9,
      steps: [
        { t: 'ler', titulo: 'Escala é alfabeto', texto: ['Subir e descer a escala é recitar o alfabeto. Frase é dizer alguma coisa: poucas notas, um ritmo claro e uma pausa no fim.', 'Três truques servem para quase todo solo: repetir a frase, mudar só o final e terminar na tônica, a nota que dá nome ao tom. Em Lá menor ela está na 4ª corda, casa 7, e na 1ª corda, casa 5.'], foco: 'mao', marcas: '4:7:3 1:5:1' },
        { t: 'tocar', titulo: 'Pergunta e resposta', texto: 'As duas frases começam iguais. A primeira fica no ar, a segunda chega em casa.', chart: riff('3:5 3:7 2:5*1 3:7 3:5 3:7*1 3:5 3:7 2:5*1 3:7 3:5 4:7*1', { bpm: 66, repeat: 4, pos: 5, tone: 'crunch' }) },
        { t: 'tocar', titulo: 'A frase que sobe', texto: 'A mesma ideia sobe de corda em corda e depois desce para descansar no Lá.', chart: riff('4:5 4:7 3:5*1 4:7 3:5 3:7*1 3:5 3:7 2:5*1 3:7 2:5 2:8*1 1:5*1 2:8 2:5 3:7*1 3:5*1 4:7v*3 r*1', { bpm: 69, repeat: 2, pos: 5, tone: 'crunch' }) },
      ],
    },
    {
      id: 'bend', titulo: 'Bend e vibrato', resumo: 'Faça a guitarra cantar', icon: 'microfone', patch: 'circulo', minutos: 8,
      steps: [
        { t: 'ler', titulo: 'Empurre até a nota de cima', texto: ['No bend você empurra a corda com o anelar até a nota subir. Médio e indicador ajudam por trás.', 'Toque antes a nota de destino para saber onde chegar. Bend que não chega soa desafinado.', 'No vibrato, balance a corda num movimento pequeno e regular, girando o antebraço.'], foco: 'mao', marcas: '3:7:3' },
        { t: 'tocar', titulo: 'Chore, guitarra', texto: 'A nota alvo vem primeiro, depois o bend tem que alcançar a mesma altura.', chart: riff('3:9:4*1 3:7:3b*2 r*1 3:9:4*1 3:7:3b*2 3:5:1*1 4:7:3v*3 r*1', { bpm: 66, repeat: 3, pos: 5, tone: 'crunch', drums: 'lento' }) },
      ],
    },
    {
      id: 'improviso', titulo: 'Improvisar', resumo: 'O app pergunta e você responde', icon: 'estrela', patch: 'hexagono', minutos: 10,
      steps: [
        { t: 'ler', titulo: 'Inventar com poucas notas', texto: ['Improvisar é montar frases na hora com notas que você já sabe que combinam. Em Lá menor, tudo o que está na caixa da casa 5 combina.', 'O app toca uma frase e depois a pista fica vazia. O espaço é seu. Comece com uma nota só, repetida num ritmo bom, e vá abrindo.'], dica: 'Travou? Repita o que o app tocou e mude a última nota.', foco: 'mao', marcas: '4:5:1 4:7:3 3:5:1 3:7:3 2:5:1 2:8:4 1:5:1 1:8:4' },
        { t: 'tocar', titulo: 'Um meu, um seu', texto: 'Toque a frase junto com o app. No compasso vazio, invente a resposta com a bateria.', chart: riff('4:7 3:5 3:7*1 3:5 4:7 4:5*1 r*4 3:5 3:7 2:5*1 3:7 3:5 4:7*1 r*4 2:5 2:8 1:5*1 2:8 2:5 3:7*1 r*4 3:7 3:5 4:7*1 4:5*1 4:7*1 r*4 4:7v*4', { bpm: 72, pos: 5, tone: 'crunch' }) },
        { t: 'tocar', titulo: 'Dois meus, dois seus', texto: 'Agora sobra mais espaço. Use pausas: silêncio também é resposta.', chart: riff('3:7 3:5 4:7*1 3:5*1 3:7*1 2:5 3:7 3:5*1 4:7v*2 r*8 1:5 2:8 2:5*1 3:7*1 2:5*1 3:7 3:5 4:7*1 4:7v*2 r*8 4:7v*4', { bpm: 76, pos: 5, tone: 'crunch' }) },
        { t: 'tocar', titulo: 'Por cima da base', texto: 'Escolha "Só tocar" e deixe a guitarra-guia fazer os acordes. Você toca por cima, só com a caixa. Quer mais tempo? Ligue o "Repetir".', chart: chordChart('Am | F | C | G', 'baixo4', { bpm: 76, repeat: 4, tone: 'limpo' }) },
      ],
    },
    {
      id: 'show-arena', titulo: 'Show na arena', resumo: 'Seu primeiro solo, em Lá menor', icon: 'arena', patch: 'faixa', minutos: 12, show: true,
      steps: [
        { t: 'ler', titulo: 'Quatro frases', texto: ['O solo inteiro mora na caixa da casa 5. São quatro frases, com respiro entre elas.', 'Aprenda uma frase por vez. Solo bom respira como quem canta.'], foco: 'mao', marcas: '4:7:3 3:5:1 3:7:3 2:5:1 2:8:4 1:5:1' },
        { t: 'tocar', titulo: 'Luz no fundo do estádio', texto: 'Solo original do app. Deixe as notas longas cantarem.', chart: riff('4:7:3 3:5 3:7:3b*2 3:5 4:7:3 | 4:5 4:7:3v*3 r | 2:5 2:8 1:5*1 2:8 2:5 3:7:3 3:5 | 3:7:3b*1.5 3:5 4:7:3v*2', { bpm: 72, repeat: 2, pos: 5, tone: 'metal' }) },
      ],
    },
  ],
}

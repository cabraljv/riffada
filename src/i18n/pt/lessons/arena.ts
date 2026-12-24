import type { Texts } from '../..'

export const arena: Texts['lessons']['arena'] = {
  name: 'Arena', crowd: 'Vinte mil vozes no refrão',
  objective: 'Vencer a pestana e começar a solar.',
  lessons: {
    'mini-barre': {
      title: 'Meia pestana', summary: 'Duas cordas hoje, seis depois',
      steps: {
        read1: { title: 'Comece por duas cordas', text: ['Pestana é um dedo só apertando várias cordas. Antes das seis, comece com duas: deite a ponta do indicador sobre a 1ª e a 2ª.', 'Vire o dedo um pouco de lado, onde ele é mais duro, e chegue perto do traste. Vamos treinar no meio do braço, nas casas 3, 5 e 7: ali a corda cede mais fácil do que perto da pestana.'] },
        play1: { title: 'Uma, outra, as duas', text: 'Toque cada corda sozinha para conferir, depois as duas juntas. O dedo não se mexe.' },
        play2: { title: 'Agora três', text: 'O indicador deita até a 3ª corda. Descanse nas pausas: solte a mão de verdade.' },
        Dm7: { tips: ['O indicador deita na casa 1, só na 1ª e na 2ª corda. O médio completa na 3ª.', 'Toque da 4ª corda para baixo.'] },
        play3: { title: 'Dm7 na roda', text: 'O indicador deita e levanta no tempo. Prepare o Dm7 durante o Am.' },
      },
    },
    barre: {
      title: 'A pestana', summary: 'O chefão de todo iniciante',
      steps: {
        read1: { title: 'O dedo que vira pestana', text: ['O indicador deita sobre as seis cordas e faz o papel da pestana da guitarra. O resto da mão monta um E na frente dele.', 'Gire o indicador um pouco, para usar a lateral, que é mais dura. Puxe com o peso do braço em vez de esmagar com o polegar.'], tip: 'Ninguém acerta na primeira semana. Dois minutos por dia, e um dia sai.' },
        F: { tips: ['Treine só o indicador primeiro. Depois acrescente os outros.', 'As cordas 5, 4 e 3 são apertadas pelos outros dedos. O indicador só precisa segurar a 6ª, a 2ª e a 1ª.'] },
        'C>F': { tip: 'Pouse o indicador primeiro. Os outros três chegam juntos.' },
      },
    },
    'movable-barre': {
      title: 'Pestana que anda', summary: 'F#m, Gm e Bm sem decorar nada novo',
      steps: {
        read1: { title: 'Duas formas, todos os acordes', text: ['A forma do Em com pestana anda pela 6ª corda: casa 2 é F#m, casa 3 é Gm.', 'A forma do Am com pestana anda pela 5ª corda: casa 2 é Bm, casa 3 é Cm.'] },
        Bm: { tips: ['Monte um Am com médio, anelar e mínimo, ande duas casas e deite o indicador atrás.'] },
        play1: { title: 'Balada de arena', text: 'Isqueiros para cima.' },
      },
    },
    pentatonic: {
      title: 'Pentatônica menor', summary: 'Cinco notas, quase todos os solos de rock',
      steps: {
        read1: { title: 'A caixa na casa 5', text: ['Em Lá menor, a primeira caixa começa na casa 5. Indicador sempre na 5, e anelar ou mínimo na 7 ou 8.', 'Decore com os dedos, não com a cabeça. Suba e desça até a mão ir sozinha.'] },
        play1: { title: 'Sobe e desce', text: 'Palheta alternada: baixo, cima, baixo, cima.' },
      },
    },
    phrases: {
      title: 'Frases na pentatônica', summary: 'Da escala para a melodia',
      steps: {
        read1: { title: 'Escala é alfabeto', text: ['Subir e descer a escala é recitar o alfabeto. Frase é dizer alguma coisa: poucas notas, um ritmo claro e uma pausa no fim.', 'Três truques servem para quase todo solo: repetir a frase, mudar só o final e terminar na tônica, a nota que dá nome ao tom. Em Lá menor ela está na 4ª corda, casa 7, e na 1ª corda, casa 5.'] },
        play1: { title: 'Pergunta e resposta', text: 'As duas frases começam iguais. A primeira fica no ar, a segunda chega em casa.' },
        play2: { title: 'A frase que sobe', text: 'A mesma ideia sobe de corda em corda e depois desce para descansar no Lá.' },
      },
    },
    bend: {
      title: 'Bend e vibrato', summary: 'Faça a guitarra cantar',
      steps: {
        read1: { title: 'Empurre até a nota de cima', text: ['No bend você empurra a corda com o anelar até a nota subir. Médio e indicador ajudam por trás.', 'Toque antes a nota de destino para saber onde chegar. Bend que não chega soa desafinado.', 'No vibrato, balance a corda num movimento pequeno e regular, girando o antebraço.'] },
        play1: { title: 'Chore, guitarra', text: 'A nota alvo vem primeiro, depois o bend tem que alcançar a mesma altura.' },
      },
    },
    improv: {
      title: 'Improvisar', summary: 'O app pergunta e você responde',
      steps: {
        read1: { title: 'Inventar com poucas notas', text: ['Improvisar é montar frases na hora com notas que você já sabe que combinam. Em Lá menor, tudo o que está na caixa da casa 5 combina.', 'O app toca uma frase e depois a pista fica vazia. O espaço é seu. Comece com uma nota só, repetida num ritmo bom, e vá abrindo.'], tip: 'Travou? Repita o que o app tocou e mude a última nota.' },
        play1: { title: 'Um meu, um seu', text: 'Toque a frase junto com o app. No compasso vazio, invente a resposta com a bateria.' },
        play2: { title: 'Dois meus, dois seus', text: 'Agora sobra mais espaço. Use pausas: silêncio também é resposta.' },
        play3: { title: 'Por cima da base', text: 'Escolha "Só tocar" e deixe a guitarra-guia fazer os acordes. Você toca por cima, só com a caixa. Quer mais tempo? Ligue o "Repetir".' },
      },
    },
    'show-arena': {
      title: 'Show na arena', summary: 'Seu primeiro solo, em Lá menor',
      steps: {
        read1: { title: 'Quatro frases', text: ['O solo inteiro mora na caixa da casa 5. São quatro frases, com respiro entre elas.', 'Aprenda uma frase por vez. Solo bom respira como quem canta.'] },
        play1: { title: 'Luz no fundo do estádio', text: 'Solo original do app. Deixe as notas longas cantarem.' },
      },
    },
  },
}

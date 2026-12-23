import { chordChart } from '../../music/chart'
import type { Stage } from '../types'

export const bar: Stage = {
  id: 'bar', nome: 'Boteco', publico: 'Trinta pessoas e um cachorro', icon: 'bar', cor: '#ffc629',
  objetivo: 'Montar os primeiros acordes e trocar entre eles no tempo.',
  lessons: [
    {
      id: 'em', titulo: 'Mi menor', resumo: 'Dois dedos e já soa pesado', icon: 'caveira', patch: 'caixao', minutos: 6, ensina: ['Em'],
      steps: [
        { t: 'ler', titulo: 'O acorde do metal', texto: ['Mi menor usa só dois dedos e todas as seis cordas. É o acorde mais fácil da guitarra e o lar de metade do metal.', 'Médio e anelar ficam lado a lado na casa 2.'], acorde: 'Em' },
        { t: 'acorde', acorde: 'Em', dicas: ['Curve bem os dedos para não encostar na 3ª corda.', 'Toque corda por corda antes de bater em todas.'] },
        { t: 'tocar', titulo: 'Em no tempo', texto: 'Uma batida para baixo no começo de cada compasso. Deixe soar.', chart: chordChart('Em | Em | Em | Em', 'inteira', { bpm: 80, repeat: 2 }) },
      ],
    },
    {
      id: 'mi-maior', titulo: 'Mi maior', resumo: 'O Em com um dedo a mais', icon: 'raio', patch: 'circulo', minutos: 6, ensina: ['E'],
      steps: [
        { t: 'acorde', acorde: 'E', dicas: ['Monte o Em e acrescente o indicador na 3ª corda, casa 1.', 'Compare os dois: o menor soa sombrio, o maior soa aberto. A diferença é uma nota.'] },
        { t: 'quiz', pergunta: 'O que muda do Em para o E?', opcoes: ['A 3ª corda sobe da solta para a casa 1', 'Todos os dedos mudam de lugar', 'Você deixa de tocar a 6ª corda'], certa: 0, explica: 'Essa nota se chama terça. É ela que decide se um acorde é maior ou menor.', acorde: 'E' },
        { t: 'troca', acordes: ['Em', 'E'], segundos: 60, meta: 30, dica: 'Médio e anelar não saem do lugar. Só o indicador sobe e desce.' },
      ],
    },
    {
      id: 'am', titulo: 'Lá menor', resumo: 'A mesma forma, uma corda abaixo', icon: 'fita', patch: 'losango', minutos: 7, ensina: ['Am'],
      steps: [
        { t: 'acorde', acorde: 'Am', dicas: ['É a forma do E inteira, uma corda mais para o lado das finas.', 'A 6ª corda não toca. Encoste a ponta do anelar nela para ela ficar muda.'] },
        { t: 'troca', acordes: ['E', 'Am'], segundos: 60, meta: 24, dica: 'Os três dedos andam juntos, como um carimbo. Levante pouco.' },
        { t: 'tocar', titulo: 'E e Am na estrada', texto: 'Dois compassos de cada. Olhe o próximo acorde antes de ele chegar.', chart: chordChart('Am | Am | E | E', 'inteira', { bpm: 76, repeat: 3 }) },
      ],
    },
    {
      id: 'batida-baixo', titulo: 'Mão direita de pedra', resumo: 'Bater no tempo sem parar a mão', icon: 'bateria', patch: 'hexagono', minutos: 7,
      steps: [
        { t: 'ler', titulo: 'A mão direita é o baterista', texto: ['Se a mão esquerda errar, a direita continua. Todo mundo perdoa uma nota falha. Ninguém perdoa a música parar.', 'Conte em voz alta: um, dois, três, quatro. Bata para baixo em cada número.'], foco: 'captadores' },
        { t: 'tocar', titulo: 'Quatro para baixo', texto: 'Mantenha o braço balançando. A troca acontece no ar, entre uma batida e outra.', chart: chordChart('Em | Em | Am | Am', 'baixo4', { bpm: 72, repeat: 3 }) },
        { t: 'tocar', titulo: 'Oito para baixo, estilo punk', texto: 'Só para baixo, movimento curto. Braço cansou? Baixe a velocidade.', chart: chordChart('Em | Em | E | E', 'baixo8', { bpm: 70, repeat: 3, drums: 'punk' }) },
      ],
    },
    {
      id: 'la-maior', titulo: 'Lá maior', resumo: 'Três dedos espremidos na mesma casa', icon: 'pedal', patch: 'escudo', minutos: 7, ensina: ['A'],
      steps: [
        { t: 'acorde', acorde: 'A', dicas: ['Os três dedos cabem na casa 2 se você inclinar a mão um pouco.', 'O indicador fica mais longe do traste, e tudo bem. Aperte um tiquinho mais.'] },
        { t: 'troca', acordes: ['E', 'A'], segundos: 60, meta: 22, dica: 'Deslize o indicador pela 3ª e 4ª corda como guia, sem desgrudar do braço.' },
      ],
    },
    {
      id: 're-maior', titulo: 'Ré maior', resumo: 'O triângulo nas cordas finas', icon: 'estrela', patch: 'palheta', minutos: 7, ensina: ['D'],
      steps: [
        { t: 'acorde', acorde: 'D', dicas: ['Os dedos formam um triângulo. O anelar é a ponta, na casa 3.', 'Só quatro cordas tocam. Comece a batida na 4ª corda.'] },
        { t: 'troca', acordes: ['A', 'D'], segundos: 60, meta: 22, dica: 'Pense no desenho inteiro antes de mover. Os dedos pousam juntos.' },
        { t: 'tocar', titulo: 'Três acordes e a verdade', texto: 'A, D e E sustentam o rock inteiro dos anos 50 até hoje.', chart: chordChart('A | D | E | A', 'baixo4', { bpm: 72, repeat: 3 }) },
      ],
    },
    {
      id: 'show-bar', titulo: 'Show no boteco', resumo: 'Uma música inteira com A, D, E e Em', icon: 'bar', patch: 'faixa', minutos: 10, show: true,
      steps: [
        { t: 'ler', titulo: 'O repertório da noite', texto: ['Verso com Em e A, refrão com A, D e E. Nada que você não tenha treinado.', 'Se perder um acorde, abafe as cordas e entre no próximo compasso. É o que qualquer banda faz.'], acorde: 'A' },
        { t: 'tocar', titulo: 'Conta no prego', texto: 'Verso, refrão, verso, refrão. Não pare a mão direita.', chart: chordChart('Em | Em | A | A | Em | Em | A | A | A | D | E | E | A | D | E | A', 'baixo4', { bpm: 88, repeat: 2 }) },
      ],
    },
  ],
}

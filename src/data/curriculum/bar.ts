import { chordChart } from '../../music/chart'
import type { Stage } from '../types'

export const bar: Stage = {
  id: 'bar', name: 'Boteco', crowd: 'Trinta pessoas e um cachorro', icon: 'bar', color: '#ffc629',
  objective: 'Montar os primeiros acordes e trocar entre eles no tempo.',
  lessons: [
    {
      id: 'em', title: 'Mi menor', summary: 'Dois dedos e já soa pesado', icon: 'skull', patch: 'coffin', minutes: 6, teaches: ['Em'],
      steps: [
        { t: 'read', title: 'O acorde do metal', text: ['Mi menor usa só dois dedos e todas as seis cordas. É o acorde mais fácil da guitarra e o lar de metade do metal.', 'Médio e anelar ficam lado a lado na casa 2.'], chord: 'Em' },
        { t: 'chord', chord: 'Em', tips: ['Curve bem os dedos para não encostar na 3ª corda.', 'Toque corda por corda antes de bater em todas.'] },
        { t: 'play', title: 'Em no tempo', text: 'Uma batida para baixo no começo de cada compasso. Deixe soar.', chart: chordChart('Em | Em | Em | Em', 'whole', { bpm: 80, repeat: 2 }) },
      ],
    },
    {
      id: 'e-major', title: 'Mi maior', summary: 'O Em com um dedo a mais', icon: 'bolt', patch: 'circle', minutes: 6, teaches: ['E'],
      steps: [
        { t: 'chord', chord: 'E', tips: ['Monte o Em e acrescente o indicador na 3ª corda, casa 1.', 'Compare os dois: o menor soa sombrio, o maior soa aberto. A diferença é uma nota.'] },
        { t: 'quiz', question: 'O que muda do Em para o E?', options: ['A 3ª corda sobe da solta para a casa 1', 'Todos os dedos mudam de lugar', 'Você deixa de tocar a 6ª corda'], answer: 0, explain: 'Essa nota se chama terça. É ela que decide se um acorde é maior ou menor.', chord: 'E' },
        { t: 'change', chords: ['Em', 'E'], seconds: 60, goal: 30, tip: 'Médio e anelar não saem do lugar. Só o indicador sobe e desce.' },
      ],
    },
    {
      id: 'am', title: 'Lá menor', summary: 'A mesma forma, uma corda abaixo', icon: 'tape', patch: 'diamond', minutes: 7, teaches: ['Am'],
      steps: [
        { t: 'chord', chord: 'Am', tips: ['É a forma do E inteira, uma corda mais para o lado das finas.', 'A 6ª corda não toca. Encoste a ponta do anelar nela para ela ficar muda.'] },
        { t: 'change', chords: ['E', 'Am'], seconds: 60, goal: 24, tip: 'Os três dedos andam juntos, como um carimbo. Levante pouco.' },
        { t: 'play', title: 'E e Am na estrada', text: 'Dois compassos de cada. Olhe o próximo acorde antes de ele chegar.', chart: chordChart('Am | Am | E | E', 'whole', { bpm: 76, repeat: 3 }) },
      ],
    },
    {
      id: 'downstrokes', title: 'Mão direita de pedra', summary: 'Bater no tempo sem parar a mão', icon: 'drums', patch: 'hexagon', minutes: 7,
      steps: [
        { t: 'read', title: 'A mão direita é o baterista', text: ['Se a mão esquerda errar, a direita continua. Todo mundo perdoa uma nota falha. Ninguém perdoa a música parar.', 'Conte em voz alta: um, dois, três, quatro. Bata para baixo em cada número.'], focus: 'pickups' },
        { t: 'play', title: 'Quatro para baixo', text: 'Mantenha o braço balançando. A troca acontece no ar, entre uma batida e outra.', chart: chordChart('Em | Em | Am | Am', 'down4', { bpm: 72, repeat: 3 }) },
        { t: 'play', title: 'Oito para baixo, estilo punk', text: 'Só para baixo, movimento curto. Braço cansou? Baixe a velocidade.', chart: chordChart('Em | Em | E | E', 'down8', { bpm: 70, repeat: 3, drums: 'punk' }) },
      ],
    },
    {
      id: 'a-major', title: 'Lá maior', summary: 'Três dedos espremidos na mesma casa', icon: 'pedal', patch: 'shield', minutes: 7, teaches: ['A'],
      steps: [
        { t: 'chord', chord: 'A', tips: ['Os três dedos cabem na casa 2 se você inclinar a mão um pouco.', 'O indicador fica mais longe do traste, e tudo bem. Aperte um tiquinho mais.'] },
        { t: 'change', chords: ['E', 'A'], seconds: 60, goal: 22, tip: 'Deslize o indicador pela 3ª e 4ª corda como guia, sem desgrudar do braço.' },
      ],
    },
    {
      id: 'd-major', title: 'Ré maior', summary: 'O triângulo nas cordas finas', icon: 'star', patch: 'pick', minutes: 7, teaches: ['D'],
      steps: [
        { t: 'chord', chord: 'D', tips: ['Os dedos formam um triângulo. O anelar é a ponta, na casa 3.', 'Só quatro cordas tocam. Comece a batida na 4ª corda.'] },
        { t: 'change', chords: ['A', 'D'], seconds: 60, goal: 22, tip: 'Pense no desenho inteiro antes de mover. Os dedos pousam juntos.' },
        { t: 'play', title: 'Três acordes e a verdade', text: 'A, D e E sustentam o rock inteiro dos anos 50 até hoje.', chart: chordChart('A | D | E | A', 'down4', { bpm: 72, repeat: 3 }) },
      ],
    },
    {
      id: 'eyes-off', title: 'Trocar sem olhar', summary: 'O dedo-guia e o acorde montado no ar', icon: 'bolt', patch: 'diamond', minutes: 8,
      steps: [
        { t: 'read', title: 'A mão aprende o caminho', text: ['Quem olha para a mão chega atrasado, porque o olho espera o dedo pousar. Procure um dedo-guia: o que continua na mesma corda de um acorde para o outro.', 'De A para D, o anelar fica na 2ª corda e só anda uma casa. De D para E, o indicador fica na 3ª corda e só volta uma casa. O resto da mão se arruma em volta dele.'], tip: 'Monte o desenho no ar, a um dedo de distância das cordas, e pouse tudo junto.', chord: 'D' },
        { t: 'change', chords: ['D', 'E'], seconds: 60, goal: 20, tip: 'Na primeira metade, olhe a mão. Na segunda, olhe só para a tela e confie no indicador, que não sai da 3ª corda.' },
        { t: 'play', title: 'Olhos na pista', text: 'Leia o acorde que vem vindo, não a sua mão. Se errar, siga em frente.', chart: chordChart('A | A | D | D | E | D | A | A', 'down4', { bpm: 72, repeat: 2 }) },
      ],
    },
    {
      id: 'read-chord-sheet', title: 'Ler uma cifra', summary: 'O que está escrito e o que você completa', icon: 'microphone', patch: 'circle', minutes: 8,
      steps: [
        { t: 'read', title: 'O acorde mora em cima da sílaba', text: ['Na cifra, o nome do acorde fica em cima da sílaba em que ele entra. Cantou a sílaba, trocou o acorde. A batida não vem escrita: essa você tira ouvindo.', 'Letra sozinha é maior: A. Com m é menor: Am. O resto é tempero: em A7 ou A4, o A simples resolve enquanto você não aprende o outro.'], tip: 'Os nomes entre colchetes, como Intro e Refrão, são as partes. Muitas músicas usam os mesmos acordes em várias delas.', chord: 'A' },
        { t: 'quiz', question: 'A cifra pede D/F#, que você ainda não conhece. O que tocar no lugar?', options: ['F#', 'D', 'Dm'], answer: 1, explain: 'O acorde é o que vem antes da barra. Depois da barra vem só a nota mais grave, e quem costuma cuidar dela é o baixo.', chord: 'D' },
        { t: 'play', title: 'Dois no mesmo compasso', text: 'Quando dois acordes aparecem bem juntos na cifra, cada um costuma ganhar metade do compasso: duas batidas.', chart: chordChart('A | D A | E | A E | A | D A | E | A', 'down4', { bpm: 66, repeat: 2 }) },
      ],
    },
    {
      id: 'show-bar', title: 'Show no boteco', summary: 'Uma música inteira com A, D, E e Em', icon: 'bar', patch: 'banner', minutes: 10, show: true,
      steps: [
        { t: 'read', title: 'O repertório da noite', text: ['Verso com Em e A, refrão com A, D e E. Nada que você não tenha treinado.', 'Se perder um acorde, abafe as cordas e entre no próximo compasso. É o que qualquer banda faz.'], chord: 'A' },
        { t: 'play', title: 'Conta no prego', text: 'Verso, refrão, verso, refrão. Não pare a mão direita.', chart: chordChart('Em | Em | A | A | Em | Em | A | A | A | D | E | E | A | D | E | A', 'down4', { bpm: 88, repeat: 2 }) },
      ],
    },
  ],
}

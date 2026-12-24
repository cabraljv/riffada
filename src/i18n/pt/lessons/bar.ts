import type { Texts } from '../..'

export const bar: Texts['lessons']['bar'] = {
  name: 'Boteco', crowd: 'Trinta pessoas e um cachorro',
  objective: 'Montar os primeiros acordes e trocar entre eles no tempo.',
  lessons: {
    em: {
      title: 'Mi menor', summary: 'Dois dedos e já soa pesado',
      steps: {
        read1: { title: 'O acorde do metal', text: ['Mi menor usa só dois dedos e todas as seis cordas. É o acorde mais fácil da guitarra e o lar de metade do metal.', 'Médio e anelar ficam lado a lado na casa 2.'] },
        Em: { tips: ['Curve bem os dedos para não encostar na 3ª corda.', 'Toque corda por corda antes de bater em todas.'] },
        play1: { title: 'Em no tempo', text: 'Uma batida para baixo no começo de cada compasso. Deixe soar.' },
      },
    },
    'e-major': {
      title: 'Mi maior', summary: 'O Em com um dedo a mais',
      steps: {
        E: { tips: ['Monte o Em e acrescente o indicador na 3ª corda, casa 1.', 'Compare os dois: o menor soa sombrio, o maior soa aberto. A diferença é uma nota.'] },
        quiz1: { question: 'O que muda do Em para o E?', options: ['A 3ª corda sobe da solta para a casa 1', 'Todos os dedos mudam de lugar', 'Você deixa de tocar a 6ª corda'], explain: 'Essa nota se chama terça. É ela que decide se um acorde é maior ou menor.' },
        'Em>E': { tip: 'Médio e anelar não saem do lugar. Só o indicador sobe e desce.' },
      },
    },
    am: {
      title: 'Lá menor', summary: 'A mesma forma, uma corda abaixo',
      steps: {
        Am: { tips: ['É a forma do E inteira, uma corda mais para o lado das finas.', 'A 6ª corda não toca. Encoste a ponta do anelar nela para ela ficar muda.'] },
        'E>Am': { tip: 'Os três dedos andam juntos, como um carimbo. Levante pouco.' },
        play1: { title: 'E e Am na estrada', text: 'Dois compassos de cada. Olhe o próximo acorde antes de ele chegar.' },
      },
    },
    downstrokes: {
      title: 'Mão direita de pedra', summary: 'Bater no tempo sem parar a mão',
      steps: {
        read1: { title: 'A mão direita é o baterista', text: ['Se a mão esquerda errar, a direita continua. Todo mundo perdoa uma nota falha. Ninguém perdoa a música parar.', 'Conte em voz alta: um, dois, três, quatro. Bata para baixo em cada número.'] },
        play1: { title: 'Quatro para baixo', text: 'Mantenha o braço balançando. A troca acontece no ar, entre uma batida e outra.' },
        play2: { title: 'Oito para baixo, estilo punk', text: 'Só para baixo, movimento curto. Braço cansou? Baixe a velocidade.' },
      },
    },
    'a-major': {
      title: 'Lá maior', summary: 'Três dedos espremidos na mesma casa',
      steps: {
        A: { tips: ['Os três dedos cabem na casa 2 se você inclinar a mão um pouco.', 'O indicador fica mais longe do traste, e tudo bem. Aperte um tiquinho mais.'] },
        'E>A': { tip: 'Deslize o indicador pela 3ª e 4ª corda como guia, sem desgrudar do braço.' },
      },
    },
    'd-major': {
      title: 'Ré maior', summary: 'O triângulo nas cordas finas',
      steps: {
        D: { tips: ['Os dedos formam um triângulo. O anelar é a ponta, na casa 3.', 'Só quatro cordas tocam. Comece a batida na 4ª corda.'] },
        'A>D': { tip: 'Pense no desenho inteiro antes de mover. Os dedos pousam juntos.' },
        play1: { title: 'Três acordes e a verdade', text: 'A, D e E sustentam o rock inteiro dos anos 50 até hoje.' },
      },
    },
    'eyes-off': {
      title: 'Trocar sem olhar', summary: 'O dedo-guia e o acorde montado no ar',
      steps: {
        read1: { title: 'A mão aprende o caminho', text: ['Quem olha para a mão chega atrasado, porque o olho espera o dedo pousar. Procure um dedo-guia: o que continua na mesma corda de um acorde para o outro.', 'De A para D, o anelar fica na 2ª corda e só anda uma casa. De D para E, o indicador fica na 3ª corda e só volta uma casa. O resto da mão se arruma em volta dele.'], tip: 'Monte o desenho no ar, a um dedo de distância das cordas, e pouse tudo junto.' },
        'D>E': { tip: 'Na primeira metade, olhe a mão. Na segunda, olhe só para a tela e confie no indicador, que não sai da 3ª corda.' },
        play1: { title: 'Olhos na pista', text: 'Leia o acorde que vem vindo, não a sua mão. Se errar, siga em frente.' },
      },
    },
    'read-chord-sheet': {
      title: 'Ler uma cifra', summary: 'O que está escrito e o que você completa',
      steps: {
        read1: { title: 'O acorde mora em cima da sílaba', text: ['Na cifra, o nome do acorde fica em cima da sílaba em que ele entra. Cantou a sílaba, trocou o acorde. A batida não vem escrita: essa você tira ouvindo.', 'Letra sozinha é maior: A. Com m é menor: Am. O resto é tempero: em A7 ou A4, o A simples resolve enquanto você não aprende o outro.'], tip: 'Os nomes entre colchetes, como Intro e Refrão, são as partes. Muitas músicas usam os mesmos acordes em várias delas.' },
        quiz1: { question: 'A cifra pede D/F#, que você ainda não conhece. O que tocar no lugar?', options: ['F#', 'D', 'Dm'], explain: 'O acorde é o que vem antes da barra. Depois da barra vem só a nota mais grave, e quem costuma cuidar dela é o baixo.' },
        play1: { title: 'Dois no mesmo compasso', text: 'Quando dois acordes aparecem bem juntos na cifra, cada um costuma ganhar metade do compasso: duas batidas.' },
      },
    },
    'show-bar': {
      title: 'Show no boteco', summary: 'Uma música inteira com A, D, E e Em',
      steps: {
        read1: { title: 'O repertório da noite', text: ['Verso com Em e A, refrão com A, D e E. Nada que você não tenha treinado.', 'Se perder um acorde, abafe as cordas e entre no próximo compasso. É o que qualquer banda faz.'] },
        play1: { title: 'Conta no prego', text: 'Verso, refrão, verso, refrão. Não pare a mão direita.' },
      },
    },
  },
}

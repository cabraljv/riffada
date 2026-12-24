import type { Texts } from '../..'

export const garage: Texts['lessons']['garage'] = {
  name: 'Garagem', crowd: 'Seus vizinhos',
  objective: 'Conhecer a guitarra, afinar e tirar as primeiras notas limpas.',
  lessons: {
    'meet-guitar': {
      title: 'Conheça a guitarra', summary: 'O nome e a função de cada parte',
      steps: {
        quiz1: { question: 'Você quer um som mais cheio e grave para a base. Qual captador escolhe?', options: ['O de perto do braço', 'O de perto da ponte', 'Tanto faz, soam iguais'], explain: 'Perto do braço a corda balança mais, e o som sai cheio. Perto da ponte ele é mais agudo e cortante, ótimo para riffs pesados.' },
        quiz2: { question: 'O que são as casas?', options: ['Os espaços entre os trastes', 'As barrinhas de metal', 'Os botões do corpo'], explain: 'As barrinhas de metal são os trastes. A casa é o espaço entre um traste e outro, onde o dedo aperta.' },
      },
    },
    tune: {
      title: 'Afine antes de tocar', summary: 'E, A, D, G, B, E: toda vez, sem exceção',
      steps: {
        read1: { title: 'Guitarra desafinada engana', text: ['Se a guitarra está desafinada, o acorde certo soa errado e você acha que o problema é a sua mão.', 'Da corda mais grossa para a mais fina, as notas são Mi, Lá, Ré, Sol, Si, Mi. Em cifra: E, A, D, G, B, E.'], tip: 'Suba a nota até chegar no ponto. Se passou, desça bastante e suba de novo: assim a corda não afrouxa depois.' },
        quiz1: { question: 'A 6ª corda é qual?', options: ['A mais grossa, em cima quando você toca', 'A mais fina, embaixo quando você toca'], explain: 'A contagem começa na mais fina. A 1ª corda é o Mi agudo e a 6ª é o Mi grave.' },
      },
    },
    posture: {
      title: 'Postura e palheta', summary: 'Como segurar tudo sem travar o pulso',
      steps: {
        read1: { title: 'Sentado, sem se torcer', text: ['Apoie a guitarra na perna direita e deixe o braço dela um pouco para cima. As costas ficam retas.', 'Não deite a guitarra para enxergar as casas. No começo dá vontade, mas isso dobra o pulso da mão esquerda.'], tip: 'É canhoto? Troque os lados, e ligue o modo canhoto na página Colete para o 3D virar junto.' },
        read2: { title: 'A palheta', text: ['Feche a mão direita sem apertar. Coloque a palheta sobre a lateral do indicador e deite o polegar por cima. Só a pontinha aparece.', 'O movimento vem do pulso, não do cotovelo. Pense em sacudir água da mão.'] },
        read3: { title: 'A mão esquerda', text: ['O polegar fica atrás do braço, mais ou menos na direção do dedo médio. Os dedos chegam às cordas curvados, apertando com a ponta.', 'Aperte logo atrás do traste, no lado mais perto do corpo da guitarra. Ali a nota sai limpa com menos força.'], tip: 'Unha curta na mão esquerda. Unha comprida não deixa a ponta do dedo chegar na corda.' },
        play1: { title: 'Palheta para baixo na 6ª corda', text: 'Uma palhetada por batida, sem apertar nada. Só acompanhe a bateria.' },
      },
    },
    'fretboard-map': {
      title: 'O mapa do braço', summary: 'Casas, cordas e como ler tablatura',
      steps: {
        read1: { title: 'Como ler tablatura', text: ['A tablatura tem seis linhas, uma por corda. A linha de baixo é a corda mais grossa, a de cima é a mais fina.', 'O número diz a casa. Zero é corda solta. Números empilhados são tocados juntos.'], tip: 'Neste app o 3D fica na mesma posição da tablatura: corda grossa embaixo, pestana à esquerda.' },
      },
    },
    spider: {
      title: 'A aranha', summary: 'O exercício que acorda os quatro dedos',
      steps: {
        read1: { title: 'Um dedo por casa', text: ['Indicador na casa 1, médio na 2, anelar na 3, mínimo na 4. Uma nota por batida, da corda mais grossa à mais fina.', 'Deixe cada dedo apertado até o próximo chegar. O mínimo vai reclamar. É normal, ele nunca trabalhou na vida.'], tip: 'Se o ombro subir ou a mão doer, pare e sacuda os braços. Dor não é treino.' },
        play1: { title: 'Aranha lenta', text: 'Olhe o dedo que vem em seguida. Toda nota tem que soar até a próxima.' },
      },
    },
    'read-tab': {
      title: 'Ler tablatura tocando', summary: 'Dos números para a primeira melodia',
      steps: {
        read1: { title: 'Onde, mas não quando', text: ['A tablatura diz onde apertar, mas quase nunca diz o ritmo. Ouça a música antes: os números mostram o lugar, o ouvido mostra a hora.', 'Letras entre os números são técnicas: h e p são ligados, b é bend, a barra / é slide e PM pede para abafar com a palma. Cada uma tem sua lição na turnê.'], tip: 'Leia da esquerda para a direita, um pedaço curto por vez. Decore quatro notas, toque, e só então pegue as próximas.' },
        quiz1: { question: 'Há um 3 na segunda linha, contando de baixo para cima. O que você toca?', options: ['A 2ª corda na casa 3', 'A 5ª corda na casa 3', 'A 3ª corda na casa 2'], explain: 'A linha de baixo é a 6ª corda, a mais grossa. A segunda de baixo para cima é a 5ª, e o número é a casa.' },
        play1: { title: 'Frère Jacques', text: 'Canção francesa antiga. Cada pedacinho aparece duas vezes, então dá para corrigir na segunda.' },
      },
    },
    metronome: {
      title: 'Tocar com o clique', summary: 'Fazer amizade com o metrônomo',
      steps: {
        read1: { title: 'O clique some quando você acerta', text: ['O metrônomo dá um clique por batida. A velocidade se mede em bpm, batidas por minuto: a 60 bpm vem uma por segundo.', 'Se a sua nota cai junto, ela cobre o clique e ele some. Se você ouve os dois separados, está adiantando ou atrasando.'], tip: 'Bata o pé junto. O pé segura o tempo enquanto a cabeça cuida das casas.' },
        play1: { title: 'Uma por clique', text: 'Aqui não tem bateria, só o clique. Tente fazer ele sumir.' },
        play2: { title: 'Duas por clique', text: 'Palheta para baixo no clique e para cima no meio do caminho. As duas com o mesmo tamanho.' },
        play3: { title: 'O silêncio também conta', text: 'Nos buracos, encoste a mão nas cordas e continue contando. Voltar na hora certa é o desafio.' },
      },
    },
    'mute-strings': {
      title: 'Calar as outras cordas', summary: 'Metade do som limpo é silêncio',
      steps: {
        read1: { title: 'As duas mãos fazem silêncio', text: ['Com distorção, uma corda solta esquecida vira zumbido. Tocar limpo é acertar a nota e calar o resto.', 'A palma da mão direita descansa nas cordas mais grossas que a sua. O indicador da esquerda encosta de leve nas mais finas. Encostar não é apertar: a corda fica muda, sem fazer nota.'], tip: 'Teste com o volume alto e sem tocar nada. Se a guitarra ronca, falta mão nas cordas.' },
        play1: { title: 'Nota e silêncio', text: 'Toque num tempo e cale no outro: alivie o dedo sem tirar da corda, e a nota para na hora.' },
        play2: { title: 'Pulando cordas', text: 'Quando a nota nova entra, a antiga já tem que estar calada. Vá devagar e escute as sobras.' },
      },
    },
    'how-to-practice': {
      title: 'Como treinar', summary: 'Quinze minutos por dia vencem três horas no domingo',
      steps: {
        read1: { title: 'Pouco e todo dia', text: ['Seus dedos aprendem enquanto você dorme. Quinze minutos por dia rendem mais do que uma maratona no fim de semana.', 'Monte a sessão assim: 2 minutos de aquecimento, 5 de troca de acordes, 3 de batida e 5 de música. A página Treino já monta isso para você.'], tip: 'Deixe a guitarra no suporte, à vista. Guitarra na capa não é tocada.' },
        read2: { title: 'Lento e certo, depois rápido', text: ['Se você erra três vezes no mesmo lugar, está rápido demais. Baixe a velocidade até sair limpo.', 'Acertou três vezes seguidas? Suba 5 batidas por minuto. Travou? Volte. É assim que se chega em velocidade de metal.'] },
        read3: { title: 'Isole o que trava', text: ['Não repita a música inteira por causa de uma troca. Pegue só os dois acordes que travam e treine um minuto deles.', 'Depois devolva para a música.'] },
        quiz1: { question: 'O riff sai limpo a 70, mas embola a 90. O que fazer?', options: ['Insistir a 90 até sair', 'Voltar para 75 e subir de 5 em 5', 'Pular para outro riff'], explain: 'Repetir embolado ensina a mão a embolar. Suba aos poucos, sempre limpo.' },
      },
    },
    'show-garage': {
      title: 'Show na garagem', summary: 'Seu primeiro riff, com bateria e distorção',
      steps: {
        read1: { title: 'Riff de uma corda só', text: ['Tudo acontece na 6ª corda: solta, casa 3, casa 5 e casa 2. Use o anelar na casa 3 e o mínimo na casa 5.', 'Primeiro toque sem pressa. Depois a bateria entra e você segue.'] },
        play1: { title: 'Portão aberto', text: 'Riff original do app. Ouça uma volta e entre junto.' },
      },
    },
  },
}

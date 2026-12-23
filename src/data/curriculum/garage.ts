import { riff } from '../../music/chart'
import type { Stage } from '../types'

export const garage: Stage = {
  id: 'garage', name: 'Garagem', crowd: 'Seus vizinhos', icon: 'garage', color: '#2cc5a5',
  objective: 'Conhecer a guitarra, afinar e tirar as primeiras notas limpas.',
  lessons: [
    {
      id: 'meet-guitar', title: 'Conheça a guitarra', summary: 'O nome e a função de cada parte', icon: 'guitar', patch: 'shield', minutes: 4,
      steps: [
        { t: 'parts' },
        { t: 'quiz', question: 'Você quer um som mais cheio e grave para a base. Qual captador escolhe?', options: ['O de perto do braço', 'O de perto da ponte', 'Tanto faz, soam iguais'], answer: 0, explain: 'Perto do braço a corda balança mais, e o som sai cheio. Perto da ponte ele é mais agudo e cortante, ótimo para riffs pesados.' },
        { t: 'quiz', question: 'O que são as casas?', options: ['Os espaços entre os trastes', 'As barrinhas de metal', 'Os botões do corpo'], answer: 0, explain: 'As barrinhas de metal são os trastes. A casa é o espaço entre um traste e outro, onde o dedo aperta.' },
      ],
    },
    {
      id: 'tune', title: 'Afine antes de tocar', summary: 'E, A, D, G, B, E: toda vez, sem exceção', icon: 'tuner', patch: 'circle', minutes: 5,
      steps: [
        { t: 'read', title: 'Guitarra desafinada engana', text: ['Se a guitarra está desafinada, o acorde certo soa errado e você acha que o problema é a sua mão.', 'Da corda mais grossa para a mais fina, as notas são Mi, Lá, Ré, Sol, Si, Mi. Em cifra: E, A, D, G, B, E.'], tip: 'Suba a nota até chegar no ponto. Se passou, desça bastante e suba de novo: assim a corda não afrouxa depois.', focus: 'head' },
        { t: 'tune' },
        { t: 'quiz', question: 'A 6ª corda é qual?', options: ['A mais grossa, em cima quando você toca', 'A mais fina, embaixo quando você toca'], answer: 0, explain: 'A contagem começa na mais fina. A 1ª corda é o Mi agudo e a 6ª é o Mi grave.' },
      ],
    },
    {
      id: 'posture', title: 'Postura e palheta', summary: 'Como segurar tudo sem travar o pulso', icon: 'pick', patch: 'pick', minutes: 6,
      steps: [
        { t: 'read', title: 'Sentado, sem se torcer', text: ['Apoie a guitarra na perna direita e deixe o braço dela um pouco para cima. As costas ficam retas.', 'Não deite a guitarra para enxergar as casas. No começo dá vontade, mas isso dobra o pulso da mão esquerda.'], tip: 'É canhoto? Troque os lados, e ligue o modo canhoto na página Colete para o 3D virar junto.', focus: 'eyes' },
        { t: 'read', title: 'A palheta', text: ['Feche a mão direita sem apertar. Coloque a palheta sobre a lateral do indicador e deite o polegar por cima. Só a pontinha aparece.', 'O movimento vem do pulso, não do cotovelo. Pense em sacudir água da mão.'], focus: 'pickups' },
        { t: 'read', title: 'A mão esquerda', text: ['O polegar fica atrás do braço, mais ou menos na direção do dedo médio. Os dedos chegam às cordas curvados, apertando com a ponta.', 'Aperte logo atrás do traste, no lado mais perto do corpo da guitarra. Ali a nota sai limpa com menos força.'], tip: 'Unha curta na mão esquerda. Unha comprida não deixa a ponta do dedo chegar na corda.', focus: 'hand', marks: '5:3:3' },
        { t: 'play', title: 'Palheta para baixo na 6ª corda', text: 'Uma palhetada por batida, sem apertar nada. Só acompanhe a bateria.', chart: riff('6:0*1 6:0*1 6:0*1 6:0*1', { bpm: 70, repeat: 4, drums: 'slow', tone: 'crunch' }) },
      ],
    },
    {
      id: 'fretboard-map', title: 'O mapa do braço', summary: 'Casas, cordas e como ler tablatura', icon: 'neck', patch: 'diamond', minutes: 6,
      steps: [
        { t: 'hand' },
        { t: 'read', title: 'Como ler tablatura', text: ['A tablatura tem seis linhas, uma por corda. A linha de baixo é a corda mais grossa, a de cima é a mais fina.', 'O número diz a casa. Zero é corda solta. Números empilhados são tocados juntos.'], tip: 'Neste app o 3D fica na mesma posição da tablatura: corda grossa embaixo, pestana à esquerda.', focus: 'hand', marks: '6:3:3 5:2:2 1:3:4' },
        { t: 'find', targets: [{ string: 0, fret: 3 }, { string: 1, fret: 2 }, { string: 4, fret: 1 }, { string: 2, fret: 2 }, { string: 5, fret: 3 }] },
      ],
    },
    {
      id: 'spider', title: 'A aranha', summary: 'O exercício que acorda os quatro dedos', icon: 'spider', patch: 'hexagon', minutes: 8,
      steps: [
        { t: 'read', title: 'Um dedo por casa', text: ['Indicador na casa 1, médio na 2, anelar na 3, mínimo na 4. Uma nota por batida, da corda mais grossa à mais fina.', 'Deixe cada dedo apertado até o próximo chegar. O mínimo vai reclamar. É normal, ele nunca trabalhou na vida.'], tip: 'Se o ombro subir ou a mão doer, pare e sacuda os braços. Dor não é treino.', focus: 'hand', marks: '6:1:1 6:2:2 6:3:3 6:4:4' },
        { t: 'play', title: 'Aranha lenta', text: 'Olhe o dedo que vem em seguida. Toda nota tem que soar até a próxima.', chart: riff('6:1*1 6:2*1 6:3*1 6:4*1 5:1*1 5:2*1 5:3*1 5:4*1 4:1*1 4:2*1 4:3*1 4:4*1 3:1*1 3:2*1 3:3*1 3:4*1 2:1*1 2:2*1 2:3*1 2:4*1 1:1*1 1:2*1 1:3*1 1:4*1', { bpm: 60, drums: 'slow', tone: 'clean' }) },
      ],
    },
    {
      id: 'read-tab', title: 'Ler tablatura tocando', summary: 'Dos números para a primeira melodia', icon: 'tape', patch: 'shield', minutes: 8,
      steps: [
        { t: 'read', title: 'Onde, mas não quando', text: ['A tablatura diz onde apertar, mas quase nunca diz o ritmo. Ouça a música antes: os números mostram o lugar, o ouvido mostra a hora.', 'Letras entre os números são técnicas: h e p são ligados, b é bend, a barra / é slide e PM pede para abafar com a palma. Cada uma tem sua lição na turnê.'], tip: 'Leia da esquerda para a direita, um pedaço curto por vez. Decore quatro notas, toque, e só então pegue as próximas.', focus: 'hand', marks: '5:3:3 4:2:2 4:3:3' },
        { t: 'quiz', question: 'Há um 3 na segunda linha, contando de baixo para cima. O que você toca?', options: ['A 2ª corda na casa 3', 'A 5ª corda na casa 3', 'A 3ª corda na casa 2'], answer: 1, explain: 'A linha de baixo é a 6ª corda, a mais grossa. A segunda de baixo para cima é a 5ª, e o número é a casa.' },
        { t: 'play', title: 'Frère Jacques', text: 'Canção francesa antiga. Cada pedacinho aparece duas vezes, então dá para corrigir na segunda.', chart: riff('5:3*1 4:0*1 4:2*1 5:3*1 5:3*1 4:0*1 4:2*1 5:3*1 4:2*1 4:3*1 3:0*2 4:2*1 4:3*1 3:0*2 3:0 3:2 3:0 4:3 4:2*1 5:3*1 3:0 3:2 3:0 4:3 4:2*1 5:3*1 5:3*1 6:3*1 5:3*2 5:3*1 6:3*1 5:3*2', { bpm: 80, drums: 'slow', tone: 'clean' }) },
      ],
    },
    {
      id: 'metronome', title: 'Tocar com o clique', summary: 'Fazer amizade com o metrônomo', icon: 'clock', patch: 'diamond', minutes: 8,
      steps: [
        { t: 'read', title: 'O clique some quando você acerta', text: ['O metrônomo dá um clique por batida. A velocidade se mede em bpm, batidas por minuto: a 60 bpm vem uma por segundo.', 'Se a sua nota cai junto, ela cobre o clique e ele some. Se você ouve os dois separados, está adiantando ou atrasando.'], tip: 'Bata o pé junto. O pé segura o tempo enquanto a cabeça cuida das casas.', focus: 'pickups' },
        { t: 'play', title: 'Uma por clique', text: 'Aqui não tem bateria, só o clique. Tente fazer ele sumir.', chart: riff('6:0*1 6:0*1 6:0*1 6:0*1 5:0*1 5:0*1 5:0*1 5:0*1', { bpm: 70, repeat: 3, drums: 'none', tone: 'crunch' }) },
        { t: 'play', title: 'Duas por clique', text: 'Palheta para baixo no clique e para cima no meio do caminho. As duas com o mesmo tamanho.', chart: riff('6:0 6:0 6:0 6:0 6:0 6:0 6:0 6:0 5:0 5:0 5:0 5:0 5:0 5:0 5:0 5:0', { bpm: 66, repeat: 3, drums: 'none', tone: 'crunch' }) },
        { t: 'play', title: 'O silêncio também conta', text: 'Nos buracos, encoste a mão nas cordas e continue contando. Voltar na hora certa é o desafio.', chart: riff('6:0*1 6:0*1 r*2 6:0*1 r*1 6:0*1 r*1', { bpm: 72, repeat: 4, drums: 'none', tone: 'crunch' }) },
      ],
    },
    {
      id: 'mute-strings', title: 'Calar as outras cordas', summary: 'Metade do som limpo é silêncio', icon: 'headphones', patch: 'coffin', minutes: 7,
      steps: [
        { t: 'read', title: 'As duas mãos fazem silêncio', text: ['Com distorção, uma corda solta esquecida vira zumbido. Tocar limpo é acertar a nota e calar o resto.', 'A palma da mão direita descansa nas cordas mais grossas que a sua. O indicador da esquerda encosta de leve nas mais finas. Encostar não é apertar: a corda fica muda, sem fazer nota.'], tip: 'Teste com o volume alto e sem tocar nada. Se a guitarra ronca, falta mão nas cordas.', focus: 'hand', marks: '4:2:1' },
        { t: 'play', title: 'Nota e silêncio', text: 'Toque num tempo e cale no outro: alivie o dedo sem tirar da corda, e a nota para na hora.', chart: riff('5:3*1 r*1 5:3*1 r*1 5:2*1 r*1 5:2*1 r*1', { bpm: 76, repeat: 3, tone: 'crunch' }) },
        { t: 'play', title: 'Pulando cordas', text: 'Quando a nota nova entra, a antiga já tem que estar calada. Vá devagar e escute as sobras.', chart: riff('6:3*1 4:2*1 5:2*1 3:0*1 6:0*1 4:2*1 5:3*1 4:0*1', { bpm: 66, repeat: 3, drums: 'slow', tone: 'crunch' }) },
      ],
    },
    {
      id: 'how-to-practice', title: 'Como treinar', summary: 'Quinze minutos por dia vencem três horas no domingo', icon: 'metronome', patch: 'circle', minutes: 5,
      steps: [
        { t: 'read', title: 'Pouco e todo dia', text: ['Seus dedos aprendem enquanto você dorme. Quinze minutos por dia rendem mais do que uma maratona no fim de semana.', 'Monte a sessão assim: 2 minutos de aquecimento, 5 de troca de acordes, 3 de batida e 5 de música. A página Treino já monta isso para você.'], tip: 'Deixe a guitarra no suporte, à vista. Guitarra na capa não é tocada.' },
        { t: 'read', title: 'Lento e certo, depois rápido', text: ['Se você erra três vezes no mesmo lugar, está rápido demais. Baixe a velocidade até sair limpo.', 'Acertou três vezes seguidas? Suba 5 batidas por minuto. Travou? Volte. É assim que se chega em velocidade de metal.'] },
        { t: 'read', title: 'Isole o que trava', text: ['Não repita a música inteira por causa de uma troca. Pegue só os dois acordes que travam e treine um minuto deles.', 'Depois devolva para a música.'] },
        { t: 'quiz', question: 'O riff sai limpo a 70, mas embola a 90. O que fazer?', options: ['Insistir a 90 até sair', 'Voltar para 75 e subir de 5 em 5', 'Pular para outro riff'], answer: 1, explain: 'Repetir embolado ensina a mão a embolar. Suba aos poucos, sempre limpo.' },
      ],
    },
    {
      id: 'show-garage', title: 'Show na garagem', summary: 'Seu primeiro riff, com bateria e distorção', icon: 'garage', patch: 'banner', minutes: 8, show: true,
      steps: [
        { t: 'read', title: 'Riff de uma corda só', text: ['Tudo acontece na 6ª corda: solta, casa 3, casa 5 e casa 2. Use o anelar na casa 3 e o mínimo na casa 5.', 'Primeiro toque sem pressa. Depois a bateria entra e você segue.'], focus: 'hand', marks: '6:2:1 6:3:2 6:5:4' },
        { t: 'play', title: 'Portão aberto', text: 'Riff original do app. Ouça uma volta e entre junto.', chart: riff('6:0 6:0 6:3*1 6:0 6:0 6:5*1 6:0 6:0 6:3*1 6:2*1 6:0*1', { bpm: 84, repeat: 4, pos: 2, drums: 'rock' }) },
      ],
    },
  ],
}

import { riff } from '../../music/chart'
import type { Stage } from '../types'

export const garagem: Stage = {
  id: 'garagem', nome: 'Garagem', publico: 'Seus vizinhos', icon: 'garagem', cor: '#2cc5a5',
  objetivo: 'Conhecer a guitarra, afinar e tirar as primeiras notas limpas.',
  lessons: [
    {
      id: 'conheca', titulo: 'Conheça a guitarra', resumo: 'O nome e a função de cada parte', icon: 'guitarra', patch: 'escudo', minutos: 4,
      steps: [
        { t: 'partes' },
        { t: 'quiz', pergunta: 'Você quer um som mais cheio e grave para a base. Qual captador escolhe?', opcoes: ['O de perto do braço', 'O de perto da ponte', 'Tanto faz, soam iguais'], certa: 0, explica: 'Perto do braço a corda balança mais, e o som sai cheio. Perto da ponte ele é mais agudo e cortante, ótimo para riffs pesados.' },
        { t: 'quiz', pergunta: 'O que são as casas?', opcoes: ['Os espaços entre os trastes', 'As barrinhas de metal', 'Os botões do corpo'], certa: 0, explica: 'As barrinhas de metal são os trastes. A casa é o espaço entre um traste e outro, onde o dedo aperta.' },
      ],
    },
    {
      id: 'afinar', titulo: 'Afine antes de tocar', resumo: 'E, A, D, G, B, E: toda vez, sem exceção', icon: 'afinador', patch: 'circulo', minutos: 5,
      steps: [
        { t: 'ler', titulo: 'Guitarra desafinada engana', texto: ['Se a guitarra está desafinada, o acorde certo soa errado e você acha que o problema é a sua mão.', 'Da corda mais grossa para a mais fina, as notas são Mi, Lá, Ré, Sol, Si, Mi. Em cifra: E, A, D, G, B, E.'], dica: 'Suba a nota até chegar no ponto. Se passou, desça bastante e suba de novo: assim a corda não afrouxa depois.', foco: 'cabeca' },
        { t: 'afinar' },
        { t: 'quiz', pergunta: 'A 6ª corda é qual?', opcoes: ['A mais grossa, em cima quando você toca', 'A mais fina, embaixo quando você toca'], certa: 0, explica: 'A contagem começa na mais fina. A 1ª corda é o Mi agudo e a 6ª é o Mi grave.' },
      ],
    },
    {
      id: 'postura', titulo: 'Postura e palheta', resumo: 'Como segurar tudo sem travar o pulso', icon: 'palheta', patch: 'palheta', minutos: 6,
      steps: [
        { t: 'ler', titulo: 'Sentado, sem se torcer', texto: ['Apoie a guitarra na perna direita e deixe o braço dela um pouco para cima. As costas ficam retas.', 'Não deite a guitarra para enxergar as casas. No começo dá vontade, mas isso dobra o pulso da mão esquerda.'], dica: 'É canhoto? Troque os lados, e ligue o modo canhoto na página Colete para o 3D virar junto.', foco: 'olhos' },
        { t: 'ler', titulo: 'A palheta', texto: ['Feche a mão direita sem apertar. Coloque a palheta sobre a lateral do indicador e deite o polegar por cima. Só a pontinha aparece.', 'O movimento vem do pulso, não do cotovelo. Pense em sacudir água da mão.'], foco: 'captadores' },
        { t: 'ler', titulo: 'A mão esquerda', texto: ['O polegar fica atrás do braço, mais ou menos na direção do dedo médio. Os dedos chegam às cordas curvados, apertando com a ponta.', 'Aperte logo atrás do traste, no lado mais perto do corpo da guitarra. Ali a nota sai limpa com menos força.'], dica: 'Unha curta na mão esquerda. Unha comprida não deixa a ponta do dedo chegar na corda.', foco: 'mao', marcas: '5:3:3' },
        { t: 'tocar', titulo: 'Palheta para baixo na 6ª corda', texto: 'Uma palhetada por batida, sem apertar nada. Só acompanhe a bateria.', chart: riff('6:0*1 6:0*1 6:0*1 6:0*1', { bpm: 70, repeat: 4, drums: 'lento', tone: 'crunch' }) },
      ],
    },
    {
      id: 'mapa', titulo: 'O mapa do braço', resumo: 'Casas, cordas e como ler tablatura', icon: 'braco', patch: 'losango', minutos: 6,
      steps: [
        { t: 'mao' },
        { t: 'ler', titulo: 'Como ler tablatura', texto: ['A tablatura tem seis linhas, uma por corda. A linha de baixo é a corda mais grossa, a de cima é a mais fina.', 'O número diz a casa. Zero é corda solta. Números empilhados são tocados juntos.'], dica: 'Neste app o 3D fica na mesma posição da tablatura: corda grossa embaixo, pestana à esquerda.', foco: 'mao', marcas: '6:3:3 5:2:2 1:3:4' },
        { t: 'ache', alvos: [{ string: 0, fret: 3 }, { string: 1, fret: 2 }, { string: 4, fret: 1 }, { string: 2, fret: 2 }, { string: 5, fret: 3 }] },
      ],
    },
    {
      id: 'aranha', titulo: 'A aranha', resumo: 'O exercício que acorda os quatro dedos', icon: 'aranha', patch: 'hexagono', minutos: 8,
      steps: [
        { t: 'ler', titulo: 'Um dedo por casa', texto: ['Indicador na casa 1, médio na 2, anelar na 3, mínimo na 4. Uma nota por batida, da corda mais grossa à mais fina.', 'Deixe cada dedo apertado até o próximo chegar. O mínimo vai reclamar. É normal, ele nunca trabalhou na vida.'], dica: 'Se o ombro subir ou a mão doer, pare e sacuda os braços. Dor não é treino.', foco: 'mao', marcas: '6:1:1 6:2:2 6:3:3 6:4:4' },
        { t: 'tocar', titulo: 'Aranha lenta', texto: 'Olhe o dedo que vem em seguida. Toda nota tem que soar até a próxima.', chart: riff('6:1*1 6:2*1 6:3*1 6:4*1 5:1*1 5:2*1 5:3*1 5:4*1 4:1*1 4:2*1 4:3*1 4:4*1 3:1*1 3:2*1 3:3*1 3:4*1 2:1*1 2:2*1 2:3*1 2:4*1 1:1*1 1:2*1 1:3*1 1:4*1', { bpm: 60, drums: 'lento', tone: 'limpo' }) },
      ],
    },
    {
      id: 'ler-tab', titulo: 'Ler tablatura tocando', resumo: 'Dos números para a primeira melodia', icon: 'fita', patch: 'escudo', minutos: 8,
      steps: [
        { t: 'ler', titulo: 'Onde, mas não quando', texto: ['A tablatura diz onde apertar, mas quase nunca diz o ritmo. Ouça a música antes: os números mostram o lugar, o ouvido mostra a hora.', 'Letras entre os números são técnicas: h e p são ligados, b é bend, a barra / é slide e PM pede para abafar com a palma. Cada uma tem sua lição na turnê.'], dica: 'Leia da esquerda para a direita, um pedaço curto por vez. Decore quatro notas, toque, e só então pegue as próximas.', foco: 'mao', marcas: '5:3:3 4:2:2 4:3:3' },
        { t: 'quiz', pergunta: 'Há um 3 na segunda linha, contando de baixo para cima. O que você toca?', opcoes: ['A 2ª corda na casa 3', 'A 5ª corda na casa 3', 'A 3ª corda na casa 2'], certa: 1, explica: 'A linha de baixo é a 6ª corda, a mais grossa. A segunda de baixo para cima é a 5ª, e o número é a casa.' },
        { t: 'tocar', titulo: 'Frère Jacques', texto: 'Canção francesa antiga. Cada pedacinho aparece duas vezes, então dá para corrigir na segunda.', chart: riff('5:3*1 4:0*1 4:2*1 5:3*1 5:3*1 4:0*1 4:2*1 5:3*1 4:2*1 4:3*1 3:0*2 4:2*1 4:3*1 3:0*2 3:0 3:2 3:0 4:3 4:2*1 5:3*1 3:0 3:2 3:0 4:3 4:2*1 5:3*1 5:3*1 6:3*1 5:3*2 5:3*1 6:3*1 5:3*2', { bpm: 80, drums: 'lento', tone: 'limpo' }) },
      ],
    },
    {
      id: 'metronomo', titulo: 'Tocar com o clique', resumo: 'Fazer amizade com o metrônomo', icon: 'relogio', patch: 'losango', minutos: 8,
      steps: [
        { t: 'ler', titulo: 'O clique some quando você acerta', texto: ['O metrônomo dá um clique por batida. A velocidade se mede em bpm, batidas por minuto: a 60 bpm vem uma por segundo.', 'Se a sua nota cai junto, ela cobre o clique e ele some. Se você ouve os dois separados, está adiantando ou atrasando.'], dica: 'Bata o pé junto. O pé segura o tempo enquanto a cabeça cuida das casas.', foco: 'captadores' },
        { t: 'tocar', titulo: 'Uma por clique', texto: 'Aqui não tem bateria, só o clique. Tente fazer ele sumir.', chart: riff('6:0*1 6:0*1 6:0*1 6:0*1 5:0*1 5:0*1 5:0*1 5:0*1', { bpm: 70, repeat: 3, drums: 'nenhuma', tone: 'crunch' }) },
        { t: 'tocar', titulo: 'Duas por clique', texto: 'Palheta para baixo no clique e para cima no meio do caminho. As duas com o mesmo tamanho.', chart: riff('6:0 6:0 6:0 6:0 6:0 6:0 6:0 6:0 5:0 5:0 5:0 5:0 5:0 5:0 5:0 5:0', { bpm: 66, repeat: 3, drums: 'nenhuma', tone: 'crunch' }) },
        { t: 'tocar', titulo: 'O silêncio também conta', texto: 'Nos buracos, encoste a mão nas cordas e continue contando. Voltar na hora certa é o desafio.', chart: riff('6:0*1 6:0*1 r*2 6:0*1 r*1 6:0*1 r*1', { bpm: 72, repeat: 4, drums: 'nenhuma', tone: 'crunch' }) },
      ],
    },
    {
      id: 'cordas-mudas', titulo: 'Calar as outras cordas', resumo: 'Metade do som limpo é silêncio', icon: 'fone', patch: 'caixao', minutos: 7,
      steps: [
        { t: 'ler', titulo: 'As duas mãos fazem silêncio', texto: ['Com distorção, uma corda solta esquecida vira zumbido. Tocar limpo é acertar a nota e calar o resto.', 'A palma da mão direita descansa nas cordas mais grossas que a sua. O indicador da esquerda encosta de leve nas mais finas. Encostar não é apertar: a corda fica muda, sem fazer nota.'], dica: 'Teste com o volume alto e sem tocar nada. Se a guitarra ronca, falta mão nas cordas.', foco: 'mao', marcas: '4:2:1' },
        { t: 'tocar', titulo: 'Nota e silêncio', texto: 'Toque num tempo e cale no outro: alivie o dedo sem tirar da corda, e a nota para na hora.', chart: riff('5:3*1 r*1 5:3*1 r*1 5:2*1 r*1 5:2*1 r*1', { bpm: 76, repeat: 3, tone: 'crunch' }) },
        { t: 'tocar', titulo: 'Pulando cordas', texto: 'Quando a nota nova entra, a antiga já tem que estar calada. Vá devagar e escute as sobras.', chart: riff('6:3*1 4:2*1 5:2*1 3:0*1 6:0*1 4:2*1 5:3*1 4:0*1', { bpm: 66, repeat: 3, drums: 'lento', tone: 'crunch' }) },
      ],
    },
    {
      id: 'como-treinar', titulo: 'Como treinar', resumo: 'Quinze minutos por dia vencem três horas no domingo', icon: 'metronomo', patch: 'circulo', minutos: 5,
      steps: [
        { t: 'ler', titulo: 'Pouco e todo dia', texto: ['Seus dedos aprendem enquanto você dorme. Quinze minutos por dia rendem mais do que uma maratona no fim de semana.', 'Monte a sessão assim: 2 minutos de aquecimento, 5 de troca de acordes, 3 de batida e 5 de música. A página Treino já monta isso para você.'], dica: 'Deixe a guitarra no suporte, à vista. Guitarra na capa não é tocada.' },
        { t: 'ler', titulo: 'Lento e certo, depois rápido', texto: ['Se você erra três vezes no mesmo lugar, está rápido demais. Baixe a velocidade até sair limpo.', 'Acertou três vezes seguidas? Suba 5 batidas por minuto. Travou? Volte. É assim que se chega em velocidade de metal.'] },
        { t: 'ler', titulo: 'Isole o que trava', texto: ['Não repita a música inteira por causa de uma troca. Pegue só os dois acordes que travam e treine um minuto deles.', 'Depois devolva para a música.'] },
        { t: 'quiz', pergunta: 'O riff sai limpo a 70, mas embola a 90. O que fazer?', opcoes: ['Insistir a 90 até sair', 'Voltar para 75 e subir de 5 em 5', 'Pular para outro riff'], certa: 1, explica: 'Repetir embolado ensina a mão a embolar. Suba aos poucos, sempre limpo.' },
      ],
    },
    {
      id: 'show-garagem', titulo: 'Show na garagem', resumo: 'Seu primeiro riff, com bateria e distorção', icon: 'garagem', patch: 'faixa', minutos: 8, show: true,
      steps: [
        { t: 'ler', titulo: 'Riff de uma corda só', texto: ['Tudo acontece na 6ª corda: solta, casa 3, casa 5 e casa 2. Use o anelar na casa 3 e o mínimo na casa 5.', 'Primeiro toque sem pressa. Depois a bateria entra e você segue.'], foco: 'mao', marcas: '6:2:1 6:3:2 6:5:4' },
        { t: 'tocar', titulo: 'Portão aberto', texto: 'Riff original do app. Ouça uma volta e entre junto.', chart: riff('6:0 6:0 6:3*1 6:0 6:0 6:5*1 6:0 6:0 6:3*1 6:2*1 6:0*1', { bpm: 84, repeat: 4, pos: 2, drums: 'rock' }) },
      ],
    },
  ],
}

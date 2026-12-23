import { chordChart, riff } from '../music/chart'
import type { Lesson, Stage, Step } from './types'

const garagem: Stage = {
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

const bar: Stage = {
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

const clube: Stage = {
  id: 'clube', nome: 'Clube', publico: 'Casa cheia, 300 pessoas', icon: 'clube', cor: '#9b6bff',
  objetivo: 'Completar os acordes abertos e aprender a batida que serve para quase tudo.',
  lessons: [
    {
      id: 'sol', titulo: 'Sol maior', resumo: 'O acorde que abre a mão', icon: 'amp', patch: 'escudo', minutos: 7, ensina: ['G'],
      steps: [
        { t: 'acorde', acorde: 'G', dicas: ['Médio na 6ª corda, indicador na 5ª, mínimo lá na 1ª.', 'Todas as cordas tocam. Se a 4ª estiver muda, curve mais o indicador.'] },
        { t: 'troca', acordes: ['Em', 'G'], segundos: 60, meta: 22, dica: 'Os dois acordes moram perto. Mova o médio primeiro, os outros seguem.' },
        { t: 'troca', acordes: ['G', 'D'], segundos: 60, meta: 18, dica: 'É a troca mais comum do rock. Vale treinar por semanas.' },
      ],
    },
    {
      id: 'do', titulo: 'Dó maior', resumo: 'A escadinha', icon: 'vinil', patch: 'circulo', minutos: 7, ensina: ['C'],
      steps: [
        { t: 'acorde', acorde: 'C', dicas: ['Os dedos descem como uma escada: casa 3, casa 2, casa 1.', 'A 1ª corda solta costuma morrer aqui. Fique na pontinha do indicador.'] },
        { t: 'troca', acordes: ['C', 'Am'], segundos: 60, meta: 26, dica: 'Só o anelar muda de lugar. Indicador e médio ficam parados.' },
        { t: 'troca', acordes: ['G', 'C'], segundos: 60, meta: 18, dica: 'Médio e anelar pulam juntos uma corda para o lado.' },
      ],
    },
    {
      id: 'dm', titulo: 'Ré menor', resumo: 'O mais triste de todos', icon: 'ampulheta', patch: 'caixao', minutos: 6, ensina: ['Dm'],
      steps: [
        { t: 'acorde', acorde: 'Dm', dicas: ['Parece o D, mas o indicador vai para a 1ª corda, casa 1.', 'Compare com o D. Uma nota desce e o clima muda inteiro.'] },
        { t: 'troca', acordes: ['Am', 'Dm'], segundos: 60, meta: 22, dica: 'O médio desce uma corda e o resto se ajeita em volta.' },
      ],
    },
    {
      id: 'batida-classica', titulo: 'A batida clássica', resumo: 'Baixo, baixo, cima, cima, baixo, cima', icon: 'metronomo', patch: 'hexagono', minutos: 9,
      steps: [
        { t: 'ler', titulo: 'O braço nunca para', texto: ['O braço desce e sobe o tempo todo, como um pêndulo. Você só escolhe quando a palheta encosta nas cordas.', 'Na batida clássica ela desce no 1 e no 2, sobe no "e" do 2, passa em branco no 3, sobe, desce e sobe.'], dica: 'Diga em voz alta: baixo, baixo-cima, cima, baixo-cima.', foco: 'captadores' },
        { t: 'tocar', titulo: 'Só em Em', texto: 'Um acorde só, para a cabeça ficar livre para a mão direita.', chart: chordChart('Em | Em | Em | Em', 'classica', { bpm: 66, repeat: 3 }) },
        { t: 'tocar', titulo: 'Com troca', texto: 'A última subida cai entre os acordes. Pode bater nas cordas soltas, ninguém percebe.', chart: chordChart('G | D | Em | C', 'classica', { bpm: 70, repeat: 3 }) },
      ],
    },
    {
      id: 'um-minuto', titulo: 'Um minuto de troca', resumo: 'O treino que destrava os acordes', icon: 'ampulheta', patch: 'losango', minutos: 8,
      steps: [
        { t: 'ler', titulo: 'Conte e anote', texto: ['Escolha dois acordes, ligue um minuto e conte as trocas. O app guarda seu recorde.', 'Com 30 trocas por minuto, você toca a maioria das músicas sem travar. Com 60, para de pensar nisso.'], dica: 'Sempre soe limpo pelo menos uma vez por troca. Rápido e sujo não conta.' },
        { t: 'troca', acordes: ['C', 'G'], segundos: 60, meta: 24, dica: 'Tire o olho da mão direita. Ela sabe onde está.' },
        { t: 'troca', acordes: ['D', 'Em'], segundos: 60, meta: 24, dica: 'Solte a pressão antes de mover. Mão dura é mão lenta.' },
      ],
    },
    {
      id: 'show-clube', titulo: 'Show no clube', resumo: 'The House of the Rising Sun, versão fácil', icon: 'clube', patch: 'faixa', minutos: 12, show: true,
      steps: [
        { t: 'ler', titulo: 'Um clássico em seis', texto: ['Esta canção tradicional conta até seis em vez de quatro. O acento cai no 1 e no 4.', 'No lugar do F de pestana, usamos o F7M: três dedos e a 1ª corda solta.'], acorde: 'F7M' },
        { t: 'acorde', acorde: 'F7M', dicas: ['É o C com a mão escorregando uma corda para baixo.', 'Só da 4ª corda para a 1ª.'] },
        { t: 'tocar', titulo: 'The House of the Rising Sun', texto: 'Um compasso por acorde. Baixo, baixo, baixo-cima, baixo.', chart: chordChart('Am | C | D | F7M | Am | C | E | E | Am | C | D | F7M | Am | E | Am | E', 'seis', { bpm: 168, repeat: 2, tone: 'limpo' }) },
      ],
    },
  ],
}

const teatro: Stage = {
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
      id: 'show-teatro', titulo: 'Show no teatro', resumo: 'No Salão do Rei da Montanha, versão metal', icon: 'teatro', patch: 'faixa', minutos: 12, show: true,
      steps: [
        { t: 'ler', titulo: 'Grieg escreveu metal em 1875', texto: ['Esta melodia fica quase toda nas cordas graves, até a casa 3. É perfeita para distorção.', 'Comece a 60% da velocidade. O charme dela é acelerar a cada volta.'], foco: 'mao', marcas: '6:2:2 6:3:3 5:2:2 4:2:2' },
        { t: 'tocar', titulo: 'No Salão do Rei da Montanha', texto: 'Palheta alternada. Abafe de leve com a palma.', chart: riff('6:0. 6:2. 6:3. 5:0. 5:2. 6:3. 5:2*1 5:1. 6:2. 5:1*1 5:0. 6:1. 5:0*1 6:0. 6:2. 6:3. 5:0. 5:2. 6:3. 5:2. 4:2 4:0 5:2 6:3 5:2 4:0*2', { bpm: 92, repeat: 3, drums: 'metal' }) },
      ],
    },
  ],
}

const arena: Stage = {
  id: 'arena', nome: 'Arena', publico: 'Vinte mil vozes no refrão', icon: 'arena', cor: '#ff8a2a',
  objetivo: 'Vencer a pestana e começar a solar.',
  lessons: [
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
      id: 'bend', titulo: 'Bend e vibrato', resumo: 'Faça a guitarra cantar', icon: 'microfone', patch: 'circulo', minutos: 8,
      steps: [
        { t: 'ler', titulo: 'Empurre até a nota de cima', texto: ['No bend você empurra a corda com o anelar até a nota subir. Médio e indicador ajudam por trás.', 'Toque antes a nota de destino para saber onde chegar. Bend que não chega soa desafinado.', 'No vibrato, balance a corda num movimento pequeno e regular, girando o antebraço.'], foco: 'mao', marcas: '3:7:3' },
        { t: 'tocar', titulo: 'Chore, guitarra', texto: 'A nota alvo vem primeiro, depois o bend tem que alcançar a mesma altura.', chart: riff('3:9:4*1 3:7:3b*2 r*1 3:9:4*1 3:7:3b*2 3:5:1*1 4:7:3v*3 r*1', { bpm: 66, repeat: 3, pos: 5, tone: 'crunch', drums: 'lento' }) },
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

const festival: Stage = {
  id: 'festival', nome: 'Festival', publico: 'Cem mil pessoas e fogo no palco', icon: 'festival', cor: '#ff5b8a',
  objetivo: 'Velocidade, técnica avançada e a sua própria assinatura.',
  lessons: [
    {
      id: 'alternada', titulo: 'Palhetada rápida', resumo: 'Velocidade nasce do relaxamento', icon: 'raio', patch: 'escudo', minutos: 9,
      steps: [
        { t: 'ler', titulo: 'Movimento mínimo', texto: ['A ponta da palheta quase não sai da corda. Quanto menor o movimento, mais rápido ele cabe.', 'Suba de 5 em 5 batidas. Quando o antebraço endurecer, esse é o seu limite de hoje.'], foco: 'captadores' },
        { t: 'tocar', titulo: 'Rajada', texto: 'Quatro notas por batida, tudo abafado.', chart: riff('6:0.*0.25 6:0.*0.25 6:0.*0.25 6:0.*0.25 6:0.*0.25 6:0.*0.25 6:0.*0.25 6:0.*0.25 6:3.*0.25 6:3.*0.25 6:3.*0.25 6:3.*0.25 6:2.*0.25 6:2.*0.25 6:2.*0.25 6:2.*0.25', { bpm: 72, repeat: 4, drums: 'metal' }) },
      ],
    },
    {
      id: 'tapping', titulo: 'Tapping', resumo: 'As duas mãos no braço', icon: 'chifres', patch: 'palheta', minutos: 9,
      steps: [
        { t: 'ler', titulo: 'A mão direita também martela', texto: ['Bata o dedo médio da mão direita na casa 12 e puxe. A esquerda completa com as casas 5 e 8.', 'As três notas formam um Lá menor. Repetido rápido, soa como dois guitarristas.'], dica: 'Prenda as cordas que não usa com a lateral da mão, para não roncarem.', foco: 'braco', marcas: '2:5:1 2:8:4 2:12:2' },
        { t: 'tocar', titulo: 'Doze, cinco, oito', texto: 'Comece lento. As três notas com o mesmo volume.', chart: riff('2:12:2t 2:5:1p 2:8:4h 2:12:2t 2:5:1p 2:8:4h 2:12:2t 2:5:1p 2:13:2t 2:5:1p 2:8:4h 2:13:2t 2:5:1p 2:8:4h 2:13:2t 2:5:1p', { bpm: 72, repeat: 3, drums: 'rock' }) },
      ],
    },
    {
      id: 'riff-proprio', titulo: 'Escreva seu riff', resumo: 'Três regras para sair do zero', icon: 'fita', patch: 'losango', minutos: 10,
      steps: [
        { t: 'ler', titulo: 'Pedal, pausa e surpresa', texto: ['Escolha uma nota pedal, como a 6ª corda solta abafada. Ela volta o tempo todo.', 'Entre as pedais, coloque duas ou três notas da pentatônica. Deixe um buraco de silêncio.', 'Na quarta repetição, mude o final. O ouvido adora ser enganado uma vez.'] },
        { t: 'tocar', titulo: 'Um exemplo pronto', texto: 'Repare na pausa e no final diferente. Depois mude as notas e faça o seu.', chart: riff('6:0. 6:0. 5:2 6:0. 6:0. 5:0 6:3 r 6:0. 6:0. 5:2 6:0. 6:0. 5:0 6:3 r 6:0. 6:0. 5:2 6:0. 6:0. 5:0 6:3 r 6:0. 6:0. 5:1 5:0 6:3 6:2 6:0*1', { bpm: 96, repeat: 2, drums: 'metal' }) },
      ],
    },
    {
      id: 'show-festival', titulo: 'Show no festival', resumo: 'Korobeiniki: o final apoteótico', icon: 'festival', patch: 'faixa', minutos: 15, show: true,
      steps: [
        { t: 'ler', titulo: 'Uma canção russa que virou metal', texto: ['Você já ouviu esta melodia num famoso jogo de blocos. Ela é uma canção folclórica de 1861.', 'Fica nas três cordas finas. A segunda parte sobe até a casa 5 da 1ª corda, com o mínimo.'], foco: 'mao', marcas: '1:0 2:1:1 2:3:3 3:2:2' },
        { t: 'tocar', titulo: 'Korobeiniki', texto: 'Do início ao fim. O fogo do palco é por sua conta.', chart: riff('1:0*1 2:0 2:1 2:3*1 2:1 2:0 3:2*1 3:2 2:1 1:0*1 2:3 2:1 2:0*1.5 2:1 2:3*1 1:0*1 2:1*1 3:2*1 3:2*2 r 2:3*1 1:1 1:5:4*1 1:3 1:1 1:0*1.5 2:1 1:0*1 2:3 2:1 2:0*1 2:0 2:1 2:3*1 1:0*1 2:1*1 3:2*1 3:2*1 r*1', { bpm: 120, repeat: 2, drums: 'metal' }) },
      ],
    },
  ],
}

export const STAGES: Stage[] = [garagem, bar, clube, teatro, arena, festival]
export const LESSONS: Lesson[] = STAGES.flatMap((s) => s.lessons)
export const lessonById = (id: string) => LESSONS.find((l) => l.id === id)
export const stageOf = (id: string) => STAGES.find((s) => s.lessons.some((l) => l.id === id))!
export const nextLessonAfter = (id: string) => LESSONS[LESSONS.findIndex((l) => l.id === id) + 1]

/** Nome do passo para o histórico de treino. Vem do conteúdo, então não muda se a lição ganhar passos ou trocar a ordem. */
export function chaveDoPasso(s: Step): string {
  switch (s.t) {
    case 'ler': case 'tocar': return `${s.t}:${s.titulo}`
    case 'quiz': return `quiz:${s.pergunta}`
    case 'acorde': return `acorde:${s.acorde}`
    case 'troca': return `troca:${s.acordes.join('>')}`
    default: return s.t
  }
}

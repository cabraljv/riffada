import type { Texts } from '../..'
import { tex } from '../../shape'

export const progressions: Texts['theory']['progressions'] = {
  name: 'Progressões', objective: 'Como um acorde puxa o outro: sair de casa, criar tensão e voltar.',
  lessons: {
    't-tension': {
      title: 'Tensão e resolução', summary: 'Por que o V7 quer voltar para casa',
      cards: {
        first: {
          title: 'O ímã dentro do V7',
          text: [
            'O acorde do 5º grau com sétima se chama dominante. No tom de Dó ele é o G7: G B D F.',
            'Entre B e F há 6 semitons: o trítono, a distância mais inquieta de todas. O B sobe um semitom e vira C. O F desce um semitom e vira E. A tensão se fecha dentro do acorde de Dó.',
          ],
          listen: ['G7 e C', 'Só o trítono'],
        },
        second: {
          title: 'Quatro jeitos de terminar',
          text: [
            'O fim de uma frase se chama cadência. V e depois I é o ponto final. IV e depois I é o amém das igrejas, mais manso.',
            'Parar no V deixa a pergunta no ar. E V seguido de vi é a cadência de engano: você espera a casa e cai no vizinho triste.',
          ],
          listen: ['V7 e I: ponto final', 'IV e I: amém', 'Para no V: no ar', 'V7 e vi: engano'],
        },
      },
      questions: {
        dominant: {
          ask: (key) => `Qual acorde puxa com mais força para ${key}?`,
          explain: (key, dominant, notes) => `O V7 de ${key} é ${dominant}: ${notes}. O trítono dele se fecha em ${key}.`,
        },
        resolve: {
          ask: (dominant) => `${dominant} quer resolver em qual acorde?`,
          explain: (root, key) => `O dominante mora 7 semitons acima da casa. Desça uma quinta a partir de ${root} e você chega em ${key}.`,
        },
        tritone: {
          ask: (chord) => `Toque as duas notas do trítono que existe em ${chord}`,
          explain: (chord, notes, third, seventh) => `${chord} é ${notes}. Da terça ${third} até a sétima ${seventh} são 6 semitons.`,
        },
        step: {
          ask: (chord, key, from) => `${chord} resolve em ${key}. O ${from} anda um semitom: marque onde ele chega`,
          explainUp: (from, to, key, notes) => `${from} sobe um semitom e vira ${to}, que é a tônica de ${key} (${notes}).`,
          explainDown: (from, to, key, notes) => `${from} desce um semitom e vira ${to}, que é a terça de ${key} (${notes}).`,
        },
        listen: {
          ask: 'Como essa frase termina?',
          options: { home: 'Chegou em casa', open: 'Ficou no ar', deceptive: 'Enganou: caiu no vi' },
          explain: { home: 'V7 e depois I: ponto final.', open: 'Parou no V7: falta a volta.', deceptive: 'O V7 prometeu a casa, mas veio o vi, que é menor.' },
        },
      },
    },
    't-three-minors': {
      title: 'As três menores', summary: 'Harmônica e melódica, e para que servem',
      cards: {
        first: {
          title: 'O V que faltava',
          text: [
            'Na menor natural o V sai menor. Em Lá menor ele é Em, que puxa pouco para casa, porque a 7ª nota fica longe da tônica: um tom inteiro.',
            'Suba essa nota um semitom, de G para G♯, e o V vira E7. Agora sim ele puxa. Essa é a menor harmônica, e o salto de 3 semitons que sobra dá o tempero do metal neoclássico.',
          ],
          listen: ['Em e Am: puxa pouco', 'E7 e Am: agora puxa'],
        },
        second: {
          title: 'A melódica',
          text: [
            'O salto de 3 é difícil de cantar. Suba também a 6ª nota e ele some: 2 1 2 2 2 2 1. É a menor melódica, triste embaixo e quase maior em cima.',
            'Na tradição clássica ela sobe assim e desce como menor natural. Ninguém precisa escolher uma só: a mesma música pode usar as três.',
          ],
          listen: ['Frase neoclássica'],
        },
      },
      questions: {
        'leading-tone': {
          ask: (seventh, key) => `Que nota entra no lugar de ${seventh} para ${key} menor virar harmônica?`,
          explain: (from, to, key) => `A 7ª nota sobe um semitom: ${from} vira ${to}, colada na tônica ${key}.`,
        },
        spelling: {
          ask: (scale, key) => `Qual é a escala ${scale.toLowerCase()} de ${key}?`,
          explain: {
            harmonic: 'Da menor natural, só a 7ª nota sobe um semitom.',
            melodic: 'Da menor natural, a 6ª e a 7ª sobem um semitom. A 3ª continua menor.',
          },
        },
        recipe: {
          ask: (scale) => `Monte os passos da ${scale.toLowerCase()}, em semitons`,
          explain: {
            harmonic: (steps) => `${steps}. O 3 é o salto que nasce quando a 7ª sobe.`,
            melodic: (steps) => `${steps}. Começa como menor, 2 1 2, e termina como maior, 2 2 1.`,
          },
        },
        dominant: {
          ask: (key) => `Em ${key} menor, qual acorde a menor harmônica cria para puxar de volta para ${key}m?`,
          explain: (chord, notes, fresh) => `O V fica maior com sétima: ${chord}, com as notas ${notes}. O ${fresh} é a nota nova.`,
        },
        listen: {
          ask: 'Qual das três menores está tocando?',
          explain: {
            minor: 'O final é largo, um tom antes da tônica.', harmonic: 'Perto do fim há um salto grande, de 3 semitons.',
            melodic: 'Começa triste e o final sobe igual à escala maior.',
          },
        },
      },
    },
    't-progressions': {
      title: 'Progressões famosas', summary: 'Por que tanta música usa os mesmos quatro',
      cards: {
        first: {
          title: 'Três famílias',
          text: [
            'Casa: I e vi. Passeio: IV e ii. Tensão: V e vii°. Os dois de cada família dividem duas notas, e por isso um pode entrar no lugar do outro.',
            'Em Dó: C e Am têm C e E em comum. F e Dm têm F e A. Uma progressão é um passeio: sair de casa, criar tensão, voltar.',
          ],
          rows: ['Casa', 'Passeio', 'Tensão'],
        },
        second: {
          title: 'As mais tocadas',
          text: [
            'I V vi IV é a do pop e do rock: Let It Be começa com ela. I vi IV V é a dos bailes antigos, como em Stand by Me. ii V I é a coluna do jazz.',
            'Comece a primeira pelo vi e ela vira vi IV I V. São os mesmos quatro acordes, girados como um modo. É a roda de Zombie.',
          ],
        },
        third: {
          title: 'No escuro',
          text: [
            'Em tom menor os graus contam a partir da casa menor. i VI VII é a cavalgada do heavy metal: em Lá menor, Am F G.',
            'i VII VI V desce como escada e termina num V maior: Am G F E. É a cadência andaluza, do flamenco ao rock.',
          ],
          listen: ['Am F G Am: cavalgada', 'Am G F E: andaluza'],
        },
      },
      questions: {
        build: {
          ask: (degrees, key) => `Monte ${degrees} em ${key} maior`,
          explain: (key, field, chords) => `O campo de ${key} é ${field}. Pegando os graus na ordem: ${chords}.`,
        },
        degrees: {
          ask: (key, chords) => `Em ${key} maior, que graus são ${chords}?`,
          explain: (key, pairs) => `Conte a partir de ${key}: ${pairs.map(([chord, degree]) => `${chord} é o ${degree}`).join(', ')}.`,
        },
        family: {
          ask: {
            home: (key) => `Em ${key} maior, qual acorde é da família da casa?`,
            away: (key) => `Em ${key} maior, qual acorde é da família do passeio?`,
            tension: (key) => `Em ${key} maior, qual acorde é da família da tensão?`,
          },
          explain: (f) => `Casa é I e vi (${f[0]} e ${f[5]}), passeio é IV e ii (${f[3]} e ${f[1]}), tensão é V (${f[4]}).`,
        },
        minor: {
          ask: (key) => `Em ${key} menor, quais acordes são i VI VII?`,
          explain: (key, notes, sixth, seventh) => `${key} menor é ${notes}. A 6ª nota é ${sixth} e a 7ª é ${seventh}, e nas duas nasce acorde maior.`,
        },
        listen: {
          ask: 'Os quatro acordes são os mesmos. A roda começa no I ou no vi?', major: 'No I, que é maior', minor: 'No vi, que é menor',
          explainMajor: 'I V vi IV: o primeiro acorde é maior e a volta soa mais aberta.', explainMinor: 'vi IV I V: o primeiro acorde é menor e a volta soa mais dramática.',
        },
      },
    },
    't-blues': {
      title: 'Blues de doze compassos', summary: 'Três acordes, três frases e uma nota azul',
      cards: {
        first: {
          title: 'A forma',
          text: [
            'O blues tem doze compassos, em três frases de quatro. Usa só I7, IV7 e V7. Aqui a sétima não pede resolução: ela é o tempero da casa.',
            'No quadro, um blues em Lá. A primeira frase fica em casa, a segunda sai para o IV e a terceira traz a tensão. Muita banda troca o último compasso pelo V, para empurrar a próxima volta. O rock and roll nasceu dentro dessa forma.',
          ],
          rows: ['1ª frase', '2ª frase', '3ª frase'],
          listen: ['Os doze com banda', 'Só os acordes, rápido'],
        },
        second: {
          title: 'A nota azul',
          text: [
            'Pegue a pentatônica menor e ponha uma nota entre a 4ª e a 5ª, a 6 semitons da tônica. É a blue note, a nota azul. Passe por ela, sem morar nela.',
            'O charme vem da mistura: melodia menor por cima de acorde maior. As duas terças não combinam, e é desse atrito que a gente gosta.',
          ],
          listen: ['Passando pela azul'],
        },
        third: {
          title: 'Agora é a sua vez',
          text: [
            'A banda segura A7, D7 e E7. Você só tem as notas da escala de blues de Lá na mão, então nada sai fora do lugar.',
            'Comece com duas ou três notas e repita. Deixe silêncio entre as frases. Na E♭, a nota azul, só passe.',
          ],
        },
      },
      questions: {
        'which-bar': {
          ask: (key, bar) => `Blues básico em ${key}. Que acorde toca no compasso ${bar}?`,
          explain: (phrases) => `Três frases: ${phrases.join(', depois ')}.`,
        },
        count: {
          ask: (chord) => `No blues básico, quantos dos doze compassos ficam no ${chord}?`,
          explain: tex`São 8 no I, 3 no IV e 1 no V: $8 + 3 + 1 = \dest{12}$.`,
        },
        ending: {
          ask: (key) => `Monte a última frase do blues básico em ${key}`,
          explain: (chords) => `V IV I I: ${chords}. A tensão chega no compasso 9 e desce até a casa.`,
        },
        'blue-note': {
          ask: (key) => `Toque a nota azul de ${key}`,
          explain: (key, note) => `Seis semitons acima de ${key}, entre a 4ª e a 5ª: ${note}.`,
        },
        scale: {
          ask: (key) => `Marque as seis notas da escala de blues de ${key}`,
          explain: (notes) => `${notes}. Passos 3 2 1 1 3 2.`,
        },
      },
    },
    't-borrowed': {
      title: 'Acordes emprestados', summary: 'Buscar sombra no tom vizinho',
      cards: {
        first: {
          title: 'O vizinho sombrio',
          text: [
            'Dó maior e Dó menor têm a mesma casa, mas acordes diferentes. Uma música em Dó maior pode pegar um acorde do menor por um instante e devolver. É o empréstimo modal.',
            'O mais roqueiro é o ♭VII, um tom abaixo da casa. Em Ré ele é o C: D C G D é o verso de Sweet Child O’ Mine, e o hard rock inteiro gosta dessa ideia.',
          ],
          listen: ['I ♭VII IV I em Ré', 'Sem empréstimo: I V IV I'],
        },
        second: {
          title: 'O IV que entristece',
          text: [
            'Toque o IV e depois o mesmo acorde em menor, antes de voltar para casa: F, Fm, C. Uma nota desce de semitom em semitom, de A para A♭ e de A♭ para G.',
            'Creep, do Radiohead, termina a volta assim: G B C Cm.',
          ],
        },
      },
      questions: {
        'flat-seven': {
          ask: (key) => `No tom de ${key} maior, qual acorde é o ♭VII?`,
          explain: (key, root, notes) => `Um tom abaixo de ${key} está ${root}. O acorde é maior: ${notes}.`,
        },
        borrowed: {
          ask: (key) => `Qual destes acordes foi emprestado de ${key} menor para uma música em ${key} maior?`,
          explain: (key, field, chord, minorNotes) => `O campo de ${key} maior é ${field}. ${chord} vem de ${key} menor, que é ${minorNotes}.`,
        },
        'falling-note': {
          ask: (major, minor) => `De ${major} para ${minor}, uma nota desce um semitom. Toque a nota nova`,
          explain: (from, to) => `Só a terça muda: ${from} vira ${to}.`,
        },
        loop: {
          ask: (key) => `Monte I ♭VII IV I em ${key}`,
          explain: (flatSeven, four, chords) => `${flatSeven} fica um tom abaixo da casa e ${four} é o IV: ${chords}.`,
        },
        listen: {
          ask: 'O segundo e o terceiro acorde têm a mesma tônica. O terceiro continuou maior ou ficou menor?', minor: 'Ficou menor', major: 'Continuou maior',
          explainMinor: 'IV e depois iv: a nota do meio desceu um semitom, e o clima fechou.', explainMajor: 'O IV repetiu igual e voltou para casa.',
        },
      },
    },
    't-secondary': {
      title: 'Dominantes secundárias', summary: 'Um V particular para cada acorde',
      cards: {
        first: {
          title: 'Puxando para outro acorde',
          text: [
            'O V7 puxa para o I. Dá para fabricar essa mesma força para qualquer acorde: toque antes dele o maior com sétima que mora 7 semitons acima.',
            'Em Dó, E7 puxa para Am. Escreve-se V7/vi e se lê cinco de seis. O E7 traz um G♯, que não é do tom: é a nota que sobe para o A.',
          ],
          listen: ['C G Am: liso', 'C E7 Am: empurra'],
        },
        second: {
          title: 'Em cadeia',
          text: [
            'Um dominante pode puxar outro: E7 puxa A7, que puxa D7, que puxa G7, que cai em C.',
            'Cada passo desce uma quinta. É o círculo das quintas andando para trás, e no relógio o caminho desenha uma estrela.',
          ],
          listen: ['As tônicas no relógio', 'E7 A7 D7 G7 C com banda'],
        },
      },
      questions: {
        which: {
          ask: (key, chord) => `Em ${key} maior, qual acorde é o dominante de ${chord}?`,
          explain: (target, root, dominant, degree) => `Sete semitons acima de ${target} está ${root}. Com sétima: ${dominant}, que se escreve V7/${degree}.`,
        },
        'outside-note': {
          ask: (chord, key) => `Qual nota de ${chord} não pertence a ${key} maior?`,
          explain: (chord, notes, outside, target) => `${chord} é ${notes}. O ${outside} vem de fora e sobe um semitom para ${target}, a tônica do próximo acorde.`,
        },
        chain: {
          ask: (end) => `Monte a cadeia de quatro dominantes que termina em ${end}`,
          explain: (end, first, next, second, chain) => `De trás para a frente: quem puxa ${end} é ${first}, quem puxa ${next} é ${second}, e assim por diante. ${chain}.`,
        },
        listen: {
          ask: 'O acorde do meio é do tom ou é um dominante secundário?', outside: 'Dominante secundário', inKey: 'Do tom',
          explainOutside: 'I, V7/vi, vi: apareceu uma nota de fora, que empurra para o último acorde.', explainInKey: 'I, V, vi: todas as notas são do tom, e o caminho soa liso.',
        },
      },
    },
  },
}

import type { Texts } from '../..'

export const chords: Texts['theory']['chords'] = {
  name: 'Acordes', objective: 'Empilhar notas e descobrir quais acordes moram juntos.',
  lessons: {
    't-triads': {
      title: 'Tríades', summary: '4 mais 3 é alegre, 3 mais 4 é triste',
      cards: {
        first: {
          title: 'Três notas empilhadas',
          text: [
            'Acorde maior: 4 semitons e depois 3. Dó maior é 0, 4, 7: C E G.',
            'Troque a ordem, 3 e depois 4, e vira menor: 0, 3, 7. Uma nota desce um semitom e o clima muda.',
            'Com 3 e 3 é o diminuto, tenso. Com 4 e 4 é o aumentado, estranho.',
          ],
          options: [
            { name: 'Maior', line: '4 e 3: alegre, aberto.' }, { name: 'Menor', line: '3 e 4: triste, fechado.' },
            { name: 'Diminuto', line: '3 e 3: tenso, encolhido.' }, { name: 'Aumentado', line: '4 e 4: estranho, sem chão.' },
          ],
        },
      },
      questions: {
        build: {
          ask: (root, minor) => `Monte o acorde de ${root} ${minor ? 'menor' : 'maior'}`,
          explain: (minor) => `Da tônica, ${minor ? '3 e depois 4' : '4 e depois 3'} semitons.`,
        },
        listen: {
          ask: 'Que tipo de acorde é este?',
          options: { major: 'Maior', minor: 'Menor', diminished: 'Diminuto' },
          explain: { major: 'Terça de 4 semitons: aberto.', minor: 'Terça de 3 semitons: fechado.', diminished: 'A quinta também encolheu: instável.' },
        },
        clock: {
          ask: (root) => `Marque as notas de ${root} maior no relógio`,
          explain: (root) => `${root}, ${root} + 4 e ${root} + 7. O triângulo é sempre o mesmo, só gira.`,
        },
        'major-to-minor': {
          ask: 'O que muda de um acorde maior para o menor?',
          right: 'A nota do meio desce um semitom', wrong: ['A nota de cima sobe um tom', 'A tônica muda', 'Entra uma quarta nota'],
          explain: 'Só a terça muda: de 4 para 3 semitons.',
          names: ['maior', 'menor'],
        },
      },
    },
    't-diatonic': {
      title: 'Campo harmônico', summary: 'Os sete acordes que combinam',
      cards: {
        first: {
          title: 'Um acorde por degrau',
          text: [
            'Monte uma tríade em cada nota da escala, usando só notas dela. Sai sempre a mesma ordem: maior, menor, menor, maior, maior, menor, diminuto.',
            'Em Dó: C Dm Em F G Am B°. Em Sol: G Am Bm C D Em F♯°.',
            'Por isso, olhando os acordes, dá para adivinhar o tom.',
          ],
        },
      },
      questions: {
        degree: {
          ask: (key, degree) => `Em ${key} maior, qual acorde é o ${degree}?`,
          explain: (key, field) => `Campo de ${key}: ${field}.`,
        },
        'which-key': {
          ask: (chords) => `Uma música usa ${chords}. Em que tom maior ela está?`,
          explain: (key, field) => `Todos moram no campo de ${key}: ${field}.`,
        },
        intruder: {
          ask: (key) => `Qual acorde não pertence ao tom de ${key} maior?`,
          explain: (key, field, outsider) => `O campo de ${key} é ${field}. ${outsider} é de fora.`,
        },
        types: {
          ask: 'Monte a ordem dos tipos de acorde no campo maior',
          major: 'maior', minor: 'menor', diminished: 'diminuto',
          explain: 'I, IV e V são maiores. ii, iii e vi são menores. O vii é diminuto.',
        },
      },
    },
    't-seventh': {
      title: 'Acordes com sétima', summary: 'A quarta nota da pilha',
      cards: {
        first: {
          title: 'Mais uma terça em cima',
          text: [
            'A tríade tem três notas, de terça em terça. Ponha mais uma terça em cima e nasce o acorde com sétima, de quatro notas.',
            'São três receitas, em semitons. 4 3 4: maior e macio. 3 4 3: menor e relaxado. 4 3 3: maior e impaciente, com vontade de ir embora.',
          ],
          options: [{ name: '7M: 4 3 4', line: 'Maior e macio.' }, { name: 'm7: 3 4 3', line: 'Menor e relaxado.' }, { name: '7: 4 3 3', line: 'Maior e impaciente: quer ir embora.' }],
        },
        second: {
          title: 'C7 não é C7M',
          text: [
            'Na cifra, o 7 sozinho é a sétima menor, a 10 semitons da tônica. O 7M é a sétima maior, a 11, e às vezes aparece como maj7.',
            'No campo harmônico cada degrau ganha a sua: I7M, ii7, iii7, IV7M, V7, vi7 e vii7(♭5). Só o V sai maior com sétima menor. Por isso ele tem nome próprio: dominante.',
          ],
          listen: ['C7M descansa', 'C7 empurra', 'Os sete em Dó'],
        },
      },
      questions: {
        build: {
          ask: (chord) => `Monte o acorde ${chord}`,
          explain: (chord, notes, stack) => `${chord} é ${notes}. A pilha de semitons é ${stack}.`,
        },
        stack: {
          ask: (chord) => `Empilhe os semitons de ${chord}, de baixo para cima`,
          explain: {
            '7': (stack) => `Tríade maior, 4 e 3, e mais uma terça menor: ${stack}.`,
            m7: (stack) => `Tríade menor, 3 e 4, e mais uma terça menor: ${stack}.`,
            'm7♭5': (stack) => `Duas terças menores fazem a tríade diminuta, e por cima vai uma terça maior: ${stack}.`,
          },
        },
        semitones: {
          ask: (chord) => `Quantos semitons há da tônica até a sétima de ${chord}?`,
          explain: {
            '7': (n, root, seventh) => `O 7 sozinho é a sétima menor: ${n} semitons, de ${root} até ${seventh}.`,
            maj7: (n, root, seventh) => `O M avisa que a sétima é maior: ${n} semitons, de ${root} até ${seventh}.`,
          },
        },
        field: {
          ask: (key, degree) => `Em ${key} maior, qual acorde com sétima nasce no grau ${degree}?`,
          explain: (key, notes, chord) => `Só com notas de ${key} maior: ${notes}. É ${chord}.`,
        },
        listen: {
          ask: 'Que acorde com sétima é este?',
          options: { maj7: 'Maior com sétima maior (7M)', '7': 'Dominante (7)', m7: 'Menor com sétima (m7)' },
          explain: {
            maj7: 'Aberto e macio, quase sonhando.', '7': 'Maior, mas inquieto: pede o próximo acorde.',
            m7: 'A terça é menor, e a sétima deixa mais leve que o menor puro.',
          },
        },
      },
    },
    't-inversions': {
      title: 'Inversões e baixo trocado', summary: 'O que quer dizer C/E',
      cards: {
        first: {
          title: 'As mesmas notas, outra ordem',
          text: [
            'Dó maior é C E G. Ponha o Mi embaixo e continua Dó maior, com outra cara: E G C. Isso é uma inversão.',
            'Tônica embaixo é a posição fundamental. Terça embaixo é a 1ª inversão. Quinta embaixo é a 2ª. No relógio o triângulo nem se mexe.',
          ],
        },
        second: {
          title: 'A barra da cifra',
          text: [
            'C/E se lê Dó com baixo em Mi. Antes da barra vem o acorde, depois dela a nota mais grave.',
            'Serve para o baixo andar de degrau em degrau. Em C, G/B, Am ele desce Dó, Si, Lá, como quem desce uma escada, em vez de pular.',
          ],
          listen: ['C G Am: o baixo pula', 'C G/B Am: o baixo desce'],
        },
      },
      questions: {
        role: {
          ask: (chord) => `Em ${chord}, o baixo toca qual parte do acorde?`,
          root: 'A tônica', third: 'A terça', fifth: 'A quinta', outside: 'Uma nota de fora',
          explain: (key, notes, bass, inversion) => `${key} maior é ${notes}: tônica, terça e quinta. O ${bass} é a ${['', 'terça', 'quinta'][inversion]}, então é a ${inversion}ª inversão.`,
        },
        symbol: {
          ask: (key, inversion) => `Como se escreve ${key} maior na ${inversion}ª inversão?`,
          explain: (inversion, chord) => `Na ${inversion}ª inversão a ${['', 'terça', 'quinta'][inversion]} vai para o baixo. O acorde fica antes da barra: ${chord}.`,
        },
        play: {
          ask: (chord) => `Toque ${chord} do grave para o agudo, sem pular nota do acorde`,
          explain: (cycle, notes) => `Começa no baixo e segue o ciclo ${cycle}: ${notes}.`,
        },
        'bass-line': {
          ask: (chords) => `Que linha o baixo faz em ${chords}?`,
          explain: (line) => `Sem barra, o baixo é a tônica. Com barra, é a nota depois dela: ${line}, uma escada descendo.`,
        },
        listen: {
          ask: 'O acorde é o mesmo nas duas vezes. E o baixo, mudou?', moved: 'Mudou', same: 'Ficou igual',
          explainMoved: 'Na segunda vez a terça foi para o baixo: é a 1ª inversão.', explainSame: 'A tônica ficou embaixo nas duas vezes.',
        },
      },
    },
  },
}

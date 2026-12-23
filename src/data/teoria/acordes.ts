import { chordOffsets, DEGREES, FLATS, harmonicField, mod12, pitch, SEVENTHS, spellChord, spellScale, type ChordTail } from '../../music/escalas'
import { bloco, choice, cifras, com, int, KEYS, pick, raiz, shuffle } from './ajuda'
import type { Theme } from './tipos'

export const acordes: Theme = {
  id: 'acordes', nome: 'Acordes', cor: '#ff8a2a', objetivo: 'Empilhar notas e descobrir quais acordes moram juntos.',
  lessons: [
    {
      id: 't-triades', titulo: 'Tríades', resumo: '4 mais 3 é alegre, 3 mais 4 é triste', icon: 'amp', patch: 'losango',
      cartoes: [
        { titulo: 'Três notas empilhadas', texto: ['Acorde maior: 4 semitons e depois 3. Dó maior é 0, 4, 7: C E G.', 'Troque a ordem, 3 e depois 4, e vira menor: 0, 3, 7. Uma nota desce um semitom e o clima muda.', 'Com 3 e 3 é o diminuto, tenso. Com 4 e 4 é o aumentado, estranho.'], demo: { t: 'pilha', opcoes: [{ nome: 'Maior', tail: '', fala: '4 e 3: alegre, aberto.' }, { nome: 'Menor', tail: 'm', fala: '3 e 4: triste, fechado.' }, { nome: 'Diminuto', tail: '°', fala: '3 e 3: tenso, encolhido.' }, { nome: 'Aumentado', tail: '+', fala: '4 e 4: estranho, sem chão.' }] } },
      ],
      perguntas: {
        montar: (r) => { const a = int(r, 0, 11); const m = r() < 0.5; return { t: 'teclado', pergunta: `Monte o acorde de ${FLATS[a]} ${m ? 'menor' : 'maior'}`, alvo: [a, a + (m ? 3 : 4), a + 7].map(mod12), ordem: false, explica: `Da tônica, ${m ? '3 e depois 4' : '4 e depois 3'} semitons.` } },
        ouvir: (r) => { const [nome, d] = pick(r, [['Maior', [0, 4, 7]], ['Menor', [0, 3, 7]], ['Diminuto', [0, 3, 6]]] as [string, number[]][]); const a = int(r, 52, 63); return choice(r, 'Que tipo de acorde é este?', nome, ['Maior', 'Menor', 'Diminuto'], { Maior: 'Terça de 4 semitons: aberto.', Menor: 'Terça de 3 semitons: fechado.', Diminuto: 'A quinta também encolheu: instável.' }[nome]!, [d.map((x) => a + x), ...d.map((x) => [a + x]), d.map((x) => a + x)]) },
        relogio: (r) => { const a = int(r, 0, 11); return { t: 'relogio', pergunta: `Marque as notas de ${FLATS[a]} maior no relógio`, alvo: [a, a + 4, a + 7].map(mod12), dado: [a], explica: `${a}, ${a} + 4 e ${a} + 7. O triângulo é sempre o mesmo, só gira.` } },
        'maior-para-menor': (r) => com(choice(r, 'O que muda de um acorde maior para o menor?', 'A nota do meio desce um semitom', ['A nota de cima sobe um tom', 'A tônica muda', 'Entra uma quarta nota'], 'Só a terça muda: de 4 para 3 semitons.'), { clip: [[60, 64, 67], [60, 63, 67]], passo: 0.8, nomes: ['maior', 'menor'] }),
      },
    },
    {
      id: 't-campo', titulo: 'Campo harmônico', resumo: 'Os sete acordes que combinam', icon: 'ingresso', patch: 'hexagono',
      cartoes: [
        { titulo: 'Um acorde por degrau', texto: ['Monte uma tríade em cada nota da escala, usando só notas dela. Sai sempre a mesma ordem: maior, menor, menor, maior, maior, menor, diminuto.', 'Em Dó: C Dm Em F G Am B°. Em Sol: G Am Bm C D Em F♯°.', 'Por isso, olhando os acordes, dá para adivinhar o tom.'], demo: { t: 'campo' } },
      ],
      perguntas: {
        grau: (r) => { const k = pick(r, KEYS); const f = harmonicField(k); const i = pick(r, [1, 2, 3, 4, 5]); return com(choice(r, `Em ${k} maior, qual acorde é o ${DEGREES[i]}?`, f[i], [f[(i + 1) % 6], f[(i + 2) % 6], f[i].endsWith('m') ? f[i].slice(0, -1) : `${f[i]}m`, f[0]], `Campo de ${k}: ${f.join(' ')}.`), cifras([k, f[i], k])) },
        'qual-tom': (r) => { const k = pick(r, ['C', 'G', 'D', 'A', 'E']); const f = harmonicField(k); const p = pick(r, [[0, 4, 5, 3], [0, 3, 4, 0], [5, 3, 0, 4], [0, 5, 3, 4]]); return com(choice(r, `Uma música usa ${p.map((i) => f[i]).filter((x, i, a) => a.indexOf(x) === i).join(', ')}. Em que tom maior ela está?`, k, ['C', 'G', 'D', 'A', 'E', 'F'].filter((x) => { const g = harmonicField(x); return !p.every((i) => g.includes(f[i])) }), `Todos moram no campo de ${k}: ${f.join(' ')}.`), cifras(p.map((i) => f[i]), { passo: 0.6 })) },
        intruso: (r) => { const k = pick(r, KEYS.slice(0, 6)); const f = harmonicField(k); const out = pick(r, KEYS.slice(0, 6).flatMap(harmonicField).filter((x) => !f.includes(x) && !x.endsWith('°'))); return com(choice(r, `Qual acorde não pertence ao tom de ${k} maior?`, out, f.slice(0, 6), `O campo de ${k} é ${f.join(' ')}. ${out} é de fora.`), cifras([k, f[3], out, k])) },
        tipos: (r) => com({ t: 'montar', pergunta: 'Monte a ordem dos tipos de acorde no campo maior', pecas: shuffle(r, ['maior', 'maior', 'maior', 'menor', 'menor', 'menor', 'diminuto']), certa: ['maior', 'menor', 'menor', 'maior', 'maior', 'menor', 'diminuto'], explica: 'I, IV e V são maiores. ii, iii e vi são menores. O vii é diminuto.' }, cifras(harmonicField('C'), { passo: 0.5 })),
      },
    },
    {
      id: 't-setima', titulo: 'Acordes com sétima', resumo: 'A quarta nota da pilha', icon: 'ingresso', patch: 'escudo',
      cartoes: [
        { titulo: 'Mais uma terça em cima', texto: ['A tríade tem três notas, de terça em terça. Ponha mais uma terça em cima e nasce o acorde com sétima, de quatro notas.', 'São três receitas, em semitons. 4 3 4: maior e macio. 3 4 3: menor e relaxado. 4 3 3: maior e impaciente, com vontade de ir embora.'], demo: { t: 'pilha', opcoes: [{ nome: '7M: 4 3 4', tail: '7M', fala: 'Maior e macio.' }, { nome: 'm7: 3 4 3', tail: 'm7', fala: 'Menor e relaxado.' }, { nome: '7: 4 3 3', tail: '7', fala: 'Maior e impaciente: quer ir embora.' }] } },
        { titulo: 'C7 não é C7M', texto: ['Na cifra, o 7 sozinho é a sétima menor, a 10 semitons da tônica. O 7M é a sétima maior, a 11, e às vezes aparece como maj7.', 'No campo harmônico cada degrau ganha a sua: I7M, ii7, iii7, IV7M, V7, vi7 e vii7(♭5). Só o V sai maior com sétima menor. Por isso ele tem nome próprio: dominante.'], demo: { t: 'vozes' }, ouvir: [{ nome: 'C7M descansa', nomes: ['C7M', 'F', 'C7M'], clip: [[48, 60, 64, 71], [53, 60, 65, 69], [48, 60, 64, 71]], passo: 0.9 }, { nome: 'C7 empurra', nomes: ['C', 'C7', 'F'], clip: [[48, 60, 64, 67], [48, 60, 64, 70], [53, 60, 65, 69]], passo: 0.9 }, { nome: 'Os sete em Dó', nomes: ['C7M', 'Dm7', 'Em7', 'F7M', 'G7', 'Am7', 'Bm7(♭5)'], clip: ([[60, '7M'], [62, 'm7'], [64, 'm7'], [65, '7M'], [67, '7'], [69, 'm7'], [71, 'm7(♭5)']] as const).map(([m, x]) => bloco(m, x)), passo: 0.7, banda: { tempos: 2, estilo: 'lento', tom: 'limpo' } }] },
      ],
      perguntas: {
        montar: (r) => { const k = pick(r, KEYS); const x = pick(r, ['7M', '7', 'm7'] as const); return { t: 'teclado', pergunta: `Monte o acorde ${k}${x}`, alvo: spellChord(k, x).map(pitch), ordem: false, explica: `${k}${x} é ${spellChord(k, x).join(' ')}. A pilha de semitons é ${{ '7M': '4 3 4', '7': '4 3 3', m7: '3 4 3' }[x]}.` } },
        pilha: (r) => { const [x, certa] = pick(r, [['7', ['4', '3', '3']], ['m7', ['3', '4', '3']], ['m7(♭5)', ['3', '3', '4']]] as [string, string[]][]); const k = pick(r, ['C', 'D', 'G', 'A', 'E']); return com({ t: 'montar', pergunta: `Empilhe os semitons de ${k}${x}, de baixo para cima`, pecas: ['3', '3', '4'], certa, explica: `${{ '7': 'Tríade maior, 4 e 3, e mais uma terça menor', m7: 'Tríade menor, 3 e 4, e mais uma terça menor', 'm7(♭5)': 'Duas terças menores fazem a tríade diminuta, e por cima vai uma terça maior' }[x]}: ${certa.join(' ')}.` }, { clip: [...chordOffsets(x as ChordTail).map((d) => [raiz(k) + d]), chordOffsets(x as ChordTail).map((d) => raiz(k) + d)], passo: 0.4 }) },
        semitons: (r) => { const k = pick(r, KEYS); const x = pick(r, ['7', '7M'] as const); const n = chordOffsets(x)[3]; return com({ t: 'numero', pergunta: `Quantos semitons há da tônica até a sétima de ${k}${x}?`, certa: n, explica: `${x === '7' ? 'O 7 sozinho é a sétima menor' : 'O M avisa que a sétima é maior'}: ${n} semitons, de ${k} até ${spellChord(k, x)[3]}.` }, cifras([k, k + x])) },
        campo: (r) => { const k = pick(r, KEYS); const i = int(r, 0, 5); const n = spellScale(k, 'maior')[i]; const x = SEVENTHS[i]; return com(choice(r, `Em ${k} maior, qual acorde com sétima nasce no grau ${DEGREES[i]}?`, n + x, SEVENTHS.map((y) => n + y), `Só com notas de ${k} maior: ${spellChord(n, x).join(' ')}. É ${n}${x}.`), cifras([k, n + x])) },
        ouvir: (r) => { const x = pick(r, ['7M', '7', 'm7'] as const); const nomes = { '7M': 'Maior com sétima maior (7M)', '7': 'Dominante (7)', m7: 'Menor com sétima (m7)' }; return choice(r, 'Que acorde com sétima é este?', nomes[x], Object.values(nomes), { '7M': 'Aberto e macio, quase sonhando.', '7': 'Maior, mas inquieto: pede o próximo acorde.', m7: 'A terça é menor, e a sétima deixa mais leve que o menor puro.' }[x], [bloco(int(r, 53, 62), x)]) },
      },
    },
    {
      id: 't-inversoes', titulo: 'Inversões e baixo trocado', resumo: 'O que quer dizer C/E', icon: 'ferrugem', patch: 'circulo',
      cartoes: [
        { titulo: 'As mesmas notas, outra ordem', texto: ['Dó maior é C E G. Ponha o Mi embaixo e continua Dó maior, com outra cara: E G C. Isso é uma inversão.', 'Tônica embaixo é a posição fundamental. Terça embaixo é a 1ª inversão. Quinta embaixo é a 2ª. No relógio o triângulo nem se mexe.'], demo: { t: 'inversao' } },
        { titulo: 'A barra da cifra', texto: ['C/E se lê Dó com baixo em Mi. Antes da barra vem o acorde, depois dela a nota mais grave.', 'Serve para o baixo andar de degrau em degrau. Em C, G/B, Am ele desce Dó, Si, Lá, como quem desce uma escada, em vez de pular.'], demo: { t: 'vozes', baixo: true }, ouvir: [{ nome: 'C G Am: o baixo pula', nomes: ['C', 'G', 'Am'], clip: [[48, 60, 64, 67], [43, 59, 62, 67], [45, 60, 64, 69]], passo: 0.8 }, { nome: 'C G/B Am: o baixo desce', nomes: ['C', 'G/B', 'Am'], clip: [[48, 60, 64, 67], [47, 59, 62, 67], [45, 60, 64, 69]], passo: 0.8 }] },
      ],
      perguntas: {
        papel: (r) => { const k = pick(r, KEYS); const c = spellChord(k, ''); const i = pick(r, [1, 2]); return com(choice(r, `Em ${k}/${c[i]}, o baixo toca qual parte do acorde?`, ['A tônica', 'A terça', 'A quinta'][i], ['A tônica', 'A terça', 'A quinta', 'Uma nota de fora'], `${k} maior é ${c.join(' ')}: tônica, terça e quinta. O ${c[i]} é a ${['', 'terça', 'quinta'][i]}, então é a ${i}ª inversão.`), cifras([k, `${k}/${c[i]}`])) },
        cifra: (r) => { const k = pick(r, KEYS); const c = spellChord(k, ''); const i = pick(r, [1, 2]); return com(choice(r, `Como se escreve ${k} maior na ${i}ª inversão?`, `${k}/${c[i]}`, [`${k}/${c[3 - i]}`, `${c[i]}/${k}`, `${c[3 - i]}/${k}`], `Na ${i}ª inversão a ${['', 'terça', 'quinta'][i]} vai para o baixo. O acorde fica antes da barra: ${k}/${c[i]}.`), cifras([k, `${k}/${c[i]}`])) },
        tocar: (r) => { const k = pick(r, KEYS); const c = spellChord(k, ''); const i = pick(r, [1, 2]); const s = [...c.slice(i), ...c.slice(0, i)]; return { t: 'teclado', pergunta: `Toque ${k}/${c[i]} do grave para o agudo, sem pular nota do acorde`, alvo: s.map(pitch), ordem: true, explica: `Começa no baixo e segue o ciclo ${c.join(' ')}: ${s.join(' ')}.` } },
        escada: (r) => { const s = spellScale(pick(r, ['C', 'G', 'D', 'F', 'A']), 'maior'); const baixo = [s[0], s[6], s[5], s[4]]; return com({ t: 'montar', pergunta: `Que linha o baixo faz em ${s[0]}, ${s[4]}/${s[6]}, ${s[5]}m, ${s[0]}/${s[4]}?`, pecas: shuffle(r, baixo), certa: baixo, explica: `Sem barra, o baixo é a tônica. Com barra, é a nota depois dela: ${baixo.join(' ')}, uma escada descendo.` }, cifras([s[0], `${s[4]}/${s[6]}`, `${s[5]}m`, `${s[0]}/${s[4]}`])) },
        ouvir: (r) => { const m = int(r, 57, 63); const muda = r() < 0.5; const alto = bloco(m); return choice(r, 'O acorde é o mesmo nas duas vezes. E o baixo, mudou?', muda ? 'Mudou' : 'Ficou igual', ['Mudou', 'Ficou igual'], muda ? 'Na segunda vez a terça foi para o baixo: é a 1ª inversão.' : 'A tônica ficou embaixo nas duas vezes.', [[m - 12, ...alto], [muda ? m - 8 : m - 12, ...alto]], 0.9) },
      },
    },
  ],
}

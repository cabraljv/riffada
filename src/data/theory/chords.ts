import { chordOffsets, DEGREES, FLATS, harmonicField, mod12, pitch, SEVENTHS, spellChord, spellScale, type ChordTail } from '../../music/scales'
import { blockChord, choice, chordClips, withShowcase, int, KEYS, pick, rootMidi, shuffle } from './helpers'
import type { Theme } from './types'

export const chordsTheme: Theme = {
  id: 'chords', name: 'Acordes', color: '#ff8a2a', objective: 'Empilhar notas e descobrir quais acordes moram juntos.',
  lessons: [
    {
      id: 't-triads', title: 'Tríades', summary: '4 mais 3 é alegre, 3 mais 4 é triste', icon: 'amp', patch: 'diamond',
      cards: [
        { title: 'Três notas empilhadas', text: ['Acorde maior: 4 semitons e depois 3. Dó maior é 0, 4, 7: C E G.', 'Troque a ordem, 3 e depois 4, e vira menor: 0, 3, 7. Uma nota desce um semitom e o clima muda.', 'Com 3 e 3 é o diminuto, tenso. Com 4 e 4 é o aumentado, estranho.'], demo: { t: 'stack', options: [{ name: 'Maior', tail: '', line: '4 e 3: alegre, aberto.' }, { name: 'Menor', tail: 'm', line: '3 e 4: triste, fechado.' }, { name: 'Diminuto', tail: '°', line: '3 e 3: tenso, encolhido.' }, { name: 'Aumentado', tail: '+', line: '4 e 4: estranho, sem chão.' }] } },
      ],
      questions: {
        build: (r) => { const a = int(r, 0, 11); const m = r() < 0.5; return { t: 'keyboard', question: `Monte o acorde de ${FLATS[a]} ${m ? 'minor' : 'major'}`, target: [a, a + (m ? 3 : 4), a + 7].map(mod12), order: false, explain: `Da tônica, ${m ? '3 e depois 4' : '4 e depois 3'} semitons.` } },
        listen: (r) => { const [name, d] = pick(r, [['Maior', [0, 4, 7]], ['Menor', [0, 3, 7]], ['Diminuto', [0, 3, 6]]] as [string, number[]][]); const a = int(r, 52, 63); return choice(r, 'Que tipo de acorde é este?', name, ['Maior', 'Menor', 'Diminuto'], { Maior: 'Terça de 4 semitons: aberto.', Menor: 'Terça de 3 semitons: fechado.', Diminuto: 'A quinta também encolheu: instável.' }[name]!, [d.map((x) => a + x), ...d.map((x) => [a + x]), d.map((x) => a + x)]) },
        clock: (r) => { const a = int(r, 0, 11); return { t: 'clock', question: `Marque as notas de ${FLATS[a]} maior no relógio`, target: [a, a + 4, a + 7].map(mod12), given: [a], explain: `${a}, ${a} + 4 e ${a} + 7. O triângulo é sempre o mesmo, só gira.` } },
        'major-to-minor': (r) => withShowcase(choice(r, 'O que muda de um acorde maior para o menor?', 'A nota do meio desce um semitom', ['A nota de cima sobe um tom', 'A tônica muda', 'Entra uma quarta nota'], 'Só a terça muda: de 4 para 3 semitons.'), { clip: [[60, 64, 67], [60, 63, 67]], step: 0.8, names: ['major', 'minor'] }),
      },
    },
    {
      id: 't-diatonic', title: 'Campo harmônico', summary: 'Os sete acordes que combinam', icon: 'ticket', patch: 'hexagon',
      cards: [
        { title: 'Um acorde por degrau', text: ['Monte uma tríade em cada nota da escala, usando só notas dela. Sai sempre a mesma ordem: maior, menor, menor, maior, maior, menor, diminuto.', 'Em Dó: C Dm Em F G Am B°. Em Sol: G Am Bm C D Em F♯°.', 'Por isso, olhando os acordes, dá para adivinhar o tom.'], demo: { t: 'field' } },
      ],
      questions: {
        degree: (r) => { const k = pick(r, KEYS); const f = harmonicField(k); const i = pick(r, [1, 2, 3, 4, 5]); return withShowcase(choice(r, `Em ${k} maior, qual acorde é o ${DEGREES[i]}?`, f[i], [f[(i + 1) % 6], f[(i + 2) % 6], f[i].endsWith('m') ? f[i].slice(0, -1) : `${f[i]}m`, f[0]], `Campo de ${k}: ${f.join(' ')}.`), chordClips([k, f[i], k])) },
        'which-key': (r) => { const k = pick(r, ['C', 'G', 'D', 'A', 'E']); const f = harmonicField(k); const p = pick(r, [[0, 4, 5, 3], [0, 3, 4, 0], [5, 3, 0, 4], [0, 5, 3, 4]]); return withShowcase(choice(r, `Uma música usa ${p.map((i) => f[i]).filter((x, i, a) => a.indexOf(x) === i).join(', ')}. Em que tom maior ela está?`, k, ['C', 'G', 'D', 'A', 'E', 'F'].filter((x) => { const g = harmonicField(x); return !p.every((i) => g.includes(f[i])) }), `Todos moram no campo de ${k}: ${f.join(' ')}.`), chordClips(p.map((i) => f[i]), { step: 0.6 })) },
        intruder: (r) => { const k = pick(r, KEYS.slice(0, 6)); const f = harmonicField(k); const out = pick(r, KEYS.slice(0, 6).flatMap(harmonicField).filter((x) => !f.includes(x) && !x.endsWith('°'))); return withShowcase(choice(r, `Qual acorde não pertence ao tom de ${k} maior?`, out, f.slice(0, 6), `O campo de ${k} é ${f.join(' ')}. ${out} é de fora.`), chordClips([k, f[3], out, k])) },
        types: (r) => withShowcase({ t: 'build', question: 'Monte a ordem dos tipos de acorde no campo maior', pieces: shuffle(r, ['major', 'major', 'major', 'minor', 'minor', 'minor', 'diminuto']), answer: ['major', 'minor', 'minor', 'major', 'major', 'minor', 'diminuto'], explain: 'I, IV e V são maiores. ii, iii e vi são menores. O vii é diminuto.' }, chordClips(harmonicField('C'), { step: 0.5 })),
      },
    },
    {
      id: 't-seventh', title: 'Acordes com sétima', summary: 'A quarta nota da pilha', icon: 'ticket', patch: 'shield',
      cards: [
        { title: 'Mais uma terça em cima', text: ['A tríade tem três notas, de terça em terça. Ponha mais uma terça em cima e nasce o acorde com sétima, de quatro notas.', 'São três receitas, em semitons. 4 3 4: maior e macio. 3 4 3: menor e relaxado. 4 3 3: maior e impaciente, com vontade de ir embora.'], demo: { t: 'stack', options: [{ name: 'maj7: 4 3 4', tail: 'maj7', line: 'Maior e macio.' }, { name: 'm7: 3 4 3', tail: 'm7', line: 'Menor e relaxado.' }, { name: '7: 4 3 3', tail: '7', line: 'Maior e impaciente: quer ir embora.' }] } },
        { title: 'C7 não é Cmaj7', text: ['Na cifra, o 7 sozinho é a sétima menor, a 10 semitons da tônica. O maj7 é a sétima maior, a 11, e às vezes aparece como maj7.', 'No campo harmônico cada degrau ganha a sua: Imaj7, ii7, iii7, IVmaj7, V7, vi7 e vii7(♭5). Só o V sai maior com sétima menor. Por isso ele tem nome próprio: dominante.'], demo: { t: 'voices' }, listen: [{ name: 'Cmaj7 descansa', names: ['Cmaj7', 'F', 'Cmaj7'], clip: [[48, 60, 64, 71], [53, 60, 65, 69], [48, 60, 64, 71]], step: 0.9 }, { name: 'C7 empurra', names: ['C', 'C7', 'F'], clip: [[48, 60, 64, 67], [48, 60, 64, 70], [53, 60, 65, 69]], step: 0.9 }, { name: 'Os sete em Dó', names: ['Cmaj7', 'Dm7', 'Em7', 'Fmaj7', 'G7', 'Am7', 'Bm7♭5'], clip: ([[60, 'maj7'], [62, 'm7'], [64, 'm7'], [65, 'maj7'], [67, '7'], [69, 'm7'], [71, 'm7♭5']] as const).map(([m, x]) => blockChord(m, x)), step: 0.7, band: { beats: 2, style: 'slow', tone: 'clean' } }] },
      ],
      questions: {
        build: (r) => { const k = pick(r, KEYS); const x = pick(r, ['maj7', '7', 'm7'] as const); return { t: 'keyboard', question: `Monte o acorde ${k}${x}`, target: spellChord(k, x).map(pitch), order: false, explain: `${k}${x} é ${spellChord(k, x).join(' ')}. A pilha de semitons é ${{ 'maj7': '4 3 4', '7': '4 3 3', m7: '3 4 3' }[x]}.` } },
        stack: (r) => { const [x, answer] = pick(r, [['7', ['4', '3', '3']], ['m7', ['3', '4', '3']], ['m7♭5', ['3', '3', '4']]] as [string, string[]][]); const k = pick(r, ['C', 'D', 'G', 'A', 'E']); return withShowcase({ t: 'build', question: `Empilhe os semitons de ${k}${x}, de baixo para cima`, pieces: ['3', '3', '4'], answer, explain: `${{ '7': 'Tríade maior, 4 e 3, e mais uma terça menor', m7: 'Tríade menor, 3 e 4, e mais uma terça menor', 'm7♭5': 'Duas terças menores fazem a tríade diminuta, e por cima vai uma terça maior' }[x]}: ${answer.join(' ')}.` }, { clip: [...chordOffsets(x as ChordTail).map((d) => [rootMidi(k) + d]), chordOffsets(x as ChordTail).map((d) => rootMidi(k) + d)], step: 0.4 }) },
        semitones: (r) => { const k = pick(r, KEYS); const x = pick(r, ['7', 'maj7'] as const); const n = chordOffsets(x)[3]; return withShowcase({ t: 'number', question: `Quantos semitons há da tônica até a sétima de ${k}${x}?`, answer: n, explain: `${x === '7' ? 'O 7 sozinho é a sétima menor' : 'O M avisa que a sétima é maior'}: ${n} semitons, de ${k} até ${spellChord(k, x)[3]}.` }, chordClips([k, k + x])) },
        field: (r) => { const k = pick(r, KEYS); const i = int(r, 0, 5); const n = spellScale(k, 'major')[i]; const x = SEVENTHS[i]; return withShowcase(choice(r, `Em ${k} maior, qual acorde com sétima nasce no grau ${DEGREES[i]}?`, n + x, SEVENTHS.map((y) => n + y), `Só com notas de ${k} maior: ${spellChord(n, x).join(' ')}. É ${n}${x}.`), chordClips([k, n + x])) },
        listen: (r) => { const x = pick(r, ['maj7', '7', 'm7'] as const); const names = { 'maj7': 'Maior com sétima maior (maj7)', '7': 'Dominante (7)', m7: 'Menor com sétima (m7)' }; return choice(r, 'Que acorde com sétima é este?', names[x], Object.values(names), { 'maj7': 'Aberto e macio, quase sonhando.', '7': 'Maior, mas inquieto: pede o próximo acorde.', m7: 'A terça é menor, e a sétima deixa mais leve que o menor puro.' }[x], [blockChord(int(r, 53, 62), x)]) },
      },
    },
    {
      id: 't-inversions', title: 'Inversões e baixo trocado', summary: 'O que quer dizer C/E', icon: 'rust', patch: 'circle',
      cards: [
        { title: 'As mesmas notas, outra ordem', text: ['Dó maior é C E G. Ponha o Mi embaixo e continua Dó maior, com outra cara: E G C. Isso é uma inversão.', 'Tônica embaixo é a posição fundamental. Terça embaixo é a 1ª inversão. Quinta embaixo é a 2ª. No relógio o triângulo nem se mexe.'], demo: { t: 'inversion' } },
        { title: 'A barra da cifra', text: ['C/E se lê Dó com baixo em Mi. Antes da barra vem o acorde, depois dela a nota mais grave.', 'Serve para o baixo andar de degrau em degrau. Em C, G/B, Am ele desce Dó, Si, Lá, como quem desce uma escada, em vez de pular.'], demo: { t: 'voices', bass: true }, listen: [{ name: 'C G Am: o baixo pula', names: ['C', 'G', 'Am'], clip: [[48, 60, 64, 67], [43, 59, 62, 67], [45, 60, 64, 69]], step: 0.8 }, { name: 'C G/B Am: o baixo desce', names: ['C', 'G/B', 'Am'], clip: [[48, 60, 64, 67], [47, 59, 62, 67], [45, 60, 64, 69]], step: 0.8 }] },
      ],
      questions: {
        role: (r) => { const k = pick(r, KEYS); const c = spellChord(k, ''); const i = pick(r, [1, 2]); return withShowcase(choice(r, `Em ${k}/${c[i]}, o baixo toca qual parte do acorde?`, ['A tônica', 'A terça', 'A quinta'][i], ['A tônica', 'A terça', 'A quinta', 'Uma nota de fora'], `${k} maior é ${c.join(' ')}: tônica, terça e quinta. O ${c[i]} é a ${['', 'terça', 'fifth-symphony'][i]}, então é a ${i}ª inversão.`), chordClips([k, `${k}/${c[i]}`])) },
        symbol: (r) => { const k = pick(r, KEYS); const c = spellChord(k, ''); const i = pick(r, [1, 2]); return withShowcase(choice(r, `Como se escreve ${k} maior na ${i}ª inversão?`, `${k}/${c[i]}`, [`${k}/${c[3 - i]}`, `${c[i]}/${k}`, `${c[3 - i]}/${k}`], `Na ${i}ª inversão a ${['', 'terça', 'fifth-symphony'][i]} vai para o baixo. O acorde fica antes da barra: ${k}/${c[i]}.`), chordClips([k, `${k}/${c[i]}`])) },
        play: (r) => { const k = pick(r, KEYS); const c = spellChord(k, ''); const i = pick(r, [1, 2]); const s = [...c.slice(i), ...c.slice(0, i)]; return { t: 'keyboard', question: `Toque ${k}/${c[i]} do grave para o agudo, sem pular nota do acorde`, target: s.map(pitch), order: true, explain: `Começa no baixo e segue o ciclo ${c.join(' ')}: ${s.join(' ')}.` } },
        'bass-line': (r) => { const s = spellScale(pick(r, ['C', 'G', 'D', 'F', 'A']), 'major'); const bass = [s[0], s[6], s[5], s[4]]; return withShowcase({ t: 'build', question: `Que linha o baixo faz em ${s[0]}, ${s[4]}/${s[6]}, ${s[5]}m, ${s[0]}/${s[4]}?`, pieces: shuffle(r, bass), answer: bass, explain: `Sem barra, o baixo é a tônica. Com barra, é a nota depois dela: ${bass.join(' ')}, uma escada descendo.` }, chordClips([s[0], `${s[4]}/${s[6]}`, `${s[5]}m`, `${s[0]}/${s[4]}`])) },
        listen: (r) => { const m = int(r, 57, 63); const moves = r() < 0.5; const upper = blockChord(m); return choice(r, 'O acorde é o mesmo nas duas vezes. E o baixo, mudou?', moves ? 'Mudou' : 'Ficou igual', ['Mudou', 'Ficou igual'], moves ? 'Na segunda vez a terça foi para o baixo: é a 1ª inversão.' : 'A tônica ficou embaixo nas duas vezes.', [[m - 12, ...upper], [moves ? m - 8 : m - 12, ...upper]], 0.9) },
      },
    },
  ],
}

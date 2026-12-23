import { DEGREES, FLATS, harmonicField, mod12 } from '../../music/escalas'
import { choice, int, KEYS, pick, shuffle } from './ajuda'
import type { Theme } from './tipos'

export const acordes: Theme = {
  id: 'acordes', nome: 'Acordes', cor: '#ff8a2a', objetivo: 'Empilhar notas e descobrir quais acordes moram juntos.',
  lessons: [
    {
      id: 't-triades', titulo: 'Tríades', resumo: '4 mais 3 é alegre, 3 mais 4 é triste', icon: 'amp', patch: 'losango',
      cartoes: [
        { titulo: 'Três notas empilhadas', texto: ['Acorde maior: 4 semitons e depois 3. Dó maior é 0, 4, 7: C E G.', 'Troque a ordem, 3 e depois 4, e vira menor: 0, 3, 7. Uma nota desce um semitom e o clima muda.', 'Com 3 e 3 é o diminuto, tenso. Com 4 e 4 é o aumentado, estranho.'], demo: { t: 'relogio', notas: [0, 4, 7], ligar: 'poligono' }, ouvir: [{ nome: 'Maior', clip: [[60, 64, 67]] }, { nome: 'Menor', clip: [[60, 63, 67]] }, { nome: 'Diminuto', clip: [[60, 63, 66]] }, { nome: 'Aumentado', clip: [[60, 64, 68]] }] },
      ],
      perguntas: {
        montar: (r) => { const a = int(r, 0, 11); const m = r() < 0.5; return { t: 'teclado', pergunta: `Monte o acorde de ${FLATS[a]} ${m ? 'menor' : 'maior'}`, alvo: [a, a + (m ? 3 : 4), a + 7].map(mod12), ordem: false, explica: `Da tônica, ${m ? '3 e depois 4' : '4 e depois 3'} semitons.` } },
        ouvir: (r) => { const [nome, d] = pick(r, [['Maior', [0, 4, 7]], ['Menor', [0, 3, 7]], ['Diminuto', [0, 3, 6]]] as [string, number[]][]); const a = int(r, 52, 63); return choice(r, 'Que tipo de acorde é este?', nome, ['Maior', 'Menor', 'Diminuto'], { Maior: 'Terça de 4 semitons: aberto.', Menor: 'Terça de 3 semitons: fechado.', Diminuto: 'A quinta também encolheu: instável.' }[nome]!, [d.map((x) => a + x), ...d.map((x) => [a + x]), d.map((x) => a + x)]) },
        relogio: (r) => { const a = int(r, 0, 11); return { t: 'relogio', pergunta: `Marque as notas de ${FLATS[a]} maior no relógio`, alvo: [a, a + 4, a + 7].map(mod12), dado: [a], explica: `${a}, ${a} + 4 e ${a} + 7. O triângulo é sempre o mesmo, só gira.` } },
        'maior-para-menor': (r) => choice(r, 'O que muda de um acorde maior para o menor?', 'A nota do meio desce um semitom', ['A nota de cima sobe um tom', 'A tônica muda', 'Entra uma quarta nota'], 'Só a terça muda: de 4 para 3 semitons.'),
      },
    },
    {
      id: 't-campo', titulo: 'Campo harmônico', resumo: 'Os sete acordes que combinam', icon: 'ingresso', patch: 'hexagono',
      cartoes: [
        { titulo: 'Um acorde por degrau', texto: ['Monte uma tríade em cada nota da escala, usando só notas dela. Sai sempre a mesma ordem: maior, menor, menor, maior, maior, menor, diminuto.', 'Em Dó: C Dm Em F G Am B°. Em Sol: G Am Bm C D Em F♯°.', 'Por isso, olhando os acordes, dá para adivinhar o tom.'], demo: { t: 'passos', escala: 'maior', tonica: 'G' } },
      ],
      perguntas: {
        grau: (r) => { const k = pick(r, KEYS); const f = harmonicField(k); const i = pick(r, [1, 2, 3, 4, 5]); return choice(r, `Em ${k} maior, qual acorde é o ${DEGREES[i]}?`, f[i], [f[(i + 1) % 6], f[(i + 2) % 6], f[i].endsWith('m') ? f[i].slice(0, -1) : `${f[i]}m`, f[0]], `Campo de ${k}: ${f.join(' ')}.`) },
        'qual-tom': (r) => { const k = pick(r, ['C', 'G', 'D', 'A', 'E']); const f = harmonicField(k); const p = pick(r, [[0, 4, 5, 3], [0, 3, 4, 0], [5, 3, 0, 4], [0, 5, 3, 4]]); return choice(r, `Uma música usa ${p.map((i) => f[i]).filter((x, i, a) => a.indexOf(x) === i).join(', ')}. Em que tom maior ela está?`, k, ['C', 'G', 'D', 'A', 'E', 'F'].filter((x) => { const g = harmonicField(x); return !p.every((i) => g.includes(f[i])) }), `Todos moram no campo de ${k}: ${f.join(' ')}.`) },
        intruso: (r) => { const k = pick(r, KEYS.slice(0, 6)); const f = harmonicField(k); const out = pick(r, KEYS.slice(0, 6).flatMap(harmonicField).filter((x) => !f.includes(x) && !x.endsWith('°'))); return choice(r, `Qual acorde não pertence ao tom de ${k} maior?`, out, f.slice(0, 6), `O campo de ${k} é ${f.join(' ')}. ${out} é de fora.`) },
        tipos: (r) => ({ t: 'montar', pergunta: 'Monte a ordem dos tipos de acorde no campo maior', pecas: shuffle(r, ['maior', 'maior', 'maior', 'menor', 'menor', 'menor', 'diminuto']), certa: ['maior', 'menor', 'menor', 'maior', 'maior', 'menor', 'diminuto'], explica: 'I, IV e V são maiores. ii, iii e vi são menores. O vii é diminuto.' }),
      },
    },
  ],
}

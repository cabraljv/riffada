import { accidentals, FIFTHS, FLATS, harmonicField, MAJOR_KEYS, mod12, pitch, spellScale } from '../../music/escalas'
import { both, caminho, choice, cifras, com, int, KEYS, pick, plural, raiz, run, shuffle } from './ajuda'
import type { Theme } from './tipos'

export const tons: Theme = {
  id: 'tons', nome: 'Tons', cor: '#9b6bff', objetivo: 'O que quer dizer uma música estar "em Sol", e como mudar isso.',
  lessons: [
    {
      id: 't-quintas', titulo: 'Círculo das quintas', resumo: 'O mapa de todos os tons, de 7 em 7', icon: 'vinil', patch: 'circulo',
      cartoes: [
        { titulo: 'De sete em sete', texto: ['Saia de Dó e some 7: Sol. Mais 7: Ré. Mais 7: Lá. Você passa por todas as doze notas antes de voltar, porque 7 e 12 não têm divisor em comum.', 'Cada passo para a direita acrescenta um sustenido à escala. Para a esquerda, um bemol.'], demo: { t: 'relogio', notas: [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5], ligar: 'quintas' }, ouvir: [{ nome: 'De 7 em 7: todas as doze', clip: Array.from({ length: 13 }, (_, i) => [60 + mod12(i * 7)]), passo: 0.4, risca: true }, { nome: 'De 3 em 3: só quatro', clip: [0, 3, 6, 9, 0].map((x) => [60 + x]), passo: 0.4, risca: true }, { nome: 'De 4 em 4: só três', clip: [0, 4, 8, 0].map((x) => [60 + x]), passo: 0.4, risca: true }] },
        { titulo: 'Contando acidentes', texto: ['Dó tem zero. Sol tem 1 sustenido, Ré tem 2, Lá tem 3. Do outro lado, Fá tem 1 bemol, Si♭ tem 2, Mi♭ tem 3.', 'E uma surpresa: sete notas seguidas do círculo, F C G D A E B, são exatamente a escala de Dó maior.'], demo: { t: 'quintas' } },
      ],
      perguntas: {
        acidentes: (r) => { const k = pick(r, MAJOR_KEYS.filter((x) => x !== 'C')); const n = accidentals(k); return com(choice(r, `Quantos acidentes tem ${k} maior?`, plural(Math.abs(n), n > 0 ? 'sustenido' : 'bemol', n > 0 ? 'sustenidos' : 'bemóis'), [1, 2, 3, 4, 5].flatMap((x) => [plural(x, 'sustenido', 'sustenidos'), plural(x, 'bemol', 'bemóis')]), `${k} está a ${plural(Math.abs(n), 'passo', 'passos')} de Dó no círculo: ${spellScale(k, 'maior').join(' ')}.`), { clip: run(raiz(k), 'maior'), passo: 0.26 }) },
        'quinta-acima': (r) => { const i = int(r, 2, 10); return { t: 'relogio', pergunta: `Marque a quinta acima de ${FIFTHS[i]}`, alvo: [pitch(FIFTHS[i + 1])], dado: [pitch(FIFTHS[i])], explica: `${FIFTHS[i]} mais 7 semitons é ${FIFTHS[i + 1]}.` } },
        'por-que-doze': (r) => com(choice(r, 'Por que andar de 7 em 7 passa por todas as doze notas?', 'Porque 7 e 12 não têm divisor em comum', ['Porque 7 é ímpar', 'Porque existem 7 teclas brancas', 'Porque 7 é mais da metade de 12'], 'De 3 em 3 você só visita 4 notas, porque 3 divide 12. O 7 não divide nem compartilha divisor, então só volta depois das doze.'), { clip: Array.from({ length: 13 }, (_, i) => [60 + mod12(i * 7)]), passo: 0.22 }),
        sequencia: (r) => { const i = int(r, 2, 7); const s = FIFTHS.slice(i, i + 4); return com({ t: 'montar', pergunta: `Continue o círculo das quintas a partir de ${s[0]}`, pecas: shuffle(r, s.slice(1)), certa: s.slice(1), explica: `Sempre mais 7: ${s.join(', ')}.` }, cifras(s, { passo: 0.5 })) },
      },
    },
    {
      id: 't-graus', titulo: 'Graus', resumo: 'Tônica, tensão e a volta para casa', icon: 'garagem', patch: 'escudo',
      cartoes: [
        { titulo: 'Números em vez de nomes', texto: ['Numere as notas da escala de I a VII. O I é a casa. O V é a tensão que quer voltar para casa. O IV é o passeio.', 'Pensando em graus, uma música vira receita: I V vi IV é a mesma em qualquer tom.'], demo: { t: 'vozes' }, ouvir: [{ nome: 'I IV V I em Dó', nomes: ['I: C', 'IV: F', 'V: G', 'I: C'], clip: [[48, 60, 64, 67], [53, 60, 65, 69], [55, 59, 62, 67], [48, 60, 64, 67]] }, { nome: 'I V vi IV em Sol', nomes: ['I: G', 'V: D', 'vi: Em', 'IV: C'], clip: [[43, 59, 62, 67], [50, 57, 62, 66], [52, 59, 64, 67], [48, 60, 64, 67]] }, { nome: 'I V vi IV em Dó', nomes: ['I: C', 'V: G', 'vi: Am', 'IV: F'], clip: caminho([0, 4, 5, 3]) }] },
      ],
      perguntas: {
        'nome-da-nota': (r) => { const k = pick(r, KEYS); const i = pick(r, [1, 2, 3, 4, 5]); const s = spellScale(k, 'maior'); return com(choice(r, `Qual é a ${i + 1}ª nota (grau ${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][i]}) de ${k} maior?`, s[i], s.filter((_, j) => j !== i), `${s.map((n, j) => (j === i ? `[${n}]` : n)).join(' ')}.`), { clip: run(raiz(k), 'maior').slice(0, i + 1), passo: 0.3 }) },
        'tocar-quinto': (r) => { const k = pick(r, KEYS); return { t: 'teclado', pergunta: `Toque o V grau de ${k} maior`, alvo: [mod12(pitch(k) + 7)], ordem: false, dado: [pitch(k)], explica: `O quinto grau está 7 semitons acima: ${spellScale(k, 'maior')[4]}.` } },
        'ouvir-cadencia': (r) => { const home = r() < 0.5; return choice(r, 'Essa sequência termina em casa ou fica no ar?', home ? 'Termina em casa' : 'Fica no ar', ['Termina em casa', 'Fica no ar'], home ? 'O último acorde é o I: descansa.' : 'Parou no V: o ouvido pede a volta.', [[48, 60, 64, 67], [53, 60, 65, 69], ...(home ? [[55, 59, 62, 67], [48, 60, 64, 67]] : [[48, 60, 64, 67], [55, 59, 62, 67]])]) },
      },
    },
    {
      id: 't-transpor', titulo: 'Trocar de tom', resumo: 'Somar o mesmo número em tudo', icon: 'van', patch: 'faixa',
      cartoes: [
        { titulo: 'Uma soma só', texto: ['Transpor é somar a mesma distância a todas as notas. De Dó para Ré são 2: então C F G vira D G A.', 'As distâncias entre os acordes não mudam, por isso a música continua a mesma. É o que o botão de tom faz na página de músicas.', 'Capotraste é a mesma conta na guitarra: na casa 2, tudo soa 2 semitons acima.'], demo: { t: 'transpor' } },
      ],
      perguntas: {
        sequencia: (r) => { const a = pick(r, ['C', 'G', 'D', 'A']); const b = pick(r, ['C', 'G', 'D', 'A', 'E', 'F'].filter((x) => x !== a)); const from = [0, 4, 5, 3].map((i) => harmonicField(a)[i]); const to = [0, 4, 5, 3].map((i) => harmonicField(b)[i]); return com({ t: 'montar', pergunta: `Passe ${from.join(' ')} de ${a} para ${b}`, pecas: shuffle(r, to), certa: to, explica: `Some ${mod12(pitch(b) - pitch(a))} semitons a cada um: ${to.join(' ')}.` }, cifras([...from, ...to], { passo: 0.5 })) },
        capotraste: (r) => { const c = int(r, 1, 5); const shape = pick(r, ['C', 'G', 'D', 'A', 'E']); const s = mod12(pitch(shape) + c); return com(choice(r, `Capotraste na casa ${c}, forma de ${shape}. Que acorde soa?`, FLATS[s], [FLATS[mod12(s + 1)], FLATS[mod12(s - 1)], FLATS[mod12(s + 2)], shape], `${shape} mais ${c} é ${both(s)}.`), cifras([shape, FLATS[s]])) },
        semitons: (r) => { const a = int(r, 0, 11); const b = mod12(a + int(r, 1, 11)); return com({ t: 'numero', pergunta: `Para passar de ${FLATS[a]} para ${FLATS[b]}, quantos semitons você soma?`, certa: mod12(b - a), explica: `No relógio, de ${a} até ${b} são ${mod12(b - a)}.` }, [[60 + a], [60 + a + mod12(b - a)]]) },
      },
    },
  ],
}

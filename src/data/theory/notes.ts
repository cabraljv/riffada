import { FLATS, mod12, SHARPS } from '../../music/scales'
import { both, choice, withShowcase, hz, int, pick, run, tex } from './helpers'
import type { Theme } from './types'

export const notesTheme: Theme = {
  id: 'notes', name: 'Notas', color: '#2cc5a5', objective: 'Os doze sons que existem e o que faz um ser mais agudo que o outro.',
  lessons: [
    {
      id: 't-twelve', title: 'Doze sons', summary: 'Sete nomes e cinco vizinhos', icon: 'piano', patch: 'shield',
      cards: [
        { title: 'Só existem doze', text: ['Dó, Ré, Mi, Fá, Sol, Lá, Si. Em cifra: C, D, E, F, G, A, B. São as teclas brancas.', 'Entre elas moram cinco teclas pretas. Subindo um degrau você põe ♯ (sustenido), descendo põe ♭ (bemol). O mesmo som pode ter dois nomes: C♯ e D♭ são a mesma tecla.'], demo: { t: 'piano', notes: [0, 2, 4, 5, 7, 9, 11] }, listen: [{ name: 'As sete brancas', clip: run(60, 'major'), step: 0.34 }, { name: 'As doze, uma por uma', clip: Array.from({ length: 13 }, (_, i) => [60 + i]), step: 0.22 }, { name: 'C♯ na subida, D♭ na descida', clip: [[60], [61], [62], [], [62], [61], [60]], step: 0.45 }] },
        { title: 'Onde falta a tecla preta', text: ['Entre Mi e Fá não há preta. Entre Si e Dó também não. Esses pares já são vizinhos colados.', 'Guarde essa assimetria: é ela que dá forma às escalas.'], demo: { t: 'piano', notes: [4, 5, 11, 0] }, listen: [{ name: 'Mi e Fá, colados', clip: [[64], [65], [64], [65]], step: 0.36 }, { name: 'Si e Dó, colados', clip: [[71], [72], [71], [72]], step: 0.36 }, { name: 'Dó e Ré, com a preta no meio', clip: [[60], [61], [62], [61], [60]], step: 0.36 }, { name: 'Mi e Fá num riff', clip: [[40], [40], [40, 47, 52], [40], [40], [41, 48, 53], [], [40, 47, 52]], step: 0.2, voice: 'metal', muted: true, drums: 'metal', beatLength: 0.4 }] },
      ],
      questions: {
        key: (r) => { const p = int(r, 0, 11); const name = r() < 0.5 ? SHARPS[p] : FLATS[p]; return { t: 'keyboard', question: `Toque a nota ${name}`, target: [p], order: false, explain: `${both(p)} fica ali.` } },
        enharmonic: (r) => { const p = pick(r, [1, 3, 6, 8, 10]); return withShowcase(choice(r, `Qual é o outro nome de ${SHARPS[p]}?`, FLATS[p], [1, 3, 6, 8, 10].map((x) => FLATS[x]), `${SHARPS[p]} é um degrau acima de ${SHARPS[p - 1]}, e ${FLATS[p]} é um degrau abaixo de ${SHARPS[mod12(p + 1)]}. A tecla é a mesma.`), [[59 + p], [60 + p], [61 + p], [60 + p]]) },
        'no-black-key': (r) => withShowcase(choice(r, 'Entre quais notas não existe tecla preta?', pick(r, ['Mi e Fá', 'Si e Dó']), ['Dó e Ré', 'Fá e Sol', 'Lá e Si', 'Ré e Mi', 'Sol e Lá'], 'Mi com Fá e Si com Dó já são vizinhos: não cabe nada no meio.'), [[64], [65], [], [71], [72]]),
        letter: (r) => { const p = pick(r, [0, 2, 4, 5, 7, 9, 11]); const n: Record<number, string> = { 0: 'Dó', 2: 'Ré', 4: 'Mi', 5: 'Fá', 7: 'Sol', 9: 'Lá', 11: 'Si' }; return withShowcase(choice(r, `Na cifra, ${n[p]} é qual letra?`, SHARPS[p], ['C', 'D', 'E', 'F', 'G', 'A', 'B'], 'A ordem das letras começa em Lá: A é Lá, B é Si, C é Dó.'), [[60 + p]]) },
      },
    },
    {
      id: 't-octave', title: 'Som é número', summary: 'Frequência, oitava e a raiz doze de dois', icon: 'tuningFork', patch: 'circle',
      cards: [
        { title: 'Agudo é vibrar mais', text: ['Uma nota é algo vibrando muitas vezes por segundo. Essa contagem é a frequência, em hertz. O Lá do diapasão vibra 440 vezes.', 'Dobre a frequência e você ouve a mesma nota, mais aguda. Isso é uma oitava: 220, 440, 880.'], demo: { t: 'wave' }, listen: [{ name: 'Lá 220 e Lá 440', clip: [[57], [69], [57, 69], []], step: 0.7 }, { name: '110, 220, 440, 880', clip: [[45], [57], [69], [81]], step: 0.6 }] },
        { title: 'Doze passos iguais', text: ['A oitava é dividida em doze passos, e todos multiplicam a frequência pelo mesmo número. Depois dos doze, ela tem que dobrar:', tex`$$x^{12} = 2 \\ x = \sqrt[12]{2} \approx \dest{1,0595}$$`, 'Para achar qualquer nota, parta do Lá de 440 Hz e suba $n$ passos:', tex`$$f = 440 \times 2^{\frac{n}{12}}$$ Três passos acima, $n = 3$, dá 523 Hz: é o Dó.`], demo: { t: 'semitones' } },
      ],
      questions: {
        'octave-hz': (r) => { const f = pick(r, [110, 220, 440, 330, 262, 196]); const up = r() < 0.5; return withShowcase({ t: 'number', question: `Uma nota vibra a ${f} Hz. Quantos hertz tem a oitava ${up ? 'de cima' : 'de baixo'}?`, answer: up ? f * 2 : f / 2, suffix: 'Hz', explain: `Oitava ${up ? 'acima dobra' : 'abaixo divide por dois'}: ${up ? tex`$${f} \times 2 = \dest{${f * 2}}$` : tex`$\frac{${f}}{2} = \dest{${f / 2}}$`}.` }, [[hz(f)], [hz(up ? f * 2 : f / 2)], [hz(f), hz(up ? f * 2 : f / 2)]]) },
        'up-octaves': (r) => { const k = int(r, 2, 4); return withShowcase({ t: 'number', question: `Partindo de 110 Hz, quantos hertz depois de subir ${k} oitavas?`, answer: 110 * 2 ** k, suffix: 'Hz', explain: tex`Cada oitava dobra: $110 \times 2^{${k}} = \dest{${110 * 2 ** k}}$.` }, Array.from({ length: k + 1 }, (_, i) => [45 + 12 * i])) },
        'twelfth-root': (r) => withShowcase(choice(r, 'Por que cada semitom multiplica a frequência por cerca de 1,0595?', 'Porque doze vezes isso, multiplicando, dá 2', ['Porque 1,0595 × 12 dá 440', 'Porque é a metade de um tom', 'Porque foi medido no primeiro piano'], tex`Multiplicado por ele mesmo doze vezes, dá exatamente uma oitava: $1,0595^{12} \approx \dest{2}$.`), { clip: Array.from({ length: 13 }, (_, i) => [57 + i]), step: 0.18 }),
        'hear-higher': (r) => { const a = int(r, 52, 70); const d = pick(r, [-9, -7, -5, 4, 7, 9]); return choice(r, 'Ouça as duas notas. A segunda é mais aguda ou mais grave?', d > 0 ? 'Mais aguda' : 'Mais grave', ['Mais aguda', 'Mais grave', 'Igual'], d > 0 ? 'A segunda vibra mais rápido.' : 'A segunda vibra mais devagar.', [[a], [a + d]]) },
        'hear-octave': (r) => { const a = int(r, 50, 62); const oct = r() < 0.5; const b = a + (oct ? 12 : pick(r, [10, 11, 13, 9])); return choice(r, 'É uma oitava?', oct ? 'Sim, é a mesma nota' : 'Não', ['Sim, é a mesma nota', 'Não'], oct ? 'As duas se fundem: uma vibra exatamente o dobro da outra.' : `Aqui são ${b - a} semitons, e a oitava tem 12.`, [[a], [b], [a, b]]) },
      },
    },
  ],
}

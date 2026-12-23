import { FLATS, mod12, SHARPS } from '../../music/escalas'
import { both, choice, int, pick } from './ajuda'
import type { Theme } from './tipos'

export const notas: Theme = {
  id: 'notas', nome: 'Notas', cor: '#2cc5a5', objetivo: 'Os doze sons que existem e o que faz um ser mais agudo que o outro.',
  lessons: [
    {
      id: 't-doze', titulo: 'Doze sons', resumo: 'Sete nomes e cinco vizinhos', icon: 'piano', patch: 'escudo',
      cartoes: [
        { titulo: 'Só existem doze', texto: ['Dó, Ré, Mi, Fá, Sol, Lá, Si. Em cifra: C, D, E, F, G, A, B. São as teclas brancas.', 'Entre elas moram cinco teclas pretas. Subindo um degrau você põe ♯ (sustenido), descendo põe ♭ (bemol). O mesmo som pode ter dois nomes: C♯ e D♭ são a mesma tecla.'], demo: { t: 'piano', notas: [0, 2, 4, 5, 7, 9, 11] } },
        { titulo: 'Onde falta a tecla preta', texto: ['Entre Mi e Fá não há preta. Entre Si e Dó também não. Esses pares já são vizinhos colados.', 'Guarde essa assimetria: é ela que dá forma às escalas.'], demo: { t: 'piano', notas: [4, 5, 11, 0] } },
      ],
      perguntas: {
        tecla: (r) => { const p = int(r, 0, 11); const nome = r() < 0.5 ? SHARPS[p] : FLATS[p]; return { t: 'teclado', pergunta: `Toque a nota ${nome}`, alvo: [p], ordem: false, explica: `${both(p)} fica ali.` } },
        enarmonia: (r) => { const p = pick(r, [1, 3, 6, 8, 10]); return choice(r, `Qual é o outro nome de ${SHARPS[p]}?`, FLATS[p], [1, 3, 6, 8, 10].map((x) => FLATS[x]), `${SHARPS[p]} é um degrau acima de ${SHARPS[p - 1]}, e ${FLATS[p]} é um degrau abaixo de ${SHARPS[mod12(p + 1)]}. A tecla é a mesma.`) },
        'sem-preta': (r) => choice(r, 'Entre quais notas não existe tecla preta?', pick(r, ['Mi e Fá', 'Si e Dó']), ['Dó e Ré', 'Fá e Sol', 'Lá e Si', 'Ré e Mi', 'Sol e Lá'], 'Mi com Fá e Si com Dó já são vizinhos: não cabe nada no meio.'),
        cifra: (r) => { const p = pick(r, [0, 2, 4, 5, 7, 9, 11]); const n: Record<number, string> = { 0: 'Dó', 2: 'Ré', 4: 'Mi', 5: 'Fá', 7: 'Sol', 9: 'Lá', 11: 'Si' }; return choice(r, `Na cifra, ${n[p]} é qual letra?`, SHARPS[p], ['C', 'D', 'E', 'F', 'G', 'A', 'B'], 'A ordem das letras começa em Lá: A é Lá, B é Si, C é Dó.') },
      },
    },
    {
      id: 't-oitava', titulo: 'Som é número', resumo: 'Frequência, oitava e a raiz doze de dois', icon: 'diapasao', patch: 'circulo',
      cartoes: [
        { titulo: 'Agudo é vibrar mais', texto: ['Uma nota é algo vibrando muitas vezes por segundo. Essa contagem é a frequência, em hertz. O Lá do diapasão vibra 440 vezes.', 'Dobre a frequência e você ouve a mesma nota, mais aguda. Isso é uma oitava: 220, 440, 880.'], demo: { t: 'onda' }, ouvir: [{ nome: 'Lá 220 e Lá 440', clip: [[57], [69], [57, 69]] }] },
        { titulo: 'Doze passos iguais', texto: ['A oitava é dividida em doze passos que multiplicam sempre pelo mesmo número. Doze multiplicações têm que dar 2, então cada passo vale a raiz doze de 2, cerca de 1,0595.', 'Fórmula: f = 440 × 2^(n/12), em que n é quantos degraus você está acima do Lá.'] },
      ],
      perguntas: {
        'oitava-hz': (r) => { const f = pick(r, [110, 220, 440, 330, 262, 196]); const up = r() < 0.5; return { t: 'numero', pergunta: `Uma nota vibra a ${f} Hz. Quantos hertz tem a oitava ${up ? 'de cima' : 'de baixo'}?`, certa: up ? f * 2 : f / 2, sufixo: 'Hz', explica: `Oitava ${up ? 'acima dobra' : 'abaixo divide por dois'}: ${f} ${up ? '× 2' : '÷ 2'} = ${up ? f * 2 : f / 2}.` } },
        'subir-oitavas': (r) => { const k = int(r, 2, 4); return { t: 'numero', pergunta: `Partindo de 110 Hz, quantos hertz depois de subir ${k} oitavas?`, certa: 110 * 2 ** k, sufixo: 'Hz', explica: `Cada oitava dobra: 110 × 2^${k} = ${110 * 2 ** k}.` } },
        'raiz-doze': (r) => choice(r, 'Por que cada semitom multiplica a frequência por cerca de 1,0595?', 'Porque doze vezes isso, multiplicando, dá 2', ['Porque 1,0595 × 12 dá 440', 'Porque é a metade de um tom', 'Porque foi medido no primeiro piano'], '1,0595 multiplicado por ele mesmo doze vezes dá 2, que é exatamente uma oitava.'),
        'ouvir-aguda': (r) => { const a = int(r, 52, 70); const d = pick(r, [-9, -7, -5, 4, 7, 9]); return choice(r, 'Ouça as duas notas. A segunda é mais aguda ou mais grave?', d > 0 ? 'Mais aguda' : 'Mais grave', ['Mais aguda', 'Mais grave', 'Igual'], d > 0 ? 'A segunda vibra mais rápido.' : 'A segunda vibra mais devagar.', [[a], [a + d]]) },
        'ouvir-oitava': (r) => { const a = int(r, 50, 62); const oct = r() < 0.5; const b = a + (oct ? 12 : pick(r, [10, 11, 13, 9])); return choice(r, 'É uma oitava?', oct ? 'Sim, é a mesma nota' : 'Não', ['Sim, é a mesma nota', 'Não'], oct ? 'As duas se fundem: uma vibra exatamente o dobro da outra.' : `Aqui são ${b - a} semitons, e a oitava tem 12.`, [[a], [b], [a, b]]) },
      },
    },
  ],
}

import { FLATS, INTERVALS, mod12, orbit, pitch, SHARPS } from '../../music/scales'
import { midiOf, both, choice, withShowcase, hz, int, pick, plural, tex } from './helpers'
import type { Theme } from './types'

export const distancesTheme: Theme = {
  id: 'distances', name: 'Distâncias', color: '#ffc629', objective: 'Medir o espaço entre duas notas. Todo o resto é feito disso.',
  lessons: [
    {
      id: 't-steps', title: 'Tom e semitom', summary: 'A menor distância e o dobro dela', icon: 'neck', patch: 'diamond',
      cards: [
        { title: 'Contando degraus', text: ['Semitom é ir para a tecla vizinha, branca ou preta. Tom são dois semitons.', 'De Dó a Ré há um tom, porque existe a preta no meio. De Mi a Fá há só um semitom.', 'Na guitarra é ainda mais simples: uma casa é um semitom.'], demo: { t: 'piano', notes: [0, 2, 4, 5] }, listen: [{ name: 'Semitom', clip: [[64], [65], [64], [65]], step: 0.4 }, { name: 'Tom', clip: [[60], [62], [60], [62]], step: 0.4 }] },
        { title: 'Meça com o dedo', text: ['Uma casa ao lado é um semitom. Pule uma e você andou um tom. Isso vale em qualquer corda e em qualquer lugar do braço.', 'Riff pesado adora o semitom: ele aperta. O tom respira. Compare os dois.'], demo: { t: 'frets' }, listen: [{ name: 'Riff de semitom', clip: [[40], [40], [41, 48, 53], [40], [40], [41, 48, 53], [40], [40]], step: 0.2, voice: 'metal', muted: true, drums: 'metal', beatLength: 0.4 }, { name: 'Riff de tom', clip: [[40], [40], [42, 49, 54], [40], [40], [42, 49, 54], [40], [40]], step: 0.2, voice: 'metal', muted: true, drums: 'metal', beatLength: 0.4 }] },
      ],
      questions: {
        'up-semitones': (r) => { const a = int(r, 0, 11); const n = pick(r, [1, 2, 2, 3, 4]); return { t: 'keyboard', question: `Suba ${plural(n, 'semitom', 'semitones')} a partir de ${SHARPS[a]}`, target: [mod12(a + n)], order: false, given: [a], explain: `${SHARPS[a]} mais ${n} é ${both(mod12(a + n))}.` } },
        'down-tones': (r) => { const a = int(r, 0, 11); const n = int(r, 1, 3); return { t: 'keyboard', question: `Desça ${plural(n, 'shift', 'keys')} a partir de ${FLATS[a]}`, target: [mod12(a - 2 * n)], order: false, given: [a], explain: `${plural(n, 'tom é', 'tons são')} ${2 * n} semitons: chega em ${both(mod12(a - 2 * n))}.` } },
        naturals: (r) => { const i = int(r, 0, 6); const w = ['C', 'D', 'E', 'F', 'G', 'A', 'B']; const d = mod12(pitch(w[(i + 1) % 7]) - pitch(w[i])); return withShowcase(choice(r, `Qual a distância de ${w[i]} até ${w[(i + 1) % 7]}?`, d === 1 ? 'Um semitom' : 'Um tom', ['Um semitom', 'Um tom', 'Um tom e meio'], d === 1 ? 'Não há tecla preta entre elas.' : 'Há uma tecla preta no meio, então são dois semitons.'), [[midiOf(w[i])], [midiOf(w[i]) + d], [midiOf(w[i])], [midiOf(w[i]) + d]]) },
        'hear-tone': (r) => { const a = int(r, 55, 68); const d = pick(r, [1, 2]); return choice(r, 'Ouça. É semitom ou tom?', d === 1 ? 'Semitom' : 'Tom', ['Semitom', 'Tom'], d === 1 ? 'Bem apertado, como o tema de Tubarão.' : 'Um passo mais folgado, como o começo da escala maior.', [[a], [a + d], [a], [a + d]]) },
      },
    },
    {
      id: 't-clock', title: 'O relógio de doze', summary: 'Somar notas é somar horas', icon: 'clock', patch: 'circle',
      cards: [
        { title: 'Depois do 11 vem o 0', text: ['Dê um número a cada nota: C é 0, C♯ é 1, até B, que é 11. Depois do 11 volta para o 0, como num relógio.', 'Subir uma distância é somar. Passou de 12? Subtraia 12. Do Lá, que é 9, suba uma quinta, que são 7:', tex`$$9 + 7 = 16 \\ 16 - 12 = \dest{4}$$ O 4 é o Mi.`, 'O nome disso na matemática é aritmética módulo 12.'], demo: { t: 'sum', from: 9, advance: 7 } },
      ],
      questions: {
        sum: (r) => { const a = int(r, 4, 11); const b = int(r, 3, 11); return withShowcase({ t: 'number', question: `Quanto é ${a} + ${b} no relógio de 12 notas?`, answer: mod12(a + b), explain: a + b >= 12 ? tex`$${a} + ${b} = ${a + b}$, e $${a + b} - 12 = \dest{${a + b - 12}}$.` : tex`$${a} + ${b} = \dest{${a + b}}$, que ainda cabe no relógio.` }, { clip: Array.from({ length: b + 1 }, (_, i) => [60 + a + i]), step: 0.16 }) },
        mark: (r) => { const a = int(r, 0, 11); const n = pick(r, [3, 4, 5, 7, 9]); return { t: 'clock', question: `Marque a nota ${n} semitons acima de ${SHARPS[a]}`, target: [mod12(a + n)], given: [a], explain: tex`$${a} + ${n} = ${a + n}$${a + n >= 12 ? tex`, e $${a + n} - 12 = \dest{${a + n - 12}}$` : ''}: ${both(mod12(a + n))}.` } },
        orbit: (r) => { const k = pick(r, [2, 3, 4, 6]); return withShowcase({ t: 'number', question: `Pulando de ${k} em ${k} no relógio, quantas notas diferentes você visita até voltar ao começo?`, answer: orbit(k), explain: `${tex`$\frac{12}{${k}} = \dest{${orbit(k)}}$`}. ${k === 2 ? 'É a escala de tons inteiros.' : k === 3 ? 'São as notas do acorde diminuto.' : k === 4 ? 'São as notas do acorde aumentado.' : 'Só o trítono: metade do relógio.'}` }, { clip: Array.from({ length: orbit(k) + 1 }, (_, i) => [60 + i * k]), step: 0.3 }) },
        distance: (r) => { const a = int(r, 0, 11); const b = mod12(a + int(r, 1, 11)); return withShowcase({ t: 'number', question: `Quantos semitons subindo de ${SHARPS[a]} (${a}) até ${SHARPS[b]} (${b})?`, answer: mod12(b - a), explain: b >= a ? `${b} − ${a} = ${b - a}.` : `${b} − ${a} é negativo, então some 12: ${b + 12} − ${a} = ${mod12(b - a)}.` }, { clip: Array.from({ length: mod12(b - a) + 1 }, (_, i) => [60 + a + i]), step: 0.16 }) },
      },
    },
    {
      id: 't-intervals', title: 'Intervalos', summary: 'O nome de cada distância e a cara de cada uma', icon: 'headphones', patch: 'hexagon',
      cards: [
        { title: 'Distâncias com nome', text: ['3 semitons é a terça menor, 4 é a terça maior. 5 é a quarta, 7 é a quinta, 12 é a oitava.', 'Cada uma tem personalidade: a quinta é sólida, a terça maior é alegre, a menor é triste e o trítono, com 6, incomoda.'], demo: { t: 'intervals' } },
        { title: 'Por que a quinta soa firme', text: ['Quando duas notas vibram em proporção simples, as ondas se encaixam. A quinta é quase 3 para 2: a cada três vibrações de uma, a outra faz duas.', tex`$$2^{\frac{7}{12}} \approx \dest{1,498} \approx \frac{3}{2}$$ A quinta, em sete passos: coladinha em 3 para 2.`, tex`$$2^{\frac{6}{12}} = \sqrt{2} \approx 1,414$$ O trítono, em seis: não encaixa em nada.`, 'É por isso que power chord, só tônica e quinta, aguenta distorção.'], demo: { t: 'wave-fit' } },
      ],
      questions: {
        name: (r) => { const n = int(r, 1, 11); return withShowcase(choice(r, `Como se chama a distância de ${plural(n, 'semitom', 'semitones')}?`, INTERVALS[n], INTERVALS.slice(1, 12), `${plural(n, 'semitom é', 'semitons são')} uma ${INTERVALS[n]}.`.replace('uma trítono', 'um trítono')), [[52], [52 + n], [52, 52 + n]]) },
        semitones: (r) => { const n = pick(r, [3, 4, 5, 7, 9, 10]); return withShowcase({ t: 'number', question: `Quantos semitons tem uma ${INTERVALS[n]}?`, answer: n, explain: `Uma ${INTERVALS[n]} tem ${n} semitons.` }, [[52], [52 + n], [52, 52 + n]]) },
        play: (r) => { const a = int(r, 0, 11); const n = pick(r, [3, 4, 5, 7]); return { t: 'keyboard', question: `Toque a ${INTERVALS[n]} acima de ${SHARPS[a]}`, target: [mod12(a + n)], order: false, given: [a], explain: `${n} semitons acima de ${SHARPS[a]} está ${both(mod12(a + n))}.` } },
        listen: (r) => { const set = pick(r, [[3, 4], [4, 7], [6, 7], [5, 7], [3, 7, 12], [4, 6, 12]]); const n = pick(r, set); const a = int(r, 52, 64); return choice(r, 'Que intervalo é este?', INTERVALS[n], set.map((x) => INTERVALS[x]), `São ${n} semitons: ${INTERVALS[n]}.`, [[a], [a + n], [a, a + n]]) },
      },
    },
    {
      id: 't-harmonics', title: 'Harmônicos', summary: 'O acorde escondido em cada nota', icon: 'guitar', patch: 'pick',
      cards: [
        { title: 'Uma nota é uma família', text: ['Uma corda vibra inteira, mas também em metades, em terços, em quartos, tudo ao mesmo tempo. Cada pedaço soma um som mais agudo ao da corda inteira. São os harmônicos.', 'A conta é multiplicar. O harmônico de número $n$ vibra $n$ vezes mais rápido que a corda inteira:', tex`$$f_n = n \times 110\,\text{ Hz}$$ O 1º é a própria nota, 110. Depois vêm 220, 330, 440. Toque em cada número e ouça.`], demo: { t: 'string' } },
        { title: 'Um acorde de graça', text: ['Do 2º ao 6º harmônico de um Dó aparecem Dó, Sol, Dó, Mi, Sol. É o acorde de Dó maior, dentro de uma nota só.', 'Cada instrumento reforça uns harmônicos e esconde outros. Essa mistura é o timbre: é por ela que a flauta e a guitarra soam diferentes na mesma nota.'], demo: { t: 'clock', notes: [0, 4, 7], start: 'polygon' }, listen: [{ name: 'Do 1º ao 6º em Dó', clip: [[48], [60], [67], [72], [76], [79]] }, { name: 'Um em cima do outro', clip: [[48], [48, 60], [48, 60, 67], [48, 60, 67, 72], [48, 60, 67, 72, 76], [48, 60, 67, 72, 76, 79]], step: 0.6 }] },
        { title: 'O segredo do power chord', text: ['A distorção inventa sons novos, com a soma e a diferença das frequências que entram. Tônica em 100 Hz com quinta em 150:', tex`$$150 - 100 = \dest{50}$$ A mesma tônica, uma oitava abaixo. O acorde engorda sem sujar.`, tex`$$125 - 100 = 25$$ Com a terça maior nasce um som que não se encaixa. É por isso que acorde cheio com muita distorção embola.`], demo: { t: 'distortion' } },
      ],
      questions: {
        frequency: (r) => { const f = pick(r, [80, 100, 110, 150, 220]); const k = int(r, 2, 6); return withShowcase({ t: 'number', question: `Uma corda vibra a ${f} Hz. Quantos hertz tem o ${k}º harmônico?`, answer: f * k, suffix: 'Hz', explain: tex`É só multiplicar: $${f} \times ${k} = \dest{${f * k}}$.` }, [[hz(f)], [hz(f * k)], [hz(f), hz(f * k)]]) },
        note: (r) => { const a = int(r, 0, 11); const k = pick(r, [3, 5, 6]); const p = mod12(a + Math.round(12 * Math.log2(k))); return { t: 'keyboard', question: `Que nota é o ${k}º harmônico de ${FLATS[a]}?`, target: [p], order: false, given: [a], explain: `${{ 3: 'Três vezes a frequência é uma oitava mais uma quinta', 5: 'Cinco vezes a frequência são duas oitavas mais uma terça maior', 6: 'Seis vezes é o dobro de três: a mesma quinta, uma oitava acima' }[k]}. Dá ${both(p)}.` } },
        multiple: (r) => { const f = pick(r, [80, 100, 110, 120]); const k = int(r, 2, 5); return withShowcase(choice(r, `Qual destas frequências é um harmônico de ${f} Hz?`, `${f * k} Hz`, [1.5, 2.5, 3.5, 4.5].map((x) => `${f * x} Hz`), tex`Harmônico é múltiplo inteiro: $\frac{${f * k}}{${f}} = \dest{${k}}$. As outras divisões dão número quebrado.`), [[hz(f)], [hz(f * k)], [hz(f), hz(f * k)]]) },
        difference: (r) => { const f = pick(r, [80, 100, 110, 120, 200, 220]); return withShowcase({ t: 'number', question: `Power chord com distorção: tônica em ${f} Hz e quinta em ${f * 1.5} Hz. Que frequência nasce da diferença?`, answer: f / 2, suffix: 'Hz', explain: tex`$${f * 1.5} - ${f} = \dest{${f / 2}}$, metade da tônica: a mesma nota, uma oitava abaixo.` }, { clip: [[hz(f), hz(f * 1.5)], [], [hz(f / 2)]], step: 0.7, voice: 'metal' }) },
        'why-fifth': (r) => withShowcase(choice(r, 'Por que o power chord soa firme com distorção?', 'Porque os sons que a distorção cria caem em cima da tônica', ['Porque só tem notas graves', 'Porque a quinta não tem harmônicos', 'Porque a distorção apaga a terça'], 'Soma e diferença da tônica com a quinta reforçam o próprio acorde. Com a terça, elas caem em lugares que atrapalham.'), { clip: [[45, 52, 57], [], [45, 49, 57]], step: 0.7, voice: 'metal', names: ['com quinta', 'com terça'] }),
      },
    },
  ],
}

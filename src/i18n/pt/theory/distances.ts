import type { Texts } from '../..'
import { plural, tex } from '../../shape'

const semitons = (n: number) => plural(n, 'semitom', 'semitons')

export const distances: Texts['theory']['distances'] = {
  name: 'Distâncias', objective: 'Medir o espaço entre duas notas. Todo o resto é feito disso.',
  lessons: {
    't-steps': {
      title: 'Tom e semitom', summary: 'A menor distância e o dobro dela',
      cards: {
        first: {
          title: 'Contando degraus',
          text: [
            'Semitom é ir para a tecla vizinha, branca ou preta. Tom são dois semitons.',
            'De Dó a Ré há um tom, porque existe a preta no meio. De Mi a Fá há só um semitom.',
            'Na guitarra é ainda mais simples: uma casa é um semitom.',
          ],
          listen: ['Semitom', 'Tom'],
        },
        second: {
          title: 'Meça com o dedo',
          text: [
            'Uma casa ao lado é um semitom. Pule uma e você andou um tom. Isso vale em qualquer corda e em qualquer lugar do braço.',
            'Riff pesado adora o semitom: ele aperta. O tom respira. Compare os dois.',
          ],
          listen: ['Riff de semitom', 'Riff de tom'],
        },
      },
      questions: {
        'up-semitones': { ask: (n, from) => `Suba ${semitons(n)} a partir de ${from}`, explain: (n, from, to) => `${from} mais ${n} é ${to}.` },
        'down-tones': {
          ask: (n, from) => `Desça ${plural(n, 'tom', 'tons')} a partir de ${from}`,
          explain: (n, to) => `${plural(n, 'tom é', 'tons são')} ${2 * n} semitons: chega em ${to}.`,
        },
        naturals: {
          ask: (from, to) => `Qual a distância de ${from} até ${to}?`,
          semitone: 'Um semitom', tone: 'Um tom', toneAndHalf: 'Um tom e meio',
          explainSemitone: 'Não há tecla preta entre elas.', explainTone: 'Há uma tecla preta no meio, então são dois semitons.',
        },
        'hear-tone': {
          ask: 'Ouça. É semitom ou tom?', semitone: 'Semitom', tone: 'Tom',
          explainSemitone: 'Bem apertado, como o tema de Tubarão.', explainTone: 'Um passo mais folgado, como o começo da escala maior.',
        },
      },
    },
    't-clock': {
      title: 'O relógio de doze', summary: 'Somar notas é somar horas',
      cards: {
        first: {
          title: 'Depois do 11 vem o 0',
          text: [
            'Dê um número a cada nota: C é 0, C♯ é 1, até B, que é 11. Depois do 11 volta para o 0, como num relógio.',
            'Subir uma distância é somar. Passou de 12? Subtraia 12. Do Lá, que é 9, suba uma quinta, que são 7:',
            tex`$$9 + 7 = 16 \\ 16 - 12 = \dest{4}$$ O 4 é o Mi.`,
            'O nome disso na matemática é aritmética módulo 12.',
          ],
        },
      },
      questions: {
        sum: {
          ask: (a, b) => `Quanto é ${a} + ${b} no relógio de 12 notas?`,
          explainAround: (a, b) => tex`$${a} + ${b} = ${a + b}$, e $${a + b} - 12 = \dest{${a + b - 12}}$.`,
          explainFits: (a, b) => tex`$${a} + ${b} = \dest{${a + b}}$, que ainda cabe no relógio.`,
        },
        mark: {
          ask: (n, from) => `Marque a nota ${n} semitons acima de ${from}`,
          explainAround: (a, n, to) => tex`$${a} + ${n} = ${a + n}$, e $${a + n} - 12 = \dest{${a + n - 12}}$: ${to}.`,
          explainFits: (a, n, to) => tex`$${a} + ${n} = ${a + n}$: ${to}.`,
        },
        orbit: {
          ask: (k) => `Pulando de ${k} em ${k} no relógio, quantas notas diferentes você visita até voltar ao começo?`,
          explain: (k, visits) =>
            tex`$\frac{12}{${k}} = \dest{${visits}}$. ${{ 2: 'É a escala de tons inteiros.', 3: 'São as notas do acorde diminuto.', 4: 'São as notas do acorde aumentado.', 6: 'Só o trítono: metade do relógio.' }[k]}`,
        },
        distance: {
          ask: (from, a, to, b) => `Quantos semitons subindo de ${from} (${a}) até ${to} (${b})?`,
          explain: (a, b) => `${b} − ${a} = ${b - a}.`,
          explainNegative: (a, b) => `${b} − ${a} é negativo, então some 12: ${b + 12} − ${a} = ${b + 12 - a}.`,
        },
      },
    },
    't-intervals': {
      title: 'Intervalos', summary: 'O nome de cada distância e a cara de cada uma',
      cards: {
        first: {
          title: 'Distâncias com nome',
          text: [
            '3 semitons é a terça menor, 4 é a terça maior. 5 é a quarta, 7 é a quinta, 12 é a oitava.',
            'Cada uma tem personalidade: a quinta é sólida, a terça maior é alegre, a menor é triste e o trítono, com 6, incomoda.',
          ],
        },
        second: {
          title: 'Por que a quinta soa firme',
          text: [
            'Quando duas notas vibram em proporção simples, as ondas se encaixam. A quinta é quase 3 para 2: a cada três vibrações de uma, a outra faz duas.',
            tex`$$2^{\frac{7}{12}} \approx \dest{1,498} \approx \frac{3}{2}$$ A quinta, em sete passos: coladinha em 3 para 2.`,
            tex`$$2^{\frac{6}{12}} = \sqrt{2} \approx 1,414$$ O trítono, em seis: não encaixa em nada.`,
            'É por isso que power chord, só tônica e quinta, aguenta distorção.',
          ],
        },
      },
      questions: {
        // "Trítono" is the only masculine one.
        name: { ask: (n) => `Como se chama a distância de ${semitons(n)}?`, explain: (n, interval) => `${plural(n, 'semitom é', 'semitons são')} ${n === 6 ? 'um' : 'uma'} ${interval}.` },
        semitones: { ask: (interval) => `Quantos semitons tem uma ${interval}?`, explain: (interval, n) => `Uma ${interval} tem ${n} semitons.` },
        play: { ask: (interval, from) => `Toque a ${interval} acima de ${from}`, explain: (n, from, to) => `${n} semitons acima de ${from} está ${to}.` },
        listen: { ask: 'Que intervalo é este?', explain: (n, interval) => `São ${n} semitons: ${interval}.` },
      },
    },
    't-harmonics': {
      title: 'Harmônicos', summary: 'O acorde escondido em cada nota',
      cards: {
        first: {
          title: 'Uma nota é uma família',
          text: [
            'Uma corda vibra inteira, mas também em metades, em terços, em quartos, tudo ao mesmo tempo. Cada pedaço soma um som mais agudo ao da corda inteira. São os harmônicos.',
            'A conta é multiplicar. O harmônico de número $n$ vibra $n$ vezes mais rápido que a corda inteira:',
            tex`$$f_n = n \times 110\,\text{ Hz}$$ O 1º é a própria nota, 110. Depois vêm 220, 330, 440. Toque em cada número e ouça.`,
          ],
        },
        second: {
          title: 'Um acorde de graça',
          text: [
            'Do 2º ao 6º harmônico de um Dó aparecem Dó, Sol, Dó, Mi, Sol. É o acorde de Dó maior, dentro de uma nota só.',
            'Cada instrumento reforça uns harmônicos e esconde outros. Essa mistura é o timbre: é por ela que a flauta e a guitarra soam diferentes na mesma nota.',
          ],
          listen: ['Do 1º ao 6º em Dó', 'Um em cima do outro'],
        },
        third: {
          title: 'O segredo do power chord',
          text: [
            'A distorção inventa sons novos, com a soma e a diferença das frequências que entram. Tônica em 100 Hz com quinta em 150:',
            tex`$$150 - 100 = \dest{50}$$ A mesma tônica, uma oitava abaixo. O acorde engorda sem sujar.`,
            tex`$$125 - 100 = 25$$ Com a terça maior nasce um som que não se encaixa. É por isso que acorde cheio com muita distorção embola.`,
          ],
        },
      },
      questions: {
        frequency: { ask: (f, k) => `Uma corda vibra a ${f} Hz. Quantos hertz tem o ${k}º harmônico?`, explain: (f, k) => tex`É só multiplicar: $${f} \times ${k} = \dest{${f * k}}$.` },
        note: {
          ask: (k, of) => `Que nota é o ${k}º harmônico de ${of}?`,
          explain: (k, to) =>
            `${{ 3: 'Três vezes a frequência é uma oitava mais uma quinta', 5: 'Cinco vezes a frequência são duas oitavas mais uma terça maior', 6: 'Seis vezes é o dobro de três: a mesma quinta, uma oitava acima' }[k]}. Dá ${to}.`,
        },
        multiple: {
          ask: (f) => `Qual destas frequências é um harmônico de ${f} Hz?`,
          explain: (f, k) => tex`Harmônico é múltiplo inteiro: $\frac{${f * k}}{${f}} = \dest{${k}}$. As outras divisões dão número quebrado.`,
        },
        difference: {
          ask: (root, fifth) => `Power chord com distorção: tônica em ${root} Hz e quinta em ${fifth} Hz. Que frequência nasce da diferença?`,
          explain: (root, fifth) => tex`$${fifth} - ${root} = \dest{${fifth - root}}$, metade da tônica: a mesma nota, uma oitava abaixo.`,
        },
        'why-fifth': {
          ask: 'Por que o power chord soa firme com distorção?',
          right: 'Porque os sons que a distorção cria caem em cima da tônica',
          wrong: ['Porque só tem notas graves', 'Porque a quinta não tem harmônicos', 'Porque a distorção apaga a terça'],
          explain: 'Soma e diferença da tônica com a quinta reforçam o próprio acorde. Com a terça, elas caem em lugares que atrapalham.',
          names: ['com quinta', 'com terça'],
        },
      },
    },
  },
}

import { FLATS, INTERVALS, mod12, orbit, pitch, SHARPS } from '../../music/escalas'
import { altura, both, choice, com, hz, int, pick, plural, tex } from './ajuda'
import type { Theme } from './tipos'

export const distancias: Theme = {
  id: 'distancias', nome: 'Distâncias', cor: '#ffc629', objetivo: 'Medir o espaço entre duas notas. Todo o resto é feito disso.',
  lessons: [
    {
      id: 't-tom', titulo: 'Tom e semitom', resumo: 'A menor distância e o dobro dela', icon: 'braco', patch: 'losango',
      cartoes: [
        { titulo: 'Contando degraus', texto: ['Semitom é ir para a tecla vizinha, branca ou preta. Tom são dois semitons.', 'De Dó a Ré há um tom, porque existe a preta no meio. De Mi a Fá há só um semitom.', 'Na guitarra é ainda mais simples: uma casa é um semitom.'], demo: { t: 'piano', notas: [0, 2, 4, 5] }, ouvir: [{ nome: 'Semitom', clip: [[64], [65], [64], [65]], passo: 0.4 }, { nome: 'Tom', clip: [[60], [62], [60], [62]], passo: 0.4 }] },
        { titulo: 'Meça com o dedo', texto: ['Uma casa ao lado é um semitom. Pule uma e você andou um tom. Isso vale em qualquer corda e em qualquer lugar do braço.', 'Riff pesado adora o semitom: ele aperta. O tom respira. Compare os dois.'], demo: { t: 'casas' }, ouvir: [{ nome: 'Riff de semitom', clip: [[40], [40], [41, 48, 53], [40], [40], [41, 48, 53], [40], [40]], passo: 0.2, voz: 'metal', abafa: true, bateria: 'metal', tempo: 0.4 }, { nome: 'Riff de tom', clip: [[40], [40], [42, 49, 54], [40], [40], [42, 49, 54], [40], [40]], passo: 0.2, voz: 'metal', abafa: true, bateria: 'metal', tempo: 0.4 }] },
      ],
      perguntas: {
        'subir-semitons': (r) => { const a = int(r, 0, 11); const n = pick(r, [1, 2, 2, 3, 4]); return { t: 'teclado', pergunta: `Suba ${plural(n, 'semitom', 'semitons')} a partir de ${SHARPS[a]}`, alvo: [mod12(a + n)], ordem: false, dado: [a], explica: `${SHARPS[a]} mais ${n} é ${both(mod12(a + n))}.` } },
        'descer-tons': (r) => { const a = int(r, 0, 11); const n = int(r, 1, 3); return { t: 'teclado', pergunta: `Desça ${plural(n, 'tom', 'tons')} a partir de ${FLATS[a]}`, alvo: [mod12(a - 2 * n)], ordem: false, dado: [a], explica: `${plural(n, 'tom é', 'tons são')} ${2 * n} semitons: chega em ${both(mod12(a - 2 * n))}.` } },
        naturais: (r) => { const i = int(r, 0, 6); const w = ['C', 'D', 'E', 'F', 'G', 'A', 'B']; const d = mod12(pitch(w[(i + 1) % 7]) - pitch(w[i])); return com(choice(r, `Qual a distância de ${w[i]} até ${w[(i + 1) % 7]}?`, d === 1 ? 'Um semitom' : 'Um tom', ['Um semitom', 'Um tom', 'Um tom e meio'], d === 1 ? 'Não há tecla preta entre elas.' : 'Há uma tecla preta no meio, então são dois semitons.'), [[altura(w[i])], [altura(w[i]) + d], [altura(w[i])], [altura(w[i]) + d]]) },
        'ouvir-tom': (r) => { const a = int(r, 55, 68); const d = pick(r, [1, 2]); return choice(r, 'Ouça. É semitom ou tom?', d === 1 ? 'Semitom' : 'Tom', ['Semitom', 'Tom'], d === 1 ? 'Bem apertado, como o tema de Tubarão.' : 'Um passo mais folgado, como o começo da escala maior.', [[a], [a + d], [a], [a + d]]) },
      },
    },
    {
      id: 't-relogio', titulo: 'O relógio de doze', resumo: 'Somar notas é somar horas', icon: 'relogio', patch: 'circulo',
      cartoes: [
        { titulo: 'Depois do 11 vem o 0', texto: ['Dê um número a cada nota: C é 0, C♯ é 1, até B, que é 11. Depois do 11 volta para o 0, como num relógio.', 'Subir uma distância é somar. Passou de 12? Subtraia 12. Do Lá, que é 9, suba uma quinta, que são 7:', tex`$$9 + 7 = 16 \\ 16 - 12 = \dest{4}$$ O 4 é o Mi.`, 'O nome disso na matemática é aritmética módulo 12.'], demo: { t: 'soma', de: 9, anda: 7 } },
      ],
      perguntas: {
        soma: (r) => { const a = int(r, 4, 11); const b = int(r, 3, 11); return com({ t: 'numero', pergunta: `Quanto é ${a} + ${b} no relógio de 12 notas?`, certa: mod12(a + b), explica: a + b >= 12 ? tex`$${a} + ${b} = ${a + b}$, e $${a + b} - 12 = \dest{${a + b - 12}}$.` : tex`$${a} + ${b} = \dest{${a + b}}$, que ainda cabe no relógio.` }, { clip: Array.from({ length: b + 1 }, (_, i) => [60 + a + i]), passo: 0.16 }) },
        marcar: (r) => { const a = int(r, 0, 11); const n = pick(r, [3, 4, 5, 7, 9]); return { t: 'relogio', pergunta: `Marque a nota ${n} semitons acima de ${SHARPS[a]}`, alvo: [mod12(a + n)], dado: [a], explica: tex`$${a} + ${n} = ${a + n}$${a + n >= 12 ? tex`, e $${a + n} - 12 = \dest{${a + n - 12}}$` : ''}: ${both(mod12(a + n))}.` } },
        orbita: (r) => { const k = pick(r, [2, 3, 4, 6]); return com({ t: 'numero', pergunta: `Pulando de ${k} em ${k} no relógio, quantas notas diferentes você visita até voltar ao começo?`, certa: orbit(k), explica: `${tex`$\frac{12}{${k}} = \dest{${orbit(k)}}$`}. ${k === 2 ? 'É a escala de tons inteiros.' : k === 3 ? 'São as notas do acorde diminuto.' : k === 4 ? 'São as notas do acorde aumentado.' : 'Só o trítono: metade do relógio.'}` }, { clip: Array.from({ length: orbit(k) + 1 }, (_, i) => [60 + i * k]), passo: 0.3 }) },
        distancia: (r) => { const a = int(r, 0, 11); const b = mod12(a + int(r, 1, 11)); return com({ t: 'numero', pergunta: `Quantos semitons subindo de ${SHARPS[a]} (${a}) até ${SHARPS[b]} (${b})?`, certa: mod12(b - a), explica: b >= a ? `${b} − ${a} = ${b - a}.` : `${b} − ${a} é negativo, então some 12: ${b + 12} − ${a} = ${mod12(b - a)}.` }, { clip: Array.from({ length: mod12(b - a) + 1 }, (_, i) => [60 + a + i]), passo: 0.16 }) },
      },
    },
    {
      id: 't-intervalos', titulo: 'Intervalos', resumo: 'O nome de cada distância e a cara de cada uma', icon: 'fone', patch: 'hexagono',
      cartoes: [
        { titulo: 'Distâncias com nome', texto: ['3 semitons é a terça menor, 4 é a terça maior. 5 é a quarta, 7 é a quinta, 12 é a oitava.', 'Cada uma tem personalidade: a quinta é sólida, a terça maior é alegre, a menor é triste e o trítono, com 6, incomoda.'], demo: { t: 'intervalos' } },
        { titulo: 'Por que a quinta soa firme', texto: ['Quando duas notas vibram em proporção simples, as ondas se encaixam. A quinta é quase 3 para 2: a cada três vibrações de uma, a outra faz duas.', tex`$$2^{\frac{7}{12}} \approx \dest{1,498} \approx \frac{3}{2}$$ A quinta, em sete passos: coladinha em 3 para 2.`, tex`$$2^{\frac{6}{12}} = \sqrt{2} \approx 1,414$$ O trítono, em seis: não encaixa em nada.`, 'É por isso que power chord, só tônica e quinta, aguenta distorção.'], demo: { t: 'encaixe' } },
      ],
      perguntas: {
        nome: (r) => { const n = int(r, 1, 11); return com(choice(r, `Como se chama a distância de ${plural(n, 'semitom', 'semitons')}?`, INTERVALS[n], INTERVALS.slice(1, 12), `${plural(n, 'semitom é', 'semitons são')} uma ${INTERVALS[n]}.`.replace('uma trítono', 'um trítono')), [[52], [52 + n], [52, 52 + n]]) },
        semitons: (r) => { const n = pick(r, [3, 4, 5, 7, 9, 10]); return com({ t: 'numero', pergunta: `Quantos semitons tem uma ${INTERVALS[n]}?`, certa: n, explica: `Uma ${INTERVALS[n]} tem ${n} semitons.` }, [[52], [52 + n], [52, 52 + n]]) },
        tocar: (r) => { const a = int(r, 0, 11); const n = pick(r, [3, 4, 5, 7]); return { t: 'teclado', pergunta: `Toque a ${INTERVALS[n]} acima de ${SHARPS[a]}`, alvo: [mod12(a + n)], ordem: false, dado: [a], explica: `${n} semitons acima de ${SHARPS[a]} está ${both(mod12(a + n))}.` } },
        ouvir: (r) => { const set = pick(r, [[3, 4], [4, 7], [6, 7], [5, 7], [3, 7, 12], [4, 6, 12]]); const n = pick(r, set); const a = int(r, 52, 64); return choice(r, 'Que intervalo é este?', INTERVALS[n], set.map((x) => INTERVALS[x]), `São ${n} semitons: ${INTERVALS[n]}.`, [[a], [a + n], [a, a + n]]) },
      },
    },
    {
      id: 't-harmonicos', titulo: 'Harmônicos', resumo: 'O acorde escondido em cada nota', icon: 'guitarra', patch: 'palheta',
      cartoes: [
        { titulo: 'Uma nota é uma família', texto: ['Uma corda vibra inteira, mas também em metades, em terços, em quartos, tudo ao mesmo tempo. Cada pedaço soma um som mais agudo ao da corda inteira. São os harmônicos.', 'A conta é multiplicar. O harmônico de número $n$ vibra $n$ vezes mais rápido que a corda inteira:', tex`$$f_n = n \times 110\,\text{ Hz}$$ O 1º é a própria nota, 110. Depois vêm 220, 330, 440. Toque em cada número e ouça.`], demo: { t: 'corda' } },
        { titulo: 'Um acorde de graça', texto: ['Do 2º ao 6º harmônico de um Dó aparecem Dó, Sol, Dó, Mi, Sol. É o acorde de Dó maior, dentro de uma nota só.', 'Cada instrumento reforça uns harmônicos e esconde outros. Essa mistura é o timbre: é por ela que a flauta e a guitarra soam diferentes na mesma nota.'], demo: { t: 'relogio', notas: [0, 4, 7], ligar: 'poligono' }, ouvir: [{ nome: 'Do 1º ao 6º em Dó', clip: [[48], [60], [67], [72], [76], [79]] }, { nome: 'Um em cima do outro', clip: [[48], [48, 60], [48, 60, 67], [48, 60, 67, 72], [48, 60, 67, 72, 76], [48, 60, 67, 72, 76, 79]], passo: 0.6 }] },
        { titulo: 'O segredo do power chord', texto: ['A distorção inventa sons novos, com a soma e a diferença das frequências que entram. Tônica em 100 Hz com quinta em 150:', tex`$$150 - 100 = \dest{50}$$ A mesma tônica, uma oitava abaixo. O acorde engorda sem sujar.`, tex`$$125 - 100 = 25$$ Com a terça maior nasce um som que não se encaixa. É por isso que acorde cheio com muita distorção embola.`], demo: { t: 'distorcao' } },
      ],
      perguntas: {
        frequencia: (r) => { const f = pick(r, [80, 100, 110, 150, 220]); const k = int(r, 2, 6); return com({ t: 'numero', pergunta: `Uma corda vibra a ${f} Hz. Quantos hertz tem o ${k}º harmônico?`, certa: f * k, sufixo: 'Hz', explica: tex`É só multiplicar: $${f} \times ${k} = \dest{${f * k}}$.` }, [[hz(f)], [hz(f * k)], [hz(f), hz(f * k)]]) },
        nota: (r) => { const a = int(r, 0, 11); const k = pick(r, [3, 5, 6]); const p = mod12(a + Math.round(12 * Math.log2(k))); return { t: 'teclado', pergunta: `Que nota é o ${k}º harmônico de ${FLATS[a]}?`, alvo: [p], ordem: false, dado: [a], explica: `${{ 3: 'Três vezes a frequência é uma oitava mais uma quinta', 5: 'Cinco vezes a frequência são duas oitavas mais uma terça maior', 6: 'Seis vezes é o dobro de três: a mesma quinta, uma oitava acima' }[k]}. Dá ${both(p)}.` } },
        multiplo: (r) => { const f = pick(r, [80, 100, 110, 120]); const k = int(r, 2, 5); return com(choice(r, `Qual destas frequências é um harmônico de ${f} Hz?`, `${f * k} Hz`, [1.5, 2.5, 3.5, 4.5].map((x) => `${f * x} Hz`), tex`Harmônico é múltiplo inteiro: $\frac{${f * k}}{${f}} = \dest{${k}}$. As outras divisões dão número quebrado.`), [[hz(f)], [hz(f * k)], [hz(f), hz(f * k)]]) },
        diferenca: (r) => { const f = pick(r, [80, 100, 110, 120, 200, 220]); return com({ t: 'numero', pergunta: `Power chord com distorção: tônica em ${f} Hz e quinta em ${f * 1.5} Hz. Que frequência nasce da diferença?`, certa: f / 2, sufixo: 'Hz', explica: tex`$${f * 1.5} - ${f} = \dest{${f / 2}}$, metade da tônica: a mesma nota, uma oitava abaixo.` }, { clip: [[hz(f), hz(f * 1.5)], [], [hz(f / 2)]], passo: 0.7, voz: 'metal' }) },
        'por-que-quinta': (r) => com(choice(r, 'Por que o power chord soa firme com distorção?', 'Porque os sons que a distorção cria caem em cima da tônica', ['Porque só tem notas graves', 'Porque a quinta não tem harmônicos', 'Porque a distorção apaga a terça'], 'Soma e diferença da tônica com a quinta reforçam o próprio acorde. Com a terça, elas caem em lugares que atrapalham.'), { clip: [[45, 52, 57], [], [45, 49, 57]], passo: 0.7, voz: 'metal', nomes: ['com quinta', 'com terça'] }),
      },
    },
  ],
}

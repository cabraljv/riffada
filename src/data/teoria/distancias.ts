import { FLATS, INTERVALS, mod12, orbit, pitch, SHARPS } from '../../music/escalas'
import { both, choice, int, pick, plural } from './ajuda'
import type { Theme } from './tipos'

export const distancias: Theme = {
  id: 'distancias', nome: 'Distâncias', cor: '#ffc629', objetivo: 'Medir o espaço entre duas notas. Todo o resto é feito disso.',
  lessons: [
    {
      id: 't-tom', titulo: 'Tom e semitom', resumo: 'A menor distância e o dobro dela', icon: 'braco', patch: 'losango',
      cartoes: [
        { titulo: 'Contando degraus', texto: ['Semitom é ir para a tecla vizinha, branca ou preta. Tom são dois semitons.', 'De Dó a Ré há um tom, porque existe a preta no meio. De Mi a Fá há só um semitom.', 'Na guitarra é ainda mais simples: uma casa é um semitom.'], demo: { t: 'piano', notas: [0, 2, 4, 5] }, ouvir: [{ nome: 'Semitom', clip: [[64], [65]] }, { nome: 'Tom', clip: [[60], [62]] }] },
      ],
      perguntas: {
        'subir-semitons': (r) => { const a = int(r, 0, 11); const n = pick(r, [1, 2, 2, 3, 4]); return { t: 'teclado', pergunta: `Suba ${plural(n, 'semitom', 'semitons')} a partir de ${SHARPS[a]}`, alvo: [mod12(a + n)], ordem: false, dado: [a], explica: `${SHARPS[a]} mais ${n} é ${both(mod12(a + n))}.` } },
        'descer-tons': (r) => { const a = int(r, 0, 11); const n = int(r, 1, 3); return { t: 'teclado', pergunta: `Desça ${plural(n, 'tom', 'tons')} a partir de ${FLATS[a]}`, alvo: [mod12(a - 2 * n)], ordem: false, dado: [a], explica: `${plural(n, 'tom é', 'tons são')} ${2 * n} semitons: chega em ${both(mod12(a - 2 * n))}.` } },
        naturais: (r) => { const i = int(r, 0, 6); const w = ['C', 'D', 'E', 'F', 'G', 'A', 'B']; const d = mod12(pitch(w[(i + 1) % 7]) - pitch(w[i])); return choice(r, `Qual a distância de ${w[i]} até ${w[(i + 1) % 7]}?`, d === 1 ? 'Um semitom' : 'Um tom', ['Um semitom', 'Um tom', 'Um tom e meio'], d === 1 ? 'Não há tecla preta entre elas.' : 'Há uma tecla preta no meio, então são dois semitons.') },
        'ouvir-tom': (r) => { const a = int(r, 55, 68); const d = pick(r, [1, 2]); return choice(r, 'Ouça. É semitom ou tom?', d === 1 ? 'Semitom' : 'Tom', ['Semitom', 'Tom'], d === 1 ? 'Bem apertado, como o tema de Tubarão.' : 'Um passo mais folgado, como o começo da escala maior.', [[a], [a + d], [a], [a + d]]) },
      },
    },
    {
      id: 't-relogio', titulo: 'O relógio de doze', resumo: 'Somar notas é somar horas', icon: 'relogio', patch: 'circulo',
      cartoes: [
        { titulo: 'Depois do 11 vem o 0', texto: ['Dê um número a cada nota: C é 0, C♯ é 1, até B, que é 11. Depois do 11 volta para o 0, como num relógio.', 'Subir uma distância é somar. Passou de 12? Subtraia 12. Lá é 9; uma quinta acima é 9 + 7 = 16, e 16 − 12 = 4, que é Mi.', 'O nome disso na matemática é aritmética módulo 12.'], demo: { t: 'relogio', notas: [9, 4] } },
      ],
      perguntas: {
        soma: (r) => { const a = int(r, 4, 11); const b = int(r, 3, 11); return { t: 'numero', pergunta: `Quanto é ${a} + ${b} no relógio de 12 notas?`, certa: mod12(a + b), explica: a + b >= 12 ? `${a} + ${b} = ${a + b}, e ${a + b} − 12 = ${a + b - 12}.` : `${a} + ${b} = ${a + b}, que ainda cabe no relógio.` } },
        marcar: (r) => { const a = int(r, 0, 11); const n = pick(r, [3, 4, 5, 7, 9]); return { t: 'relogio', pergunta: `Marque a nota ${n} semitons acima de ${SHARPS[a]}`, alvo: [mod12(a + n)], dado: [a], explica: `${a} + ${n} = ${a + n}${a + n >= 12 ? `, menos 12 dá ${a + n - 12}` : ''}: ${both(mod12(a + n))}.` } },
        orbita: (r) => { const k = pick(r, [2, 3, 4, 6]); return { t: 'numero', pergunta: `Pulando de ${k} em ${k} no relógio, quantas notas diferentes você visita até voltar ao começo?`, certa: orbit(k), explica: `12 ÷ ${k} = ${orbit(k)}. ${k === 2 ? 'É a escala de tons inteiros.' : k === 3 ? 'São as notas do acorde diminuto.' : k === 4 ? 'São as notas do acorde aumentado.' : 'Só o trítono: metade do relógio.'}` } },
        distancia: (r) => { const a = int(r, 0, 11); const b = mod12(a + int(r, 1, 11)); return { t: 'numero', pergunta: `Quantos semitons subindo de ${SHARPS[a]} (${a}) até ${SHARPS[b]} (${b})?`, certa: mod12(b - a), explica: b >= a ? `${b} − ${a} = ${b - a}.` : `${b} − ${a} é negativo, então some 12: ${b + 12} − ${a} = ${mod12(b - a)}.` } },
      },
    },
    {
      id: 't-intervalos', titulo: 'Intervalos', resumo: 'O nome de cada distância e a cara de cada uma', icon: 'fone', patch: 'hexagono',
      cartoes: [
        { titulo: 'Distâncias com nome', texto: ['3 semitons é a terça menor, 4 é a terça maior. 5 é a quarta, 7 é a quinta, 12 é a oitava.', 'Cada uma tem personalidade: a quinta é sólida, a terça maior é alegre, a menor é triste e o trítono, com 6, incomoda.'], demo: { t: 'relogio', notas: [0, 3, 4, 5, 6, 7] }, ouvir: [{ nome: 'Terça menor', clip: [[60], [63], [60, 63]] }, { nome: 'Terça maior', clip: [[60], [64], [60, 64]] }, { nome: 'Trítono', clip: [[60], [66], [60, 66]] }, { nome: 'Quinta', clip: [[60], [67], [60, 67]] }] },
        { titulo: 'Por que a quinta soa firme', texto: ['Quando duas notas vibram em proporção simples, as ondas se encaixam. A quinta é quase 3 para 2: a cada três vibrações de uma, a outra faz duas.', 'Confira: 2^(7/12) dá 1,498, coladinho em 1,5. O trítono dá 1,414, a raiz de 2, e não encaixa em nada.', 'É por isso que power chord, só tônica e quinta, aguenta distorção.'] },
      ],
      perguntas: {
        nome: (r) => { const n = int(r, 1, 11); return choice(r, `Como se chama a distância de ${plural(n, 'semitom', 'semitons')}?`, INTERVALS[n], INTERVALS.slice(1, 12), `${plural(n, 'semitom é', 'semitons são')} uma ${INTERVALS[n]}.`.replace('uma trítono', 'um trítono')) },
        semitons: (r) => { const n = pick(r, [3, 4, 5, 7, 9, 10]); return { t: 'numero', pergunta: `Quantos semitons tem uma ${INTERVALS[n]}?`, certa: n, explica: `Uma ${INTERVALS[n]} tem ${n} semitons.` } },
        tocar: (r) => { const a = int(r, 0, 11); const n = pick(r, [3, 4, 5, 7]); return { t: 'teclado', pergunta: `Toque a ${INTERVALS[n]} acima de ${SHARPS[a]}`, alvo: [mod12(a + n)], ordem: false, dado: [a], explica: `${n} semitons acima de ${SHARPS[a]} está ${both(mod12(a + n))}.` } },
        ouvir: (r) => { const set = pick(r, [[3, 4], [4, 7], [6, 7], [5, 7], [3, 7, 12], [4, 6, 12]]); const n = pick(r, set); const a = int(r, 52, 64); return choice(r, 'Que intervalo é este?', INTERVALS[n], set.map((x) => INTERVALS[x]), `São ${n} semitons: ${INTERVALS[n]}.`, [[a], [a + n], [a, a + n]]) },
      },
    },
  ],
}

import { choice, FIGURAS, frac, pick, plural } from './ajuda'
import type { Theme } from './tipos'

export const ritmo: Theme = {
  id: 'ritmo', nome: 'Ritmo', cor: '#ff5b8a', objetivo: 'Dividir o tempo em pedaços que fecham a conta.',
  lessons: [
    {
      id: 't-figuras', titulo: 'Figuras e compasso', resumo: 'Frações que somam quatro', icon: 'metronomo', patch: 'palheta',
      cartoes: [
        { titulo: 'Cada figura vale metade da anterior', texto: ['Semibreve vale 4 tempos, mínima 2, semínima 1, colcheia ½, semicolcheia ¼.', 'Um compasso 4 por 4 é uma caixa de 4 tempos. Qualquer combinação serve, desde que a soma feche.'], demo: { t: 'figuras' } },
        { titulo: 'O ponto', texto: ['Um ponto ao lado da figura soma metade do valor dela. Mínima pontuada: 2 + 1 = 3 tempos. Semínima pontuada: 1 + ½ = 1½.'] },
      ],
      perguntas: {
        completar: (r) => { const cheio = pick(r, [[2], [1], [1, 0.5], [2, 0.5], [0.5, 0.5, 1], [1, 1, 0.5], [2, 1, 0.5]]); const s = cheio.reduce((a, b) => a + b, 0); return { t: 'compasso', pergunta: 'Complete o compasso de 4 tempos', alvo: 4, cheio, explica: `Já havia ${frac(s)}, faltavam ${frac(4 - s)}.` } },
        'quantas-cabem': (r) => { const a = pick(r, [0, 1, 2]); const b = pick(r, [a + 1, a + 2]); const x = FIGURAS[a]; const y = FIGURAS[b]; return { t: 'numero', pergunta: `Quantas ${y.nome}s cabem em uma ${x.nome}?`, certa: x.tempos / y.tempos, explica: `${frac(x.tempos)} dividido por ${frac(y.tempos)} dá ${x.tempos / y.tempos}.` } },
        pontuada: (r) => { const f = pick(r, FIGURAS.slice(1, 4)); return choice(r, `Quanto vale uma ${f.nome} pontuada?`, `${frac(f.tempos * 1.5)} ${f.tempos * 1.5 > 1 ? 'tempos' : 'de tempo'}`, FIGURAS.slice(0, 4).flatMap((x) => [x.tempos, x.tempos * 1.5]).filter((x) => x <= 4).map((x) => `${frac(x)} ${x >= 1 ? (x === 1 ? 'tempo' : 'tempos') : 'de tempo'}`), `${frac(f.tempos)} mais a metade, ${frac(f.tempos / 2)}.`) },
      },
    },
    {
      id: 't-bpm', titulo: 'A conta do andamento', resumo: 'De batidas por minuto a milissegundos', icon: 'ampulheta', patch: 'faixa',
      cartoes: [
        { titulo: '60 000 dividido pelo bpm', texto: ['Um minuto tem 60 000 milissegundos. A 120 bpm, cada batida dura 60 000 ÷ 120 = 500 ms. Uma colcheia dura metade: 250 ms.', 'Serve para ajustar o tempo do delay e para entender por que 10 bpm a mais pesam tanto na mão.'] },
      ],
      perguntas: {
        batida: (r) => { const b = pick(r, [60, 75, 80, 100, 120, 125, 150, 200]); return { t: 'numero', pergunta: `A ${b} bpm, quantos milissegundos dura uma batida?`, certa: 60000 / b, sufixo: 'ms', explica: `60 000 ÷ ${b} = ${60000 / b}.` } },
        colcheia: (r) => { const b = pick(r, [60, 75, 100, 120, 150]); return { t: 'numero', pergunta: `A ${b} bpm, quantos milissegundos dura uma colcheia?`, certa: 30000 / b, sufixo: 'ms', explica: `A batida dura ${60000 / b}, e a colcheia é metade: ${30000 / b}.` } },
        compassos: (r) => { const b = pick(r, [60, 80, 100, 120, 140, 160]); const m = pick(r, [1, 2, 4]); return { t: 'numero', pergunta: `Quantos compassos de 4 tempos cabem em ${plural(m, 'minuto', 'minutos')} a ${b} bpm?`, certa: (b * m) / 4, explica: `São ${b * m} batidas, divididas em grupos de 4: ${(b * m) / 4}.` } },
      },
    },
  ],
}

import { FLATS, mod12, pitch, relativeMinor, SCALES, scalePitches, SHARPS, spellScale } from '../../music/escalas'
import { choice, int, KEYS, pick, plural, run } from './ajuda'
import type { Theme } from './tipos'

export const escalas: Theme = {
  id: 'escalas', nome: 'Escalas', cor: '#f0453a', objetivo: 'Escolher algumas das doze notas. A escolha é o clima da música.',
  lessons: [
    {
      id: 't-maior', titulo: 'Escala maior', resumo: 'A receita 2 2 1 2 2 2 1', icon: 'estrela', patch: 'escudo',
      cartoes: [
        { titulo: 'Uma receita de passos', texto: ['Comece em qualquer nota e ande: tom, tom, semitom, tom, tom, tom, semitom. Em números: 2 2 1 2 2 2 1.', 'Some: 2 + 2 + 1 + 2 + 2 + 2 + 1 = 12. Tem que dar 12, senão você não volta para casa.'], demo: { t: 'passos', escala: 'maior', tonica: 'C' }, ouvir: [{ nome: 'Dó maior', clip: run(60, 'maior') }] },
        { titulo: 'Cada letra uma vez', texto: ['Em Fá maior a quarta nota é Si bemol, não Lá sustenido, mesmo sendo a mesma tecla. A regra é usar cada letra uma vez só: F G A B♭ C D E.'], demo: { t: 'passos', escala: 'maior', tonica: 'F' } },
      ],
      perguntas: {
        tocar: (r) => { const k = pick(r, KEYS); return { t: 'teclado', pergunta: `Toque a escala de ${k} maior, em ordem, começando em ${k}`, alvo: scalePitches(pitch(k), 'maior'), ordem: true, dado: [pitch(k)], explica: `${spellScale(k, 'maior').join(' ')}. Os passos são 2 2 1 2 2 2 1.` } },
        receita: () => ({ t: 'montar', pergunta: 'Monte a receita da escala maior', pecas: ['tom', 'tom', 'tom', 'tom', 'tom', 'semitom', 'semitom'], certa: ['tom', 'tom', 'semitom', 'tom', 'tom', 'tom', 'semitom'], explica: 'Tom, tom, semitom, tom, tom, tom, semitom.' }),
        'nota-que-falta': (r) => { const k = pick(r, KEYS); const s = spellScale(k, 'maior'); const i = int(r, 2, 6); return choice(r, `Que nota falta em ${k} maior? ${s.map((n, j) => (j === i ? '__' : n)).join(' ')}`, s[i], [SHARPS[mod12(pitch(s[i]) + 1)], FLATS[mod12(pitch(s[i]) - 1)], SHARPS[mod12(pitch(s[i]) + 2)], FLATS[mod12(pitch(s[i]) - 2)]].filter((x) => pitch(x) !== pitch(s[i])), `De ${s[i - 1]} até a próxima são ${plural(SCALES.maior.passos[i - 1], 'semitom', 'semitons')}: ${s[i]}.`) },
        grafia: (r) => { const k = pick(r, ['F', 'B♭', 'E♭', 'D', 'A', 'E']); const s = spellScale(k, 'maior'); const bad = s.map((n) => (n.length > 1 ? (n.includes('♭') ? SHARPS : FLATS)[pitch(n)] : n)); return choice(r, `Qual é a grafia certa de ${k} maior?`, s.join(' '), [bad.join(' '), spellScale(k, 'menor').join(' '), spellScale(k, 'mixolidio').join(' ')], 'Cada letra aparece uma vez, sem repetir nem pular.') },
      },
    },
    {
      id: 't-menor', titulo: 'Escala menor', resumo: 'As mesmas notas, outra casa', icon: 'caveira', patch: 'caixao',
      cartoes: [
        { titulo: 'A receita menor', texto: ['Os passos agora são 2 1 2 2 1 2 2. O semitom chega cedo, entre a segunda e a terceira nota, e é isso que escurece.'], demo: { t: 'passos', escala: 'menor', tonica: 'A' }, ouvir: [{ nome: 'Lá maior', clip: run(57, 'maior') }, { nome: 'Lá menor', clip: run(57, 'menor') }] },
        { titulo: 'O relativo', texto: ['Lá menor usa exatamente as notas de Dó maior. Muda só a nota que é a casa.', 'Todo tom maior tem um menor escondido três semitons abaixo. Dó é 0, e 0 − 3 = −3, que no relógio é 9: Lá.'], demo: { t: 'relogio', notas: [0, 2, 4, 5, 7, 9, 11], ligar: 'poligono' } },
      ],
      perguntas: {
        relativo: (r) => { const k = pick(r, KEYS); const m = relativeMinor(k); return choice(r, `Qual é o relativo menor de ${k} maior?`, `${m}m`, KEYS.map((x) => `${relativeMinor(x)}m`), `Três semitons abaixo de ${k}: ${m} menor. Também é a sexta nota da escala.`) },
        tocar: (r) => { const k = pick(r, KEYS.slice(0, 6)); const m = relativeMinor(k); return { t: 'teclado', pergunta: `Toque a escala de ${m} menor, em ordem`, alvo: scalePitches(pitch(m), 'menor'), ordem: true, dado: [pitch(m)], explica: `${spellScale(m, 'menor').join(' ')}. As mesmas notas de ${k} maior.` } },
        receita: () => ({ t: 'montar', pergunta: 'Monte a receita da escala menor natural', pecas: ['tom', 'tom', 'tom', 'tom', 'tom', 'semitom', 'semitom'], certa: ['tom', 'semitom', 'tom', 'tom', 'semitom', 'tom', 'tom'], explica: 'Tom, semitom, tom, tom, semitom, tom, tom.' }),
        ouvir: (r) => { const id = pick(r, ['maior', 'menor'] as const); return choice(r, 'Ouça a escala. É maior ou menor?', id === 'maior' ? 'Maior' : 'Menor', ['Maior', 'Menor'], id === 'maior' ? 'A terceira nota fica 4 semitons acima da primeira.' : 'A terceira nota fica só 3 semitons acima da primeira.', run(int(r, 55, 62), id)) },
      },
    },
    {
      id: 't-penta', titulo: 'Pentatônicas', resumo: 'Tirar duas notas para nunca errar', icon: 'raio', patch: 'palheta',
      cartoes: [
        { titulo: 'Subtraindo o conflito', texto: ['Na escala maior, os dois semitons são os pontos de atrito. Tire uma nota de cada par, a 4ª e a 7ª, e sobram cinco que combinam entre si.', 'A pentatônica maior é 2 2 3 2 3. Começando na sexta nota, as mesmas cinco viram a pentatônica menor: 3 2 2 3 2.'], demo: { t: 'relogio', notas: [0, 2, 4, 7, 9], ligar: 'poligono' }, ouvir: [{ nome: 'Dó pentatônica maior', clip: run(60, 'penta-maior') }, { nome: 'Lá pentatônica menor', clip: run(57, 'penta-menor') }] },
        { titulo: 'Preto no branco', texto: ['As cinco teclas pretas do piano formam uma pentatônica: Sol♭ maior, ou Mi♭ menor. Improvise só nas pretas e tudo soa bem.', 'E o complemento de sete é cinco: 7 + 5 = 12. Tirando a escala de Dó maior do relógio, sobra uma pentatônica.'], demo: { t: 'piano', notas: [1, 3, 6, 8, 10] } },
      ],
      perguntas: {
        'maior-relogio': (r) => { const k = pick(r, KEYS); return { t: 'relogio', pergunta: `Marque as cinco notas da pentatônica maior de ${k}`, alvo: scalePitches(pitch(k), 'penta-maior'), dado: [pitch(k)], explica: `${spellScale(k, 'penta-maior').join(' ')}: a escala maior sem a 4ª e a 7ª.` } },
        'menor-tocar': (r) => { const k = pick(r, ['A', 'E', 'D', 'G', 'B']); return { t: 'teclado', pergunta: `Toque a pentatônica menor de ${k}, em ordem`, alvo: scalePitches(pitch(k), 'penta-menor'), ordem: true, dado: [pitch(k)], explica: `${spellScale(k, 'penta-menor').join(' ')}. Passos 3 2 2 3 2.` } },
        'notas-que-saem': (r) => choice(r, 'Quais notas saem da escala maior para virar pentatônica?', 'A 4ª e a 7ª', ['A 2ª e a 5ª', 'A 3ª e a 6ª', 'A 1ª e a 5ª'], 'São as duas que ficam a um semitom de uma vizinha.'),
        receita: (r) => { const p = pick(r, SCALES['penta-menor'].passos.map((_, i) => i)); const s = SCALES['penta-menor'].passos; return { t: 'numero', pergunta: `Complete a receita da pentatônica menor: ${s.map((x, i) => (i === p ? '_' : x)).join(' ')}`, certa: s[p], explica: `A soma tem que dar 12: ${s.join(' + ')}.` } },
      },
    },
    {
      id: 't-modos', titulo: 'Modos', resumo: 'Girar a escala como quem gira um volante', icon: 'ferrugem', patch: 'hexagono',
      cartoes: [
        { titulo: 'Rotação', texto: ['Pegue 2 2 1 2 2 2 1 e mande o primeiro número para o fim: 2 1 2 2 2 1 2. Nasceu o dórico. Gire de novo e vem o frígio.', 'São sete números, então são sete rotações, e cada uma é um modo. As notas não mudam, muda quem é a casa.'], demo: { t: 'passos', escala: 'dorico', tonica: 'D' } },
        { titulo: 'O clima de cada um', texto: ['Jônio é a própria maior. Dórico é um menor esperançoso. Frígio começa com semitom e soa ameaçador, o favorito do thrash. Lídio flutua. Mixolídio é rock e baião. Eólio é a menor natural. Lócrio nunca descansa.'], ouvir: (['dorico', 'frigio', 'lidio', 'mixolidio'] as const).map((id) => ({ nome: SCALES[id].nome, clip: run(57, id) })) },
      ],
      perguntas: {
        passos: (r) => { const names = ['Jônio', 'Dórico', 'Frígio', 'Lídio', 'Mixolídio', 'Eólio', 'Lócrio']; const k = int(r, 1, 6); const p = SCALES.maior.passos; return choice(r, `Qual modo tem os passos ${[...p.slice(k), ...p.slice(0, k)].join(' ')}?`, names[k], names, `É a escala maior começando na ${k + 1}ª nota: ${names[k]}.`) },
        girar: (r) => { const k = int(r, 1, 6); const p = SCALES.maior.passos.map(String); return { t: 'montar', pergunta: `Gire 2 2 1 2 2 2 1 em ${k} ${k === 1 ? 'posição' : 'posições'} para a esquerda`, pecas: [...p].sort(), certa: [...p.slice(k), ...p.slice(0, k)], explica: `Os ${k === 1 ? 'primeiro número vai' : `${k} primeiros números vão`} para o fim: ${[...p.slice(k), ...p.slice(0, k)].join(' ')}.`.replace('Os primeiro', 'O primeiro') } },
        ouvir: (r) => { const id = pick(r, ['frigio', 'lidio', 'maior', 'menor'] as const); return choice(r, 'Qual destas escalas está tocando?', SCALES[id].nome, ['Frígio', 'Lídio', 'Maior', 'Menor natural'], { frigio: 'Começa com um semitom, já tenso.', lidio: 'A quarta nota é mais alta que na maior: flutua.', maior: '2 2 1 no começo: a escala de sempre.', menor: '2 1 2 no começo: triste, sem tensão extra.' }[id], run(int(r, 55, 60), id)) },
      },
    },
  ],
}

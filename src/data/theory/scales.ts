import { FLATS, mod12, pitch, relativeMinor, SCALES, scalePitches, SHARPS, spellScale, type ScaleId } from '../../music/scales'
import { choice, withShowcase, int, KEYS, pick, plural, rootMidi, run, tex } from './helpers'
import type { Theme } from './types'

/** Na ordem das rotações da maior. */
const MODES: ScaleId[] = ['major', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'minor', 'locrian']

export const scalesTheme: Theme = {
  id: 'scales', name: 'Escalas', color: '#f0453a', objective: 'Escolher algumas das doze notas. A escolha é o clima da música.',
  lessons: [
    {
      id: 't-major', title: 'Escala maior', summary: 'A receita 2 2 1 2 2 2 1', icon: 'star', patch: 'shield',
      cards: [
        { title: 'Uma receita de passos', text: ['Comece em qualquer nota e ande: tom, tom, semitom, tom, tom, tom, semitom. Em números: 2 2 1 2 2 2 1.', tex`$$2 + 2 + 1 + 2 + 2 + 2 + 1 = \dest{12}$$ Tem que dar 12, senão você não volta para casa.`], demo: { t: 'steps', scale: 'major', tonic: 'C' } },
        { title: 'Cada letra uma vez', text: ['Em Fá maior a quarta nota é Si bemol, não Lá sustenido, mesmo sendo a mesma tecla. A regra é usar cada letra uma vez só: F G A B♭ C D E.'], demo: { t: 'steps', scale: 'major', tonic: 'F' }, listen: [{ name: 'Só a 4ª nota: B♭', clip: [[65], [67], [69], [70], [], [69], [65]], step: 0.36 }, { name: 'Se fosse B natural', clip: [[65], [67], [69], [71], [], [69], [65]], step: 0.36 }] },
      ],
      questions: {
        play: (r) => { const k = pick(r, KEYS); return { t: 'keyboard', question: `Toque a escala de ${k} maior, em ordem, começando em ${k}`, target: scalePitches(pitch(k), 'major'), order: true, given: [pitch(k)], explain: `${spellScale(k, 'major').join(' ')}. Os passos são 2 2 1 2 2 2 1.` } },
        recipe: () => withShowcase({ t: 'build', question: 'Monte a receita da escala maior', pieces: ['shift', 'shift', 'shift', 'shift', 'shift', 'semitom', 'semitom'], answer: ['shift', 'shift', 'semitom', 'shift', 'shift', 'shift', 'semitom'], explain: 'Tom, tom, semitom, tom, tom, tom, semitom.' }, { clip: run(60, 'major'), step: 0.3 }),
        'missing-note': (r) => { const k = pick(r, KEYS); const s = spellScale(k, 'major'); const i = int(r, 2, 6); return withShowcase(choice(r, `Que nota falta em ${k} maior? ${s.map((n, j) => (j === i ? '__' : n)).join(' ')}`, s[i], [SHARPS[mod12(pitch(s[i]) + 1)], FLATS[mod12(pitch(s[i]) - 1)], SHARPS[mod12(pitch(s[i]) + 2)], FLATS[mod12(pitch(s[i]) - 2)]].filter((x) => pitch(x) !== pitch(s[i])), `De ${s[i - 1]} até a próxima são ${plural(SCALES.major.steps[i - 1], 'semitom', 'semitones')}: ${s[i]}.`), { clip: run(rootMidi(k), 'major'), step: 0.26 }) },
        spelling: (r) => { const k = pick(r, ['F', 'B♭', 'E♭', 'D', 'A', 'E']); const s = spellScale(k, 'major'); const bad = s.map((n) => (n.length > 1 ? (n.includes('♭') ? SHARPS : FLATS)[pitch(n)] : n)); return withShowcase(choice(r, `Qual é a grafia certa de ${k} maior?`, s.join(' '), [bad.join(' '), spellScale(k, 'minor').join(' '), spellScale(k, 'mixolydian').join(' ')], 'Cada letra aparece uma vez, sem repetir nem pular.'), { clip: run(rootMidi(k), 'major'), step: 0.26 }) },
      },
    },
    {
      id: 't-minor', title: 'Escala menor', summary: 'As mesmas notas, outra casa', icon: 'skull', patch: 'coffin',
      cards: [
        { title: 'A receita menor', text: ['Os passos agora são 2 1 2 2 1 2 2. O semitom chega cedo, entre a segunda e a terceira nota, e é isso que escurece.'], demo: { t: 'steps', scale: 'minor', tonic: 'A', compare: ['minor', 'major'], mood: true }, listen: [{ name: 'Cavalgada menor', clip: [[45, 52, 57], [45], [45], [48, 55, 60], [48], [48], [41, 48, 53], [41], [41], [43, 50, 55], [43], [43]], step: 0.16, voice: 'metal', muted: true, drums: 'metal', beatLength: 0.48, scale: 'minor' }] },
        { title: 'O relativo', text: ['Lá menor usa exatamente as notas de Dó maior. Muda só a nota que é a casa.', 'Todo tom maior tem um menor escondido três semitons abaixo. Dó é 0, e 0 − 3 = −3, que no relógio é 9: Lá.'], demo: { t: 'home', scale: 'major', tonic: 'C', degrees: [0, 5] } },
      ],
      questions: {
        relative: (r) => { const k = pick(r, KEYS); const m = relativeMinor(k); return withShowcase(choice(r, `Qual é o relativo menor de ${k} maior?`, `${m}m`, KEYS.map((x) => `${relativeMinor(x)}m`), `Três semitons abaixo de ${k}: ${m} menor. Também é a sexta nota da escala.`), { clip: [...run(rootMidi(k), 'major'), [], ...run(rootMidi(k) - 3, 'minor')], step: 0.17 }) },
        play: (r) => { const k = pick(r, KEYS.slice(0, 6)); const m = relativeMinor(k); return { t: 'keyboard', question: `Toque a escala de ${m} menor, em ordem`, target: scalePitches(pitch(m), 'minor'), order: true, given: [pitch(m)], explain: `${spellScale(m, 'minor').join(' ')}. As mesmas notas de ${k} maior.` } },
        recipe: () => withShowcase({ t: 'build', question: 'Monte a receita da escala menor natural', pieces: ['shift', 'shift', 'shift', 'shift', 'shift', 'semitom', 'semitom'], answer: ['shift', 'semitom', 'shift', 'shift', 'semitom', 'shift', 'shift'], explain: 'Tom, semitom, tom, tom, semitom, tom, tom.' }, { clip: run(57, 'minor'), step: 0.3 }),
        listen: (r) => { const id = pick(r, ['major', 'minor'] as const); return choice(r, 'Ouça a escala. É maior ou menor?', id === 'major' ? 'Maior' : 'Menor', ['Maior', 'Menor'], id === 'major' ? 'A terceira nota fica 4 semitons acima da primeira.' : 'A terceira nota fica só 3 semitons acima da primeira.', run(int(r, 55, 62), id)) },
      },
    },
    {
      id: 't-penta', title: 'Pentatônicas', summary: 'Tirar duas notas para nunca errar', icon: 'bolt', patch: 'pick',
      cards: [
        { title: 'Subtraindo o conflito', text: ['Na escala maior, os dois semitons são os pontos de atrito. Tire uma nota de cada par, a 4ª e a 7ª, e sobram cinco que combinam entre si.', 'A pentatônica maior é 2 2 3 2 3. Começando na sexta nota, as mesmas cinco viram a pentatônica menor: 3 2 2 3 2.'], demo: { t: 'steps', scale: 'major', tonic: 'C', compare: ['major', 'penta-major'], mood: true }, listen: [{ name: 'As cinco começando em Lá', clip: run(57, 'penta-minor'), step: 0.3 }, { name: 'Frase de rock em Lá', clip: [[69], [72], [74], [72], [69], [67], [69], [], [67], [64], [67], [69], [], [], [], []], step: 0.2, voice: 'crunch', drums: 'rock', beatLength: 0.4 }] },
        { title: 'Preto no branco', text: ['As cinco teclas pretas do piano formam uma pentatônica: Sol♭ maior, ou Mi♭ menor. Improvise só nas pretas e tudo soa bem.', tex`$$7 + 5 = \dest{12}$$ Cinco é o que falta em sete: tire a escala de Dó maior do relógio e sobra uma pentatônica.`], demo: { t: 'improv', piano: true, notes: [61, 63, 66, 68, 70, 73, 75], names: ['D♭', 'E♭', 'G♭', 'A♭', 'B♭', 'D♭', 'E♭'], base: [[39, 58, 63, 66], [37, 56, 61, 65], [47, 59, 63, 66], [37, 56, 61, 65]], band: { style: 'rock', beatLength: 0.5 } } },
      ],
      questions: {
        'major-clock': (r) => { const k = pick(r, KEYS); return { t: 'clock', question: `Marque as cinco notas da pentatônica maior de ${k}`, target: scalePitches(pitch(k), 'penta-major'), given: [pitch(k)], explain: `${spellScale(k, 'penta-major').join(' ')}: a escala maior sem a 4ª e a 7ª.` } },
        'minor-play': (r) => { const k = pick(r, ['A', 'E', 'D', 'G', 'B']); return { t: 'keyboard', question: `Toque a pentatônica menor de ${k}, em ordem`, target: scalePitches(pitch(k), 'penta-minor'), order: true, given: [pitch(k)], explain: `${spellScale(k, 'penta-minor').join(' ')}. Passos 3 2 2 3 2.` } },
        'dropped-notes': (r) => withShowcase(choice(r, 'Quais notas saem da escala maior para virar pentatônica?', 'A 4ª e a 7ª', ['A 2ª e a 5ª', 'A 3ª e a 6ª', 'A 1ª e a 5ª'], 'São as duas que ficam a um semitom de uma vizinha.'), { clip: [...run(60, 'major'), [], ...run(60, 'penta-major')], step: 0.2 }),
        recipe: (r) => { const p = pick(r, SCALES['penta-minor'].steps.map((_, i) => i)); const s = SCALES['penta-minor'].steps; return withShowcase({ t: 'number', question: `Complete a receita da pentatônica menor: ${s.map((x, i) => (i === p ? '_' : x)).join(' ')}`, answer: s[p], explain: `A soma tem que dar 12: ${s.join(' + ')}.` }, { clip: run(57, 'penta-minor'), step: 0.3, voice: 'crunch' }) },
      },
    },
    {
      id: 't-modes', title: 'Modos', summary: 'Girar a escala como quem gira um volante', icon: 'rust', patch: 'hexagon',
      cards: [
        { title: 'Rotação', text: ['Pegue 2 2 1 2 2 2 1 e mande o primeiro número para o fim: 2 1 2 2 2 1 2. Nasceu o dórico. Gire de novo e vem o frígio.', 'São sete números, então são sete rotações, e cada uma é um modo. As notas não mudam, muda quem é a casa.'], demo: { t: 'home', scale: 'major', tonic: 'C', degrees: [0, 1, 2, 3, 4, 5, 6] } },
        { title: 'O clima de cada um', text: ['Jônio é a própria maior. Dórico é um menor esperançoso. Frígio começa com semitom e soa ameaçador, o favorito do thrash. Lídio flutua. Mixolídio é rock e baião. Eólio é a menor natural. Lócrio nunca descansa.'], demo: { t: 'steps', scale: 'major', tonic: 'A', compare: ['major', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'minor', 'locrian'], mood: true }, listen: [{ name: 'Riff frígio', clip: [[45], [45], [46, 53, 58], [45], [45], [48, 55, 60], [46, 53, 58], [45, 52, 57]], step: 0.2, voice: 'metal', muted: true, drums: 'metal', beatLength: 0.4, scale: 'phrygian' }, { name: 'Frase dórica', clip: [[57], [60], [62], [64], [66], [64], [62], [60], [57]], step: 0.24, voice: 'crunch', drums: 'rock', beatLength: 0.48, scale: 'dorian' }, { name: 'Riff mixolídio', clip: [[45], [57], [55], [57], [45], [61], [62], [61], [57]], step: 0.24, voice: 'crunch', drums: 'rock', beatLength: 0.48, scale: 'mixolydian' }, { name: 'Frase lídia', clip: [[57], [61], [63], [64], [68], [64], [63], [61], [57]], step: 0.3, voice: 'clean', drums: 'slow', beatLength: 0.6, scale: 'lydian' }] },
      ],
      questions: {
        steps: (r) => { const names = ['Jônio', 'Dórico', 'Frígio', 'Lídio', 'Mixolídio', 'Eólio', 'Lócrio']; const k = int(r, 1, 6); const p = SCALES.major.steps; return withShowcase(choice(r, `Qual modo tem os passos ${[...p.slice(k), ...p.slice(0, k)].join(' ')}?`, names[k], names, `É a escala maior começando na ${k + 1}ª nota: ${names[k]}.`), { clip: run(57, MODES[k]), step: 0.26 }) },
        rotate: (r) => { const k = int(r, 1, 6); const p = SCALES.major.steps.map(String); return withShowcase({ t: 'build', question: `Gire 2 2 1 2 2 2 1 em ${k} ${k === 1 ? 'posição' : 'posições'} para a esquerda`, pieces: [...p].sort(), answer: [...p.slice(k), ...p.slice(0, k)], explain: `Os ${k === 1 ? 'primeiro número vai' : `${k} primeiros números vão`} para o fim: ${[...p.slice(k), ...p.slice(0, k)].join(' ')}.`.replace('Os primeiro', 'O primeiro') }, { clip: run(57, MODES[k]), step: 0.26 }) },
        listen: (r) => { const id = pick(r, ['phrygian', 'lydian', 'major', 'minor'] as const); return choice(r, 'Qual destas escalas está tocando?', SCALES[id].name, ['Frígio', 'Lídio', 'Maior', 'Menor natural'], { phrygian: 'Começa com um semitom, já tenso.', lydian: 'A quarta nota é mais alta que na maior: flutua.', major: '2 2 1 no começo: a escala de sempre.', minor: '2 1 2 no começo: triste, sem tensão extra.' }[id], run(int(r, 55, 60), id)) },
      },
    },
  ],
}

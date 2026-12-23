import { INTERVALS, mod12, pitch, scalePitches, SHARPS, spellScale } from '../../music/scales'
import { blockChord, voiceLed, choice, rhythmClip, int, pick, shuffle } from './helpers'
import type { Theme } from './types'

/** Começo de melodias que quase todo mundo conhece, para ancorar cada salto. */
const ANCHOR: Record<number, string> = {
  3: 'como o começo de Greensleeves', 4: 'como o começo de When the Saints Go Marching In', 5: 'como o começo da Marcha Nupcial de Wagner',
  7: 'como o começo de Brilha, Brilha, Estrelinha', 12: 'a mesma nota, mais aguda',
}
const capitalize = (s: string) => s[0].toUpperCase() + s.slice(1)

export const earTheme: Theme = {
  id: 'ear', name: 'Ouvido', color: '#a4cf3b', objective: 'Reconhecer pelo som o que você já sabe explicar.',
  lessons: [
    {
      id: 't-hear-leaps', title: 'Reconhecer saltos', summary: 'Cantar, comparar e só depois dar nome', icon: 'headphones', patch: 'shield',
      cards: [
        { title: 'Cante antes de responder', text: ['Ouça, repita com a voz e só então dê o nome. Para cantar, a cabeça precisa medir a distância, e é essa medida que você quer treinar.', 'Não precisa cantar bonito. Murmurar já serve.'], demo: { t: 'melody' }, listen: [{ name: 'Cante isto', clip: [[60], [64], [67], [64], [60]], step: 0.55 }, { name: 'Agora desce', clip: [[67], [64], [60], [64], [67]], step: 0.55 }, { name: 'Um passo e um salto', clip: [[60], [62], [60], [67], [60]], step: 0.55 }] },
        { title: 'Melodias de apoio', text: ['Ligue cada salto ao começo de uma melodia que você já conhece. Terça menor: Greensleeves. Terça maior: When the Saints Go Marching In.', 'Quarta justa: a Marcha Nupcial de Wagner. Quinta justa: Brilha, Brilha, Estrelinha, no salto entre os dois "brilha".'], demo: { t: 'melody' }, listen: [{ name: 'Terça menor: Greensleeves', clip: rhythmClip([0.5, 1, 0.5, 0.75, 0.25, 0.5], [57, 60, 62, 64, 65, 64]), step: 0.15 }, { name: 'Terça maior: When the Saints', clip: rhythmClip([0.5, 0.5, 0.5, 1.5], [60, 64, 65, 67]), step: 0.15 }, { name: 'Quarta: Marcha Nupcial', clip: rhythmClip([1, 0.75, 0.25, 1], [60, 65, 65, 65]), step: 0.15 }, { name: 'Quinta: Brilha, Brilha', clip: rhythmClip([0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 1], [60, 60, 67, 67, 69, 69, 67]), step: 0.17 }] },
      ],
      questions: {
        leap: (r) => { const set = pick(r, [[3, 5, 7], [4, 5, 7], [3, 4, 7], [5, 7, 12], [4, 7, 12], [3, 4, 5, 7]]); const n = pick(r, set); const a = int(r, 54, 65); return choice(r, 'Que salto é este, de baixo para cima?', capitalize(INTERVALS[n]), set.map((x) => capitalize(INTERVALS[x])), `${n} semitons: ${ANCHOR[n]}.`, [[a], [a + n]]) },
        imitate: (r) => { const k = pick(r, [0, 2, 5, 7]); const s = shuffle(r, scalePitches(k, 'penta-major')).slice(0, 3); return { t: 'keyboard', question: 'Ouça as três notas e toque igual, começando pela marcada', target: s, order: true, given: [s[0]], listen: s.map((p) => [60 + p]), explain: `Eram ${s.map((p) => SHARPS[p]).join(' ')}. Se travou, cante a melodia e procure uma nota por vez.` } },
        bigger: (r) => { const a = int(r, 1, 7); const b = pick(r, [a + 2, a + 3, a + 4]); const first = r() < 0.5; const [x, y] = first ? [b, a] : [a, b]; const m = int(r, 55, 62); return choice(r, 'Você vai ouvir dois saltos. Qual é o maior?', first ? 'O primeiro' : 'O segundo', ['O primeiro', 'O segundo'], `O primeiro tem ${x} ${x === 1 ? 'semitom' : 'semitones'} e o segundo tem ${y}.`, [[m], [m + x], [], [m], [m + y]]) },
        contour: (r) => { const m = int(r, 58, 64); const [a, b] = [int(r, 2, 6), int(r, 2, 6)]; const [name, d1, d2] = pick(r, [['Sobe e sobe', a, a + b], ['Desce e desce', -a, -a - b], ['Sobe e desce', a, a - b], ['Desce e sobe', -a, b - a]] as [string, number, number][]); return choice(r, 'Que desenho a melodia faz?', name, ['Sobe e sobe', 'Desce e desce', 'Sobe e desce', 'Desce e sobe'], 'Acompanhe com a mão no ar enquanto ouve: ela mostra para onde a voz foi.', [[m], [m + d1], [m + d2]]) },
      },
    },
    {
      id: 't-hear-chords', title: 'Tirar acordes de ouvido', summary: 'Primeiro o baixo, depois maior ou menor', icon: 'microphone', patch: 'hexagon',
      cards: [
        { title: 'Comece pelo baixo', text: ['Para tirar uma música, não cace o acorde inteiro. Cante a nota mais grave de cada compasso e procure essa nota no instrumento. Quase sempre ela é a tônica.', 'Depois decida uma coisa só: é maior ou é menor?'], demo: { t: 'voices', bass: true }, listen: [{ name: 'C F G Am', names: ['C', 'F', 'G', 'Am'], clip: voiceLed([0, 3, 4, 5]), step: 0.8 }, { name: 'Am F C G', names: ['Am', 'F', 'C', 'G'], clip: voiceLed([5, 3, 0, 4]), step: 0.8 }] },
        { title: 'Ache a casa', text: ['A casa é o acorde em que a música poderia acabar. Achou a casa, achou o tom, e com ele os sete acordes do campo harmônico.', 'Teste primeiro o I, o IV, o V e o vi. No rock e no pop eles resolvem a maioria das músicas.'], demo: { t: 'voices', bass: true }, listen: [{ name: 'Onde é a casa?', names: ['F', 'G', 'Am', 'F', 'G', 'C'], clip: voiceLed([3, 4, 5, 3, 4, 0]), step: 0.7, band: { beats: 2 } }] },
      ],
      questions: {
        'second-chord': (r) => { const [t, s] = pick(r, [['C', 0], ['D', 2], ['G', -5]] as [string, number][]); const esc = spellScale(t, 'major'); const name: Record<number, string> = { 3: esc[3], 4: esc[4], 5: `${esc[5]}m` }; const i = pick(r, [3, 4, 5]); return choice(r, `O primeiro acorde é ${t}. Qual é o segundo?`, name[i], Object.values(name), { 3: 'O baixo subiu 5 semitons: é o IV.', 4: 'O baixo subiu 7 semitons: é o V.', 5: 'O baixo subiu 9 semitons e o acorde é menor: é o vi.' }[i]!, voiceLed([0, i], s), 0.8) },
        intruder: (r) => { const m = int(r, 55, 60); const i = int(r, 0, 2); const names = ['O primeiro', 'O segundo', 'O terceiro']; return choice(r, 'Dois acordes são maiores e um é menor. Qual é o menor?', names[i], names, 'No menor, a nota do meio é um semitom mais baixa e o som fecha.', [0, 5, 7].map((d, j) => blockChord(m + d, j === i ? 'm' : '')), 0.9) },
        bass: (r) => { const g = shuffle(r, [3, 4, 5]).slice(0, 2); const target = [0, ...g].map((i) => pitch(spellScale('C', 'major')[i])); return { t: 'keyboard', question: 'Toque o baixo destes três acordes, em ordem, começando pela nota marcada', target, order: true, given: [0], listen: voiceLed([0, ...g]), explain: `O baixo fez ${target.map((p) => SHARPS[mod12(p)]).join(' ')}. Repare que é a tônica de cada acorde.` } },
        loop: (r) => { const g = pick(r, [[0, 4, 5, 3], [0, 5, 3, 4], [0, 3, 4, 0]]); const name = (x: number[]) => x.map((i) => ['C', 'Dm', 'Em', 'F', 'G', 'Am'][i]).join(' '); return choice(r, 'Qual sequência está tocando?', name(g), [[0, 4, 5, 3], [0, 5, 3, 4], [0, 3, 4, 0]].map(name), { 4: 'O segundo baixo subiu bastante, até o G, e o terceiro acorde é menor.', 5: 'O segundo acorde já é menor: é o Am.', 3: 'Nenhum acorde menor, e o último é igual ao primeiro.' }[g[1]]!, voiceLed(g), 0.8) },
      },
    },
  ],
}

import { INTERVALS, mod12, pitch, scalePitches, SHARPS, spellScale } from '../../music/escalas'
import { bloco, caminho, choice, figurado, int, pick, shuffle } from './ajuda'
import type { Theme } from './tipos'

/** Começo de melodias que quase todo mundo conhece, para ancorar cada salto. */
const ANCORA: Record<number, string> = {
  3: 'como o começo de Greensleeves', 4: 'como o começo de When the Saints Go Marching In', 5: 'como o começo da Marcha Nupcial de Wagner',
  7: 'como o começo de Brilha, Brilha, Estrelinha', 12: 'a mesma nota, mais aguda',
}
const maiuscula = (s: string) => s[0].toUpperCase() + s.slice(1)

export const ouvido: Theme = {
  id: 'ouvido', nome: 'Ouvido', cor: '#a4cf3b', objetivo: 'Reconhecer pelo som o que você já sabe explicar.',
  lessons: [
    {
      id: 't-ouvir-saltos', titulo: 'Reconhecer saltos', resumo: 'Cantar, comparar e só depois dar nome', icon: 'fone', patch: 'escudo',
      cartoes: [
        { titulo: 'Cante antes de responder', texto: ['Ouça, repita com a voz e só então dê o nome. Para cantar, a cabeça precisa medir a distância, e é essa medida que você quer treinar.', 'Não precisa cantar bonito. Murmurar já serve.'], demo: { t: 'melodia' }, ouvir: [{ nome: 'Cante isto', clip: [[60], [64], [67], [64], [60]], passo: 0.55 }, { nome: 'Agora desce', clip: [[67], [64], [60], [64], [67]], passo: 0.55 }, { nome: 'Um passo e um salto', clip: [[60], [62], [60], [67], [60]], passo: 0.55 }] },
        { titulo: 'Melodias de apoio', texto: ['Ligue cada salto ao começo de uma melodia que você já conhece. Terça menor: Greensleeves. Terça maior: When the Saints Go Marching In.', 'Quarta justa: a Marcha Nupcial de Wagner. Quinta justa: Brilha, Brilha, Estrelinha, no salto entre os dois "brilha".'], demo: { t: 'melodia' }, ouvir: [{ nome: 'Terça menor: Greensleeves', clip: figurado([0.5, 1, 0.5, 0.75, 0.25, 0.5], [57, 60, 62, 64, 65, 64]), passo: 0.15 }, { nome: 'Terça maior: When the Saints', clip: figurado([0.5, 0.5, 0.5, 1.5], [60, 64, 65, 67]), passo: 0.15 }, { nome: 'Quarta: Marcha Nupcial', clip: figurado([1, 0.75, 0.25, 1], [60, 65, 65, 65]), passo: 0.15 }, { nome: 'Quinta: Brilha, Brilha', clip: figurado([0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 1], [60, 60, 67, 67, 69, 69, 67]), passo: 0.17 }] },
      ],
      perguntas: {
        salto: (r) => { const set = pick(r, [[3, 5, 7], [4, 5, 7], [3, 4, 7], [5, 7, 12], [4, 7, 12], [3, 4, 5, 7]]); const n = pick(r, set); const a = int(r, 54, 65); return choice(r, 'Que salto é este, de baixo para cima?', maiuscula(INTERVALS[n]), set.map((x) => maiuscula(INTERVALS[x])), `${n} semitons: ${ANCORA[n]}.`, [[a], [a + n]]) },
        imitar: (r) => { const k = pick(r, [0, 2, 5, 7]); const s = shuffle(r, scalePitches(k, 'penta-maior')).slice(0, 3); return { t: 'teclado', pergunta: 'Ouça as três notas e toque igual, começando pela marcada', alvo: s, ordem: true, dado: [s[0]], ouvir: s.map((p) => [60 + p]), explica: `Eram ${s.map((p) => SHARPS[p]).join(' ')}. Se travou, cante a melodia e procure uma nota por vez.` } },
        maior: (r) => { const a = int(r, 1, 7); const b = pick(r, [a + 2, a + 3, a + 4]); const primeiro = r() < 0.5; const [x, y] = primeiro ? [b, a] : [a, b]; const m = int(r, 55, 62); return choice(r, 'Você vai ouvir dois saltos. Qual é o maior?', primeiro ? 'O primeiro' : 'O segundo', ['O primeiro', 'O segundo'], `O primeiro tem ${x} ${x === 1 ? 'semitom' : 'semitons'} e o segundo tem ${y}.`, [[m], [m + x], [], [m], [m + y]]) },
        desenho: (r) => { const m = int(r, 58, 64); const [a, b] = [int(r, 2, 6), int(r, 2, 6)]; const [nome, d1, d2] = pick(r, [['Sobe e sobe', a, a + b], ['Desce e desce', -a, -a - b], ['Sobe e desce', a, a - b], ['Desce e sobe', -a, b - a]] as [string, number, number][]); return choice(r, 'Que desenho a melodia faz?', nome, ['Sobe e sobe', 'Desce e desce', 'Sobe e desce', 'Desce e sobe'], 'Acompanhe com a mão no ar enquanto ouve: ela mostra para onde a voz foi.', [[m], [m + d1], [m + d2]]) },
      },
    },
    {
      id: 't-ouvir-acordes', titulo: 'Tirar acordes de ouvido', resumo: 'Primeiro o baixo, depois maior ou menor', icon: 'microfone', patch: 'hexagono',
      cartoes: [
        { titulo: 'Comece pelo baixo', texto: ['Para tirar uma música, não cace o acorde inteiro. Cante a nota mais grave de cada compasso e procure essa nota no instrumento. Quase sempre ela é a tônica.', 'Depois decida uma coisa só: é maior ou é menor?'], demo: { t: 'vozes', baixo: true }, ouvir: [{ nome: 'C F G Am', nomes: ['C', 'F', 'G', 'Am'], clip: caminho([0, 3, 4, 5]), passo: 0.8 }, { nome: 'Am F C G', nomes: ['Am', 'F', 'C', 'G'], clip: caminho([5, 3, 0, 4]), passo: 0.8 }] },
        { titulo: 'Ache a casa', texto: ['A casa é o acorde em que a música poderia acabar. Achou a casa, achou o tom, e com ele os sete acordes do campo harmônico.', 'Teste primeiro o I, o IV, o V e o vi. No rock e no pop eles resolvem a maioria das músicas.'], demo: { t: 'vozes', baixo: true }, ouvir: [{ nome: 'Onde é a casa?', nomes: ['F', 'G', 'Am', 'F', 'G', 'C'], clip: caminho([3, 4, 5, 3, 4, 0]), passo: 0.7, banda: { tempos: 2 } }] },
      ],
      perguntas: {
        segundo: (r) => { const [t, s] = pick(r, [['C', 0], ['D', 2], ['G', -5]] as [string, number][]); const esc = spellScale(t, 'maior'); const nome: Record<number, string> = { 3: esc[3], 4: esc[4], 5: `${esc[5]}m` }; const i = pick(r, [3, 4, 5]); return choice(r, `O primeiro acorde é ${t}. Qual é o segundo?`, nome[i], Object.values(nome), { 3: 'O baixo subiu 5 semitons: é o IV.', 4: 'O baixo subiu 7 semitons: é o V.', 5: 'O baixo subiu 9 semitons e o acorde é menor: é o vi.' }[i]!, caminho([0, i], s), 0.8) },
        intruso: (r) => { const m = int(r, 55, 60); const i = int(r, 0, 2); const nomes = ['O primeiro', 'O segundo', 'O terceiro']; return choice(r, 'Dois acordes são maiores e um é menor. Qual é o menor?', nomes[i], nomes, 'No menor, a nota do meio é um semitom mais baixa e o som fecha.', [0, 5, 7].map((d, j) => bloco(m + d, j === i ? 'm' : '')), 0.9) },
        baixo: (r) => { const g = shuffle(r, [3, 4, 5]).slice(0, 2); const alvo = [0, ...g].map((i) => pitch(spellScale('C', 'maior')[i])); return { t: 'teclado', pergunta: 'Toque o baixo destes três acordes, em ordem, começando pela nota marcada', alvo, ordem: true, dado: [0], ouvir: caminho([0, ...g]), explica: `O baixo fez ${alvo.map((p) => SHARPS[mod12(p)]).join(' ')}. Repare que é a tônica de cada acorde.` } },
        roda: (r) => { const g = pick(r, [[0, 4, 5, 3], [0, 5, 3, 4], [0, 3, 4, 0]]); const nome = (x: number[]) => x.map((i) => ['C', 'Dm', 'Em', 'F', 'G', 'Am'][i]).join(' '); return choice(r, 'Qual sequência está tocando?', nome(g), [[0, 4, 5, 3], [0, 5, 3, 4], [0, 3, 4, 0]].map(nome), { 4: 'O segundo baixo subiu bastante, até o G, e o terceiro acorde é menor.', 5: 'O segundo acorde já é menor: é o Am.', 3: 'Nenhum acorde menor, e o último é igual ao primeiro.' }[g[1]]!, caminho(g), 0.8) },
      },
    },
  ],
}

import { accidentals, FIFTHS, FLATS, harmonicField, MAJOR_KEYS, mod12, pitch, spellScale } from '../../music/scales'
import { both, voiceLed, choice, chordClips, withShowcase, int, KEYS, pick, plural, rootMidi, run, shuffle } from './helpers'
import type { Theme } from './types'

export const keysTheme: Theme = {
  id: 'keys', name: 'Tons', color: '#9b6bff', objective: 'O que quer dizer uma música estar "em Sol", e como mudar isso.',
  lessons: [
    {
      id: 't-fifths', title: 'Círculo das quintas', summary: 'O mapa de todos os tons, de 7 em 7', icon: 'vinyl', patch: 'circle',
      cards: [
        { title: 'De sete em sete', text: ['Saia de Dó e some 7: Sol. Mais 7: Ré. Mais 7: Lá. Você passa por todas as doze notas antes de voltar, porque 7 e 12 não têm divisor em comum.', 'Cada passo para a direita acrescenta um sustenido à escala. Para a esquerda, um bemol.'], demo: { t: 'clock', notes: [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5], start: 'fifths' }, listen: [{ name: 'De 7 em 7: todas as doze', clip: Array.from({ length: 13 }, (_, i) => [60 + mod12(i * 7)]), step: 0.4, draws: true }, { name: 'De 3 em 3: só quatro', clip: [0, 3, 6, 9, 0].map((x) => [60 + x]), step: 0.4, draws: true }, { name: 'De 4 em 4: só três', clip: [0, 4, 8, 0].map((x) => [60 + x]), step: 0.4, draws: true }] },
        { title: 'Contando acidentes', text: ['Dó tem zero. Sol tem 1 sustenido, Ré tem 2, Lá tem 3. Do outro lado, Fá tem 1 bemol, Si♭ tem 2, Mi♭ tem 3.', 'E uma surpresa: sete notas seguidas do círculo, F C G D A E B, são exatamente a escala de Dó maior.'], demo: { t: 'fifths' } },
      ],
      questions: {
        accidentals: (r) => { const k = pick(r, MAJOR_KEYS.filter((x) => x !== 'C')); const n = accidentals(k); return withShowcase(choice(r, `Quantos acidentes tem ${k} maior?`, plural(Math.abs(n), n > 0 ? 'sustenido' : 'bemol', n > 0 ? 'sharps' : 'bemóis'), [1, 2, 3, 4, 5].flatMap((x) => [plural(x, 'sustenido', 'sharps'), plural(x, 'bemol', 'bemóis')]), `${k} está a ${plural(Math.abs(n), 'step', 'steps')} de Dó no círculo: ${spellScale(k, 'major').join(' ')}.`), { clip: run(rootMidi(k), 'major'), step: 0.26 }) },
        'fifth-above': (r) => { const i = int(r, 2, 10); return { t: 'clock', question: `Marque a quinta acima de ${FIFTHS[i]}`, target: [pitch(FIFTHS[i + 1])], given: [pitch(FIFTHS[i])], explain: `${FIFTHS[i]} mais 7 semitons é ${FIFTHS[i + 1]}.` } },
        'why-twelve': (r) => withShowcase(choice(r, 'Por que andar de 7 em 7 passa por todas as doze notas?', 'Porque 7 e 12 não têm divisor em comum', ['Porque 7 é ímpar', 'Porque existem 7 teclas brancas', 'Porque 7 é mais da metade de 12'], 'De 3 em 3 você só visita 4 notas, porque 3 divide 12. O 7 não divide nem compartilha divisor, então só volta depois das doze.'), { clip: Array.from({ length: 13 }, (_, i) => [60 + mod12(i * 7)]), step: 0.22 }),
        sequence: (r) => { const i = int(r, 2, 7); const s = FIFTHS.slice(i, i + 4); return withShowcase({ t: 'build', question: `Continue o círculo das quintas a partir de ${s[0]}`, pieces: shuffle(r, s.slice(1)), answer: s.slice(1), explain: `Sempre mais 7: ${s.join(', ')}.` }, chordClips(s, { step: 0.5 })) },
      },
    },
    {
      id: 't-degrees', title: 'Graus', summary: 'Tônica, tensão e a volta para casa', icon: 'garage', patch: 'shield',
      cards: [
        { title: 'Números em vez de nomes', text: ['Numere as notas da escala de I a VII. O I é a casa. O V é a tensão que quer voltar para casa. O IV é o passeio.', 'Pensando em graus, uma música vira receita: I V vi IV é a mesma em qualquer tom.'], demo: { t: 'voices' }, listen: [{ name: 'I IV V I em Dó', names: ['I: C', 'IV: F', 'V: G', 'I: C'], clip: [[48, 60, 64, 67], [53, 60, 65, 69], [55, 59, 62, 67], [48, 60, 64, 67]] }, { name: 'I V vi IV em Sol', names: ['I: G', 'V: D', 'vi: Em', 'IV: C'], clip: [[43, 59, 62, 67], [50, 57, 62, 66], [52, 59, 64, 67], [48, 60, 64, 67]] }, { name: 'I V vi IV em Dó', names: ['I: C', 'V: G', 'vi: Am', 'IV: F'], clip: voiceLed([0, 4, 5, 3]) }] },
      ],
      questions: {
        'note-name': (r) => { const k = pick(r, KEYS); const i = pick(r, [1, 2, 3, 4, 5]); const s = spellScale(k, 'major'); return withShowcase(choice(r, `Qual é a ${i + 1}ª nota (grau ${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][i]}) de ${k} maior?`, s[i], s.filter((_, j) => j !== i), `${s.map((n, j) => (j === i ? `[${n}]` : n)).join(' ')}.`), { clip: run(rootMidi(k), 'major').slice(0, i + 1), step: 0.3 }) },
        'play-fifth': (r) => { const k = pick(r, KEYS); return { t: 'keyboard', question: `Toque o V grau de ${k} maior`, target: [mod12(pitch(k) + 7)], order: false, given: [pitch(k)], explain: `O quinto grau está 7 semitons acima: ${spellScale(k, 'major')[4]}.` } },
        'hear-cadence': (r) => { const home = r() < 0.5; return choice(r, 'Essa sequência termina em casa ou fica no ar?', home ? 'Termina em casa' : 'Fica no ar', ['Termina em casa', 'Fica no ar'], home ? 'O último acorde é o I: descansa.' : 'Parou no V: o ouvido pede a volta.', [[48, 60, 64, 67], [53, 60, 65, 69], ...(home ? [[55, 59, 62, 67], [48, 60, 64, 67]] : [[48, 60, 64, 67], [55, 59, 62, 67]])]) },
      },
    },
    {
      id: 't-transpose', title: 'Trocar de tom', summary: 'Somar o mesmo número em tudo', icon: 'van', patch: 'banner',
      cards: [
        { title: 'Uma soma só', text: ['Transpor é somar a mesma distância a todas as notas. De Dó para Ré são 2: então C F G vira D G A.', 'As distâncias entre os acordes não mudam, por isso a música continua a mesma. É o que o botão de tom faz na página de músicas.', 'Capotraste é a mesma conta na guitarra: na casa 2, tudo soa 2 semitons acima.'], demo: { t: 'transpose' } },
      ],
      questions: {
        sequence: (r) => { const a = pick(r, ['C', 'G', 'D', 'A']); const b = pick(r, ['C', 'G', 'D', 'A', 'E', 'F'].filter((x) => x !== a)); const from = [0, 4, 5, 3].map((i) => harmonicField(a)[i]); const to = [0, 4, 5, 3].map((i) => harmonicField(b)[i]); return withShowcase({ t: 'build', question: `Passe ${from.join(' ')} de ${a} para ${b}`, pieces: shuffle(r, to), answer: to, explain: `Some ${mod12(pitch(b) - pitch(a))} semitons a cada um: ${to.join(' ')}.` }, chordClips([...from, ...to], { step: 0.5 })) },
        capo: (r) => { const c = int(r, 1, 5); const shape = pick(r, ['C', 'G', 'D', 'A', 'E']); const s = mod12(pitch(shape) + c); return withShowcase(choice(r, `Capotraste na casa ${c}, forma de ${shape}. Que acorde soa?`, FLATS[s], [FLATS[mod12(s + 1)], FLATS[mod12(s - 1)], FLATS[mod12(s + 2)], shape], `${shape} mais ${c} é ${both(s)}.`), chordClips([shape, FLATS[s]])) },
        semitones: (r) => { const a = int(r, 0, 11); const b = mod12(a + int(r, 1, 11)); return withShowcase({ t: 'number', question: `Para passar de ${FLATS[a]} para ${FLATS[b]}, quantos semitons você soma?`, answer: mod12(b - a), explain: `No relógio, de ${a} até ${b} são ${mod12(b - a)}.` }, [[60 + a], [60 + a + mod12(b - a)]]) },
      },
    },
  ],
}

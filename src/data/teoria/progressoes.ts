import { DEGREES, dominantOf, FIFTHS, harmonicField, mod12, pitch, SCALES, scalePitches, spellChord, spellScale } from '../../music/escalas'
import { caminho, choice, int, KEYS, pick, run, shuffle } from './ajuda'
import type { Theme } from './tipos'

/** Tons de guitarra, com poucos acidentes. */
const ABERTOS = ['C', 'G', 'D', 'A', 'E']
const MENORES = ['A', 'E', 'D', 'B', 'G', 'C']
/** Blues básico: o grau de cada um dos doze compassos. */
const BLUES = [0, 0, 0, 0, 3, 3, 0, 0, 4, 3, 0, 0]
const setimas = (k: string) => spellScale(k, 'maior').map((n) => `${n}7`)
const GIROS = [[0, 4, 5, 3], [0, 5, 3, 4], [5, 3, 0, 4]]
/** O G7 na vizinhança dos acordes de `caminho`. */
const V7 = [55, 59, 62, 65]

export const progressoes: Theme = {
  id: 'progressoes', nome: 'Progressões', cor: '#4fa8ff', objetivo: 'Como um acorde puxa o outro: sair de casa, criar tensão e voltar.',
  lessons: [
    {
      id: 't-tensao', titulo: 'Tensão e resolução', resumo: 'Por que o V7 quer voltar para casa', icon: 'fogo', patch: 'escudo',
      cartoes: [
        { titulo: 'O ímã dentro do V7', texto: ['O acorde do 5º grau com sétima se chama dominante. No tom de Dó ele é o G7: G B D F.', 'Entre B e F há 6 semitons: o trítono, a distância mais inquieta de todas. O B sobe um semitom e vira C. O F desce um semitom e vira E. A tensão se fecha dentro do acorde de Dó.'], demo: { t: 'relogio', notas: [7, 11, 2, 5], ligar: 'poligono' }, ouvir: [{ nome: 'G7 e C', clip: [V7, [48, 60, 64, 67]], passo: 0.9 }, { nome: 'Só o trítono', clip: [[59, 65], [60, 64]], passo: 0.9 }] },
        { titulo: 'Quatro jeitos de terminar', texto: ['O fim de uma frase se chama cadência. V e depois I é o ponto final. IV e depois I é o amém das igrejas, mais manso.', 'Parar no V deixa a pergunta no ar. E V seguido de vi é a cadência de engano: você espera a casa e cai no vizinho triste.'], ouvir: [{ nome: 'V7 e I', clip: [...caminho([0, 3]), V7, ...caminho([0])], passo: 0.6 }, { nome: 'IV e I', clip: caminho([0, 4, 3, 0]), passo: 0.6 }, { nome: 'Para no V', clip: caminho([0, 3, 0, 4]), passo: 0.6 }, { nome: 'V7 e vi', clip: [...caminho([0, 3]), V7, ...caminho([5])], passo: 0.6 }] },
      ],
      perguntas: {
        dominante: (r) => { const k = pick(r, KEYS); const s = spellScale(k, 'maior'); return choice(r, `Qual acorde puxa com mais força para ${k}?`, dominantOf(k), [`${s[4]}m7`, `${s[3]}7M`, `${s[1]}m7`, `${s[5]}m7`], `O V7 de ${k} é ${dominantOf(k)}: ${spellChord(s[4], '7').join(' ')}. O trítono dele se fecha em ${k}.`) },
        resolve: (r) => { const k = pick(r, KEYS); const s = spellScale(k, 'maior'); return choice(r, `${dominantOf(k)} quer resolver em qual acorde?`, k, [s[4], s[3], s[1]], `O dominante mora 7 semitons acima da casa. Desça uma quinta a partir de ${s[4]} e você chega em ${k}.`) },
        tritono: (r) => { const s = pick(r, KEYS); const c = spellChord(spellScale(s, 'maior')[4], '7'); return { t: 'teclado', pergunta: `Toque as duas notas do trítono que existe em ${c[0]}7`, alvo: [pitch(c[1]), pitch(c[3])], ordem: false, dado: [pitch(c[0])], explica: `${c[0]}7 é ${c.join(' ')}. Da terça ${c[1]} até a sétima ${c[3]} são 6 semitons.` } },
        passo: (r) => { const k = pick(r, KEYS); const c = spellChord(spellScale(k, 'maior')[4], '7'); const t = spellChord(k, ''); const sobe = r() < 0.5; const [de, para] = sobe ? [c[1], t[0]] : [c[3], t[1]]; return { t: 'relogio', pergunta: `${c[0]}7 resolve em ${k}. O ${de} anda um semitom: marque onde ele chega`, alvo: [pitch(para)], dado: [pitch(de)], explica: `${de} ${sobe ? 'sobe' : 'desce'} um semitom e vira ${para}, que é ${sobe ? 'a tônica' : 'a terça'} de ${k} (${t.join(' ')}).` } },
        ouvir: (r) => { const s = int(r, -4, 4); const fim = pick(r, ['casa', 'ar', 'engano'] as const); const v = V7.map((m) => m + s); const clip = { casa: [...caminho([0, 3], s), v, ...caminho([0], s)], ar: [...caminho([0, 3, 0], s), v], engano: [...caminho([0, 3], s), v, ...caminho([5], s)] }[fim]; const nomes = { casa: 'Chegou em casa', ar: 'Ficou no ar', engano: 'Enganou: caiu no vi' }; return choice(r, 'Como essa frase termina?', nomes[fim], Object.values(nomes), { casa: 'V7 e depois I: ponto final.', ar: 'Parou no V7: falta a volta.', engano: 'O V7 prometeu a casa, mas veio o vi, que é menor.' }[fim], clip, 0.6) },
      },
    },
    {
      id: 't-tres-menores', titulo: 'As três menores', resumo: 'Harmônica e melódica, e para que servem', icon: 'caveira', patch: 'caixao',
      cartoes: [
        { titulo: 'O V que faltava', texto: ['Na menor natural o V sai menor. Em Lá menor ele é Em, que puxa pouco para casa, porque a 7ª nota fica longe da tônica: um tom inteiro.', 'Suba essa nota um semitom, de G para G♯, e o V vira E7. Agora sim ele puxa. Essa é a menor harmônica, e o salto de 3 semitons que sobra dá o tempero do metal neoclássico.'], demo: { t: 'passos', escala: 'harmonica', tonica: 'A' }, ouvir: [{ nome: 'Em e Am', clip: [[52, 59, 64, 67], [45, 60, 64, 69]], passo: 0.9 }, { nome: 'E7 e Am', clip: [[52, 59, 62, 68], [45, 60, 64, 69]], passo: 0.9 }] },
        { titulo: 'A melódica', texto: ['O salto de 3 é difícil de cantar. Suba também a 6ª nota e ele some: 2 1 2 2 2 2 1. É a menor melódica, triste embaixo e quase maior em cima.', 'Na tradição clássica ela sobe assim e desce como menor natural. Ninguém precisa escolher uma só: a mesma música pode usar as três.'], demo: { t: 'passos', escala: 'melodica', tonica: 'A' }, ouvir: [{ nome: 'Natural', clip: run(57, 'menor') }, { nome: 'Harmônica', clip: run(57, 'harmonica') }, { nome: 'Melódica', clip: run(57, 'melodica') }] },
      ],
      perguntas: {
        sensivel: (r) => { const k = pick(r, MENORES); const n = spellScale(k, 'menor')[6]; const h = spellScale(k, 'harmonica')[6]; return { t: 'teclado', pergunta: `Que nota entra no lugar de ${n} para ${k} menor virar harmônica?`, alvo: [pitch(h)], ordem: false, dado: [pitch(k)], explica: `A 7ª nota sobe um semitom: ${n} vira ${h}, colada na tônica ${k}.` } },
        grafia: (r) => { const k = pick(r, MENORES); const id = pick(r, ['harmonica', 'melodica'] as const); return choice(r, `Qual é a escala ${SCALES[id].nome.toLowerCase()} de ${k}?`, spellScale(k, id).join(' '), (['menor', 'harmonica', 'melodica', 'maior'] as const).map((x) => spellScale(k, x).join(' ')), id === 'harmonica' ? 'Da menor natural, só a 7ª nota sobe um semitom.' : 'Da menor natural, a 6ª e a 7ª sobem um semitom. A 3ª continua menor.') },
        receita: (r) => { const id = pick(r, ['harmonica', 'melodica'] as const); const p = SCALES[id].passos.map(String); return { t: 'montar', pergunta: `Monte os passos da ${SCALES[id].nome.toLowerCase()}, em semitons`, pecas: [...p].sort(), certa: p, explica: `${p.join(' ')}. ${id === 'harmonica' ? 'O 3 é o salto que nasce quando a 7ª sobe.' : 'Começa como menor, 2 1 2, e termina como maior, 2 2 1.'}` } },
        dominante: (r) => { const k = pick(r, MENORES); const s = spellScale(k, 'menor'); return choice(r, `Em ${k} menor, qual acorde a menor harmônica cria para puxar de volta para ${k}m?`, `${s[4]}7`, [`${s[4]}m7`, `${s[6]}m7`, `${s[3]}m7`, `${s[4]}7M`], `O V fica maior com sétima: ${s[4]}7, com as notas ${spellChord(s[4], '7').join(' ')}. O ${spellScale(k, 'harmonica')[6]} é a nota nova.`) },
        ouvir: (r) => { const id = pick(r, ['menor', 'harmonica', 'melodica'] as const); return choice(r, 'Qual das três menores está tocando?', SCALES[id].nome, ['Menor natural', 'Menor harmônica', 'Menor melódica'], { menor: 'O final é largo, um tom antes da tônica.', harmonica: 'Perto do fim há um salto grande, de 3 semitons.', melodica: 'Começa triste e o final sobe igual à escala maior.' }[id], run(int(r, 55, 60), id)) },
      },
    },
    {
      id: 't-progressoes', titulo: 'Progressões famosas', resumo: 'Por que tanta música usa os mesmos quatro', icon: 'van', patch: 'hexagono',
      cartoes: [
        { titulo: 'Três famílias', texto: ['Casa: I e vi. Passeio: IV e ii. Tensão: V e vii°. Os dois de cada família dividem duas notas, e por isso um pode entrar no lugar do outro.', 'Em Dó: C e Am têm C e E em comum. F e Dm têm F e A. Uma progressão é um passeio: sair de casa, criar tensão, voltar.'], demo: { t: 'relogio', notas: [0, 4, 7, 9], ligar: 'poligono' }, ouvir: [{ nome: 'I IV V I', clip: caminho([0, 3, 4, 0]), passo: 0.6 }, { nome: 'vi ii V I', clip: caminho([5, 1, 4, 0]), passo: 0.6 }] },
        { titulo: 'As mais tocadas', texto: ['I V vi IV é a do pop e do rock: Let It Be começa com ela. I vi IV V é a dos bailes antigos, como em Stand by Me. ii V I é a coluna do jazz.', 'Comece a primeira pelo vi e ela vira vi IV I V. São os mesmos quatro acordes, girados como um modo. É a roda de Zombie.'], ouvir: [{ nome: 'I V vi IV', clip: caminho([0, 4, 5, 3]), passo: 0.7 }, { nome: 'I vi IV V', clip: caminho([0, 5, 3, 4]), passo: 0.7 }, { nome: 'vi IV I V', clip: caminho([5, 3, 0, 4]), passo: 0.7 }, { nome: 'ii V I', clip: caminho([1, 4, 0]), passo: 0.7 }] },
        { titulo: 'No escuro', texto: ['Em tom menor os graus contam a partir da casa menor. i VI VII é a cavalgada do heavy metal: em Lá menor, Am F G.', 'i VII VI V desce como escada e termina num V maior: Am G F E. É a cadência andaluza, do flamenco ao rock.'], ouvir: [{ nome: 'Am F G Am', clip: [[45, 60, 64, 69], [41, 60, 65, 69], [43, 59, 62, 67], [45, 60, 64, 69]], passo: 0.7 }, { nome: 'Am G F E', clip: [[45, 60, 64, 69], [43, 59, 62, 67], [41, 57, 60, 65], [40, 56, 59, 64]], passo: 0.7 }] },
      ],
      perguntas: {
        montar: (r) => { const k = pick(r, KEYS); const g = pick(r, GIROS); const f = harmonicField(k); const certa = g.map((i) => f[i]); return { t: 'montar', pergunta: `Monte ${g.map((i) => DEGREES[i]).join(' ')} em ${k} maior`, pecas: shuffle(r, certa), certa, explica: `O campo de ${k} é ${f.join(' ')}. Pegando os graus na ordem: ${certa.join(' ')}.` } },
        graus: (r) => { const k = pick(r, KEYS); const g = pick(r, GIROS); const f = harmonicField(k); const certa = g.map((i) => DEGREES[i]); return { t: 'montar', pergunta: `Em ${k} maior, que graus são ${g.map((i) => f[i]).join(' ')}?`, pecas: shuffle(r, certa), certa, explica: `Conte a partir de ${k}: ${g.map((i) => `${f[i]} é o ${DEGREES[i]}`).join(', ')}.` } },
        familia: (r) => { const k = pick(r, KEYS); const f = harmonicField(k); const [nome, certa, fora] = pick(r, [['da casa', 5, [1, 3, 4]], ['do passeio', 1, [0, 4, 5]], ['do passeio', 3, [0, 4, 5]], ['da tensão', 4, [0, 1, 3, 5]]] as [string, number, number[]][]); return choice(r, `Em ${k} maior, qual acorde é da família ${nome}?`, f[certa], fora.map((i) => f[i]), `Casa é I e vi (${f[0]} e ${f[5]}), passeio é IV e ii (${f[3]} e ${f[1]}), tensão é V (${f[4]}).`) },
        menor: (r) => { const k = pick(r, ['A', 'E', 'D', 'B']); const s = spellScale(k, 'menor'); return choice(r, `Em ${k} menor, quais acordes são i VI VII?`, `${k}m ${s[5]} ${s[6]}`, [`${k}m ${s[6]} ${s[5]}`, `${k}m ${s[3]}m ${s[4]}m`, `${k}m ${s[5]}m ${s[6]}m`], `${k} menor é ${s.join(' ')}. A 6ª nota é ${s[5]} e a 7ª é ${s[6]}, e nas duas nasce acorde maior.`) },
        ouvir: (r) => { const menor = r() < 0.5; return choice(r, 'Os quatro acordes são os mesmos. A roda começa no I ou no vi?', menor ? 'No vi, que é menor' : 'No I, que é maior', ['No I, que é maior', 'No vi, que é menor'], menor ? 'vi IV I V: o primeiro acorde é menor e a volta soa mais dramática.' : 'I V vi IV: o primeiro acorde é maior e a volta soa mais aberta.', caminho(menor ? [5, 3, 0, 4] : [0, 4, 5, 3], int(r, -4, 4)), 0.7) },
      },
    },
    {
      id: 't-blues', titulo: 'Blues de doze compassos', resumo: 'Três acordes, três frases e uma nota azul', icon: 'bar', patch: 'faixa',
      cartoes: [
        { titulo: 'A forma', texto: ['O blues tem doze compassos, em três frases de quatro. Usa só I7, IV7 e V7. Aqui a sétima não pede resolução: ela é o tempero da casa.', 'Primeira frase: I I I I. Segunda: IV IV I I. Terceira: V IV I I. Muita banda troca o último I pelo V, para empurrar a próxima volta. O rock and roll nasceu dentro dessa forma.'], ouvir: [{ nome: 'Os doze em Lá', clip: BLUES.map((g) => [{ 0: 45, 3: 50, 4: 52 }[g]!, ...{ 0: [61, 64, 67], 3: [60, 62, 66], 4: [59, 62, 68] }[g]!]), passo: 0.6 }] },
        { titulo: 'A nota azul', texto: ['Pegue a pentatônica menor e ponha uma nota entre a 4ª e a 5ª, a 6 semitons da tônica. É a blue note, a nota azul. Passe por ela, sem morar nela.', 'O charme vem da mistura: melodia menor por cima de acorde maior. As duas terças não combinam, e é desse atrito que a gente gosta.'], demo: { t: 'passos', escala: 'blues', tonica: 'A' }, ouvir: [{ nome: 'Escala de blues em Lá', clip: run(57, 'blues') }] },
      ],
      perguntas: {
        compasso: (r) => { const k = pick(r, ABERTOS); const n = int(r, 0, 11); const c = setimas(k); return choice(r, `Blues básico em ${k}. Que acorde toca no compasso ${n + 1}?`, c[BLUES[n]], [c[0], c[3], c[4], c[1]], `Três frases: ${[0, 4, 8].map((i) => BLUES.slice(i, i + 4).map((g) => c[g]).join(' ')).join(', depois ')}.`) },
        contar: (r) => { const g = pick(r, [0, 3, 4]); return { t: 'numero', pergunta: `No blues básico, quantos dos doze compassos ficam no ${DEGREES[g]}7?`, certa: BLUES.filter((x) => x === g).length, explica: 'São 8 no I, 3 no IV e 1 no V: 8 + 3 + 1 = 12.' } },
        fim: (r) => { const k = pick(r, ABERTOS); const c = setimas(k); const certa = BLUES.slice(8).map((g) => c[g]); return { t: 'montar', pergunta: `Monte a última frase do blues básico em ${k}`, pecas: shuffle(r, certa), certa, explica: `V IV I I: ${certa.join(' ')}. A tensão chega no compasso 9 e desce até a casa.` } },
        'nota-azul': (r) => { const k = pick(r, [...ABERTOS, 'B']); return { t: 'teclado', pergunta: `Toque a nota azul de ${k}`, alvo: [mod12(pitch(k) + 6)], ordem: false, dado: [pitch(k)], explica: `Seis semitons acima de ${k}, entre a 4ª e a 5ª: ${spellScale(k, 'blues')[3]}.` } },
        escala: (r) => { const k = pick(r, ABERTOS); return { t: 'relogio', pergunta: `Marque as seis notas da escala de blues de ${k}`, alvo: scalePitches(pitch(k), 'blues'), dado: [pitch(k)], explica: `${spellScale(k, 'blues').join(' ')}. Passos 3 2 1 1 3 2.` } },
      },
    },
    {
      id: 't-emprestados', titulo: 'Acordes emprestados', resumo: 'Buscar sombra no tom vizinho', icon: 'fita', patch: 'palheta',
      cartoes: [
        { titulo: 'O vizinho sombrio', texto: ['Dó maior e Dó menor têm a mesma casa, mas acordes diferentes. Uma música em Dó maior pode pegar um acorde do menor por um instante e devolver. É o empréstimo modal.', 'O mais roqueiro é o ♭VII, um tom abaixo da casa. Em Ré ele é o C: D C G D é o verso de Sweet Child O’ Mine, e o hard rock inteiro gosta dessa ideia.'], demo: { t: 'passos', escala: 'menor', tonica: 'C' }, ouvir: [{ nome: 'I ♭VII IV I em Ré', clip: [[50, 62, 66, 69], [48, 60, 64, 67], [43, 59, 62, 67], [50, 62, 66, 69]], passo: 0.7 }] },
        { titulo: 'O IV que entristece', texto: ['Toque o IV e depois o mesmo acorde em menor, antes de voltar para casa: F, Fm, C. Uma nota desce de semitom em semitom, de A para A♭ e de A♭ para G.', 'Creep, do Radiohead, termina a volta assim: G B C Cm.'], demo: { t: 'piano', notas: [9, 8, 7] }, ouvir: [{ nome: 'C F C', clip: [[48, 60, 64, 67], [53, 60, 65, 69], [48, 60, 64, 67]], passo: 0.8 }, { nome: 'C F Fm C', clip: [[48, 60, 64, 67], [53, 60, 65, 69], [53, 60, 65, 68], [48, 60, 64, 67]], passo: 0.8 }] },
      ],
      perguntas: {
        'bemol-sete': (r) => { const k = pick(r, ABERTOS); const m = spellScale(k, 'menor'); const s = spellScale(k, 'maior'); return choice(r, `No tom de ${k} maior, qual acorde é o ♭VII?`, m[6], [s[6], s[3], s[4], `${m[6]}m`], `Um tom abaixo de ${k} está ${m[6]}. O acorde é maior: ${spellChord(m[6], '').join(' ')}.`) },
        emprestado: (r) => { const k = pick(r, ABERTOS); const m = spellScale(k, 'menor'); const f = harmonicField(k).slice(0, 6); const x = pick(r, [m[2], m[5], m[6], `${m[3]}m`]); return choice(r, `Qual destes acordes foi emprestado de ${k} menor para uma música em ${k} maior?`, x, f, `O campo de ${k} maior é ${f.join(' ')}. ${x} vem de ${k} menor, que é ${m.join(' ')}.`) },
        'nota-que-cai': (r) => { const k = pick(r, ABERTOS); const q = spellScale(k, 'maior')[3]; const [de, para] = [spellChord(q, '')[1], spellChord(q, 'm')[1]]; return { t: 'teclado', pergunta: `De ${q} para ${q}m, uma nota desce um semitom. Toque a nota nova`, alvo: [pitch(para)], ordem: false, dado: [pitch(q)], explica: `Só a terça muda: ${de} vira ${para}.` } },
        roda: (r) => { const k = pick(r, ABERTOS); const s = spellScale(k, 'maior'); const certa = [k, spellScale(k, 'menor')[6], s[3], k]; return { t: 'montar', pergunta: `Monte I ♭VII IV I em ${k}`, pecas: shuffle(r, certa), certa, explica: `${certa[1]} fica um tom abaixo da casa e ${certa[2]} é o IV: ${certa.join(' ')}.` } },
        ouvir: (r) => { const s = int(r, -4, 4); const menor = r() < 0.5; return choice(r, 'O segundo e o terceiro acorde têm a mesma tônica. O terceiro continuou maior ou ficou menor?', menor ? 'Ficou menor' : 'Continuou maior', ['Ficou menor', 'Continuou maior'], menor ? 'IV e depois iv: a nota do meio desceu um semitom, e o clima fechou.' : 'O IV repetiu igual e voltou para casa.', [[48, 60, 64, 67], [53, 60, 65, 69], [53, 60, 65, menor ? 68 : 69], [48, 60, 64, 67]].map((c) => c.map((m) => m + s)), 0.8) },
      },
    },
    {
      id: 't-secundarias', titulo: 'Dominantes secundárias', resumo: 'Um V particular para cada acorde', icon: 'pedal', patch: 'losango',
      cartoes: [
        { titulo: 'Puxando para outro acorde', texto: ['O V7 puxa para o I. Dá para fabricar essa mesma força para qualquer acorde: toque antes dele o maior com sétima que mora 7 semitons acima.', 'Em Dó, E7 puxa para Am. Escreve-se V7/vi e se lê cinco de seis. O E7 traz um G♯, que não é do tom: é a nota que sobe para o A.'], demo: { t: 'piano', notas: [8, 9] }, ouvir: [{ nome: 'C G Am', clip: [[48, 60, 64, 67], [43, 59, 62, 67], [45, 60, 64, 69]], passo: 0.8 }, { nome: 'C E7 Am', clip: [[48, 60, 64, 67], [52, 59, 62, 68], [45, 60, 64, 69]], passo: 0.8 }] },
        { titulo: 'Em cadeia', texto: ['Um dominante pode puxar outro: E7 puxa A7, que puxa D7, que puxa G7, que cai em C.', 'Cada passo desce uma quinta. É o círculo das quintas andando para trás, e no relógio o caminho desenha uma estrela.'], demo: { t: 'relogio', notas: [4, 9, 2, 7, 0], ligar: 'quintas' }, ouvir: [{ nome: 'E7 A7 D7 G7 C', clip: [[52, 59, 62, 68], [45, 61, 64, 67], [50, 60, 62, 66], [43, 59, 62, 65], [48, 60, 64, 67]], passo: 0.7 }] },
      ],
      perguntas: {
        qual: (r) => { const k = pick(r, KEYS); const s = spellScale(k, 'maior'); const f = harmonicField(k); const i = pick(r, [1, 3, 4, 5]); return choice(r, `Em ${k} maior, qual acorde é o dominante de ${f[i]}?`, dominantOf(s[i]), [1, 3, 4, 5, 0].map((j) => dominantOf(s[j])), `Sete semitons acima de ${s[i]} está ${spellScale(s[i], 'maior')[4]}. Com sétima: ${dominantOf(s[i])}, que se escreve V7/${DEGREES[i]}.`) },
        'nota-de-fora': (r) => { const k = pick(r, ['C', 'G', 'D', 'F', 'B♭', 'E♭']); const s = spellScale(k, 'maior'); const i = pick(r, [1, 4, 5]); const c = spellChord(spellScale(s[i], 'maior')[4], '7'); const fora = c.filter((n) => !s.includes(n)); return { t: 'teclado', pergunta: `Qual nota de ${c[0]}7 não pertence a ${k} maior?`, alvo: fora.map(pitch), ordem: false, dado: [pitch(c[0])], explica: `${c[0]}7 é ${c.join(' ')}. O ${fora[0]} vem de fora e sobe um semitom para ${s[i]}, a tônica do próximo acorde.` } },
        cadeia: (r) => { const i = int(r, 4, 8); const certa = [4, 3, 2, 1].map((n) => `${FIFTHS[i + n]}7`); return { t: 'montar', pergunta: `Monte a cadeia de quatro dominantes que termina em ${FIFTHS[i]}`, pecas: shuffle(r, certa), certa, explica: `De trás para a frente: quem puxa ${FIFTHS[i]} é ${certa[3]}, quem puxa ${FIFTHS[i + 1]} é ${certa[2]}, e assim por diante. ${certa.join(' ')}.` } },
        ouvir: (r) => { const s = int(r, -4, 4); const fora = r() < 0.5; return choice(r, 'O acorde do meio é do tom ou é um dominante secundário?', fora ? 'Dominante secundário' : 'Do tom', ['Dominante secundário', 'Do tom'], fora ? 'I, V7/vi, vi: apareceu uma nota de fora, que empurra para o último acorde.' : 'I, V, vi: todas as notas são do tom, e o caminho soa liso.', [[48, 60, 64, 67], fora ? [52, 59, 62, 68] : [43, 59, 62, 67], [45, 60, 64, 69]].map((c) => c.map((m) => m + s)), 0.8) },
      },
    },
  ],
}

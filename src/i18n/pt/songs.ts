import type { Texts } from '..'

const signed = (n: number) => `${n > 0 ? '+' : '−'}${Math.abs(n)}`

export const songs: Texts['songs'] = {
  title: 'Músicas',
  back: 'Voltar para as músicas',
  all: 'Ver músicas',
  list: {
    add: 'Adicionar uma música nova',
    addText: 'Cole a cifra ou a tablatura. O app acha o jeito mais fácil de tocar com os acordes que você já sabe.',
    mine: 'Suas músicas',
    savedInAccount: 'Guardadas aqui e na sua conta.',
    savedHere: 'Guardadas só neste navegador.',
    noArtist: 'Sem artista',
    melody: 'Melodia, uma nota por vez',
    knowsAll: 'Você já sabe todos os acordes',
    knows: (n, total) => `Você sabe ${n} de ${total} acordes`,
    levels: {
      1: { title: 'Fáceis', text: 'Acordes abertos e melodias simples. As mais próximas do que você já sabe vêm primeiro.' },
      2: { title: 'Médias', text: 'Pestanas, power chords e trocas mais rápidas.' },
      3: { title: 'Difíceis', text: 'Notas e trocas bem rápidas. Comece pela metade da velocidade.' },
    },
  },
  builtIn: {
    missing: 'Essa música não está aqui',
    loopBefore: 'Aqui está só a sequência de acordes, simplificada. Para tocar com a letra, traga a cifra em',
    loopAfter: '.',
  },
  add: {
    newSong: 'Música nova',
    editSong: 'Editar música',
    name: 'Nome da música',
    artist: 'Artista',
    untitled: 'Sem título',
    sheet: 'Cifra ou tablatura',
    noSheet: 'Sem uma cifra à mão?',
    useSample: 'Usar um exemplo',
    sampleTitle: 'Exemplo',
    sample: `[Intro] Am  F  C  G

[Verso]
Am              F
Escreva a letra aqui embaixo
C               G
e os acordes na linha de cima

[Solo]
e|-----------------|
B|-----5-8-5-------|
G|-5-7-------7-5---|
D|---------------7-|
A|-----------------|
E|-----------------|`,
    nothingFound: 'Não achei acordes nem tablatura nesse texto. Os acordes precisam ficar numa linha só deles, acima da letra.',
    foundChords: (names) => `Achei ${names.length} ${names.length === 1 ? 'acorde' : 'acordes'}: ${names.join(', ')}.`,
    foundTabs: (n) => (n === 1 ? 'Achei 1 tablatura.' : `Achei ${n} tablaturas.`),
    capoAt: (fret) => `Capotraste na casa ${fret}.`,
    easyNeeds: 'Na versão fácil você só precisa de:',
    more: 'Andamento e batida',
    tempo: 'Andamento (bpm)',
    strum: 'Batida',
    chordLength: 'Duração de cada acorde',
    halfBar: 'Meio compasso',
    oneBar: 'Um compasso',
    twoBars: 'Dois compassos',
    save: 'Salvar mudanças',
    saveAndOpen: 'Salvar e abrir',
  },
  cifraClub: {
    title: 'Do Cifra Club para cá',
    find: 'Ache a música.',
    search: 'Procurar no Cifra Club',
    copy: 'Selecione a cifra, copie e volte.',
    paste: 'Colar o que copiei',
    nothingCopied: 'Não há nada copiado ainda.',
    clipboardBlocked: 'O navegador não deixou ler a área de transferência. Clique na caixa e cole com Ctrl+V.',
    shortcutBefore: 'No computador tem um atalho: arraste',
    shortcut: 'Tocar na Riffada',
    shortcutAfter: 'para a barra de favoritos e clique nele com a cifra aberta.',
    dragIt: 'Arraste este botão para a barra de favoritos. Depois é só clicar nele com a cifra aberta.',
    openSheetFirst: 'Abra a página de uma cifra primeiro.',
  },
  mine: {
    missing: 'Essa música não está neste navegador',
    edit: 'Editar',
    remove: 'Excluir música',
    skipStrings: (strings) => `Nesta afinação, os desenhos de acorde não valem para a ${strings.map((n) => `${n}ª`).join(' e a ')} corda: não toque ${strings.length > 1 ? 'essas' : 'essa'} no acorde.`,
    view: 'O que ver',
    lyrics: 'Letra e cifra',
    withBand: 'Tocar com a banda',
    tabKey: 'A tablatura continua no tom da cifra original.',
    removeTitle: 'Excluir música?',
    removeText: (title, everywhere) => `"${title}" sai ${everywhere ? 'de todos os seus aparelhos' : 'deste navegador'}.`,
    removeYes: 'Excluir',
  },
  reader: {
    size: 'Tamanho da letra',
    sizeUnit: 'letra',
    chords: 'Acordes',
    toolbar: 'Leitura',
    scroll: 'Rolar',
    scrollSpeed: 'Velocidade da rolagem',
    scrollUnit: 'rolagem',
    metronome: 'Metrônomo',
    tempo: 'Andamento',
    tap: 'Bater',
    tapHow: 'Toque três vezes no ritmo da música',
    playTab: 'Tocar esta tablatura',
  },
  arrange: {
    version: 'Versão',
    versions: { easy: 'Fácil', power: 'Power chords', original: 'Original' },
    key: 'Tom',
    originalKey: 'Original',
    moved: signed,
    sameKey: 'da gravação',
    semitones: (n) => `${signed(n)} ${Math.abs(n) === 1 ? 'semitom' : 'semitons'}`,
    capoAt: (fret) => `Capotraste na casa ${fret}`,
    capoWhy: 'para soar nesse tom.',
    noCapo: 'Sem capotraste.',
    otherKey: 'A gravação original é em outro tom.',
    easiestKey: 'Escolher o tom mais fácil para mim',
    recordingKey: 'Voltar ao tom da gravação',
    haveCapo: 'Tenho capotraste',
  },
  chordKnown: 'Você já sabe',
  chordNew: 'Novo',
  warmup: {
    title: 'Primeiro, os acordes',
    ready: 'Acordes na mão',
    text: (times) => `Toque cada acorde ${times} vezes para abrir a música.`,
    readyText: 'Todos soaram. Pode ir, ou toque mais algum na lista.',
    opening: 'Todos soaram. A música já vai abrir.',
    list: 'Acordes da música',
    count: (n, total) => `${n} de ${total}`,
    known: 'Você já sabe este',
    new: 'Acorde novo',
    listenTo: (chord) => `Ouvir o ${chord}`,
    toSong: 'Ir para a música',
    toChords: 'Ir para os acordes',
    left: (n) => (n === 1 ? 'Falta 1 acorde.' : `Faltam ${n} acordes.`),
    notRecognized: 'Se o app não reconhecer um acorde que está certo, pare de ouvir e marque você.',
    tooHard: 'Algum está difícil? Troque a versão ou o tom',
  },
  done: { title: 'Bis, bis, bis', again: 'Tocar de novo', others: 'Ver outras músicas' },
}

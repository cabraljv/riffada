/*
 * The app was first written in Portuguese, and those words were also stored: in the browser, in account documents, in
 * the practice log and in links people saved. These tables turn each old word into the current one.
 *
 * They describe data that already exists out there, so an entry is never edited or removed. See docs/adr/0013.
 */

export type Table = ReadonlyMap<string, string>
/** "old=new" pairs separated by spaces. */
const table = (text: string): Table => new Map(text.trim().split(/\s+/).map((p) => p.split('=') as [string, string]))
/** The current word, or the same one when it never changed. */
export const now = (t: Table, old: string) => t.get(old) ?? old

export const LESSONS = table(`
  conheca=meet-guitar afinar=tune postura=posture mapa=fretboard-map aranha=spider ler-tab=read-tab metronomo=metronome cordas-mudas=mute-strings
  como-treinar=how-to-practice show-garagem=show-garage mi-maior=e-major batida-baixo=downstrokes la-maior=a-major re-maior=d-major sem-olhar=eyes-off
  ler-cifra=read-chord-sheet sol=g do=c batida-classica=classic-strum batidas-novas=new-strums um-minuto=one-minute dedilhado=fingerpicking
  setimas=sevenths musica-inteira=whole-song show-clube=show-club power-aberto=open-power power-movel=movable-power riff-acentos=accent-riff
  galope=gallop ligados=legato show-teatro=show-theater mini-pestana=mini-barre pestana=barre pestana-movel=movable-barre pentatonica=pentatonic
  frases=phrases improviso=improv alternada=alternate riff-proprio=own-riff
`)

export const THEORY = table(`
  t-doze=t-twelve t-oitava=t-octave t-tom=t-steps t-relogio=t-clock t-intervalos=t-intervals t-harmonicos=t-harmonics t-maior=t-major t-menor=t-minor
  t-modos=t-modes t-quintas=t-fifths t-graus=t-degrees t-transpor=t-transpose t-triades=t-triads t-campo=t-diatonic t-setima=t-seventh
  t-inversoes=t-inversions t-tensao=t-tension t-tres-menores=t-three-minors t-progressoes=t-progressions t-emprestados=t-borrowed
  t-secundarias=t-secondary t-figuras=t-note-values t-tercinas=t-triplets t-sincope=t-syncopation t-impares=t-odd-meters t-ouvir-saltos=t-hear-leaps
  t-ouvir-acordes=t-hear-chords
`)

/** Theory question generators, always as "lesson#question". */
export const QUESTIONS = table(`
  t-doze#tecla=t-twelve#key t-doze#enarmonia=t-twelve#enharmonic t-doze#sem-preta=t-twelve#no-black-key t-doze#cifra=t-twelve#letter
  t-oitava#oitava-hz=t-octave#octave-hz t-oitava#subir-oitavas=t-octave#up-octaves t-oitava#raiz-doze=t-octave#twelfth-root
  t-oitava#ouvir-aguda=t-octave#hear-higher t-oitava#ouvir-oitava=t-octave#hear-octave t-tom#subir-semitons=t-steps#up-semitones
  t-tom#descer-tons=t-steps#down-tones t-tom#naturais=t-steps#naturals t-tom#ouvir-tom=t-steps#hear-tone t-relogio#soma=t-clock#sum
  t-relogio#marcar=t-clock#mark t-relogio#orbita=t-clock#orbit t-relogio#distancia=t-clock#distance t-intervalos#nome=t-intervals#name
  t-intervalos#semitons=t-intervals#semitones t-intervalos#tocar=t-intervals#play t-intervalos#ouvir=t-intervals#listen
  t-harmonicos#frequencia=t-harmonics#frequency t-harmonicos#nota=t-harmonics#note t-harmonicos#multiplo=t-harmonics#multiple
  t-harmonicos#diferenca=t-harmonics#difference t-harmonicos#por-que-quinta=t-harmonics#why-fifth t-maior#tocar=t-major#play
  t-maior#receita=t-major#recipe t-maior#nota-que-falta=t-major#missing-note t-maior#grafia=t-major#spelling t-menor#relativo=t-minor#relative
  t-menor#tocar=t-minor#play t-menor#receita=t-minor#recipe t-menor#ouvir=t-minor#listen t-penta#maior-relogio=t-penta#major-clock
  t-penta#menor-tocar=t-penta#minor-play t-penta#notas-que-saem=t-penta#dropped-notes t-penta#receita=t-penta#recipe t-modos#passos=t-modes#steps
  t-modos#girar=t-modes#rotate t-modos#ouvir=t-modes#listen t-quintas#acidentes=t-fifths#accidentals t-quintas#quinta-acima=t-fifths#fifth-above
  t-quintas#por-que-doze=t-fifths#why-twelve t-quintas#sequencia=t-fifths#sequence t-graus#nome-da-nota=t-degrees#note-name
  t-graus#tocar-quinto=t-degrees#play-fifth t-graus#ouvir-cadencia=t-degrees#hear-cadence t-transpor#sequencia=t-transpose#sequence
  t-transpor#capotraste=t-transpose#capo t-transpor#semitons=t-transpose#semitones t-triades#montar=t-triads#build t-triades#ouvir=t-triads#listen
  t-triades#relogio=t-triads#clock t-triades#maior-para-menor=t-triads#major-to-minor t-campo#grau=t-diatonic#degree
  t-campo#qual-tom=t-diatonic#which-key t-campo#intruso=t-diatonic#intruder t-campo#tipos=t-diatonic#types t-setima#montar=t-seventh#build
  t-setima#pilha=t-seventh#stack t-setima#semitons=t-seventh#semitones t-setima#campo=t-seventh#field t-setima#ouvir=t-seventh#listen
  t-inversoes#papel=t-inversions#role t-inversoes#cifra=t-inversions#symbol t-inversoes#tocar=t-inversions#play
  t-inversoes#escada=t-inversions#bass-line t-inversoes#ouvir=t-inversions#listen t-tensao#dominante=t-tension#dominant
  t-tensao#resolve=t-tension#resolve t-tensao#tritono=t-tension#tritone t-tensao#passo=t-tension#step t-tensao#ouvir=t-tension#listen
  t-tres-menores#sensivel=t-three-minors#leading-tone t-tres-menores#grafia=t-three-minors#spelling t-tres-menores#receita=t-three-minors#recipe
  t-tres-menores#dominante=t-three-minors#dominant t-tres-menores#ouvir=t-three-minors#listen t-progressoes#montar=t-progressions#build
  t-progressoes#graus=t-progressions#degrees t-progressoes#familia=t-progressions#family t-progressoes#menor=t-progressions#minor
  t-progressoes#ouvir=t-progressions#listen t-blues#compasso=t-blues#which-bar t-blues#contar=t-blues#count t-blues#fim=t-blues#ending
  t-blues#nota-azul=t-blues#blue-note t-blues#escala=t-blues#scale t-emprestados#bemol-sete=t-borrowed#flat-seven
  t-emprestados#emprestado=t-borrowed#borrowed t-emprestados#nota-que-cai=t-borrowed#falling-note t-emprestados#roda=t-borrowed#loop
  t-emprestados#ouvir=t-borrowed#listen t-secundarias#qual=t-secondary#which t-secundarias#nota-de-fora=t-secondary#outside-note
  t-secundarias#cadeia=t-secondary#chain t-secundarias#ouvir=t-secondary#listen t-figuras#completar=t-note-values#complete
  t-figuras#quantas-cabem=t-note-values#how-many-fit t-figuras#pontuada=t-note-values#dotted t-bpm#batida=t-bpm#beat t-bpm#colcheia=t-bpm#eighth
  t-bpm#compassos=t-bpm#bars t-tercinas#quantas=t-triplets#how-many t-tercinas#pe-no-chao=t-triplets#foot-on-floor
  t-tercinas#completar=t-triplets#complete t-tercinas#duracao=t-triplets#duration t-tercinas#ouvir=t-triplets#listen t-sincope#onde=t-syncopation#where
  t-sincope#contagem=t-syncopation#counting t-sincope#fechar=t-syncopation#close-bar t-sincope#caixa=t-syncopation#snare
  t-sincope#ouvir=t-syncopation#listen t-impares#semicolcheias=t-odd-meters#sixteenths t-impares#completar=t-odd-meters#complete
  t-impares#quebrar=t-odd-meters#split t-impares#encontro=t-odd-meters#meeting t-impares#ouvir=t-odd-meters#listen
  t-ouvir-saltos#salto=t-hear-leaps#leap t-ouvir-saltos#imitar=t-hear-leaps#imitate t-ouvir-saltos#maior=t-hear-leaps#bigger
  t-ouvir-saltos#desenho=t-hear-leaps#contour t-ouvir-acordes#segundo=t-hear-chords#second-chord t-ouvir-acordes#intruso=t-hear-chords#intruder
  t-ouvir-acordes#baixo=t-hear-chords#bass t-ouvir-acordes#roda=t-hear-chords#loop
`)

export const EXERCISES = table(`
  cartas=cards trocas=changes acordes-no-tempo=chords-in-time batida-classica=classic-strum alternada=alternate galope=gallop acentos=accents
  dedilhado=fingerpicking aranha=spider pentatonica=pentatonic ligados=legato notas=notes portao=open-gate montanha=mountain-king
  motor-blues=blues-shuffle batida=strum
`)

export const VARIANTS = table(`
  desenho=shape memoria=memory graves=low todas=all sustenidos=sharps
`)

export const SONGS = table(`
  marcha=funeral-march quinta=fifth-symphony novo-mundo=new-world montanha=mountain-king lago-dos-cisnes=swan-lake danca-hungara=hungarian-dance
  marcha-turca=turkish-march parabens=happy-birthday noite-feliz=silent-night sol-nascente=rising-sun
`)

export const GUITARS = table(`
  meia-noite=midnight trovoada=thunder peconha=venom ametista=amethyst dobrao=doubloon
`)

export const TROPHIES = table(`
  primeiro=first fogo3=streak3 fogo7=streak7 fogo30=streak30 cinco=five dez=ten troca30=change30 troca60=change60 perfeito=flawless teoria5=theory5
  teoria=theory importou=imported hora=hours colete=vest
`)

/** Items of the setlist of the day that are not exercises. */
export const SETLIST = table('afinar=tune troca=change cartas=cards teoria=theory musica=song')
export const STRUMS = table('inteira=whole baixo4=down4 baixo8=down8 classica=classic vaivem=upDown respiro=breath galope=gallop seis=six valsa=waltz')

export const MODES = table('livre=free toque=tap tela=screen')
export const TONES = table('limpo=clean direto=direct')
export const PEDALS = table('oitava=octave eco=echo catedral=cathedral')
export const VERDICTS = table('otimo=perfect bom=good erro=miss')
export const REASONS = table('adiantado=early atrasado=late nota=note silencio=silence parcial=partial')
export const SLIPS = table('casa=fret muda=muted sobra=extra')

/** Log event types, and what each kind of skill key starts with. */
export const EVENTS = table(`
  sessao=session tela=screen tentativa=attempt nota=note fim=end autoavaliacao=self-rating acorde=chord braco=fretboard exercicio=exercise
  troca=change licao=lesson teoria=theory musica=song ferramenta=tool
`)
export const SKILLS = table('acorde=chord troca=change casa=fret nota=note teoria=theory tecnica=technique ritmo=rhythm')

/** First part of an address, and the pages inside it. */
export const PAGES = table('treino=practice musicas=songs teoria=theory acordes=chords colete=vest licao=lesson')
export const TOOLS = table('afinador=tuner metronomo=metronome amplificador=amplifier')

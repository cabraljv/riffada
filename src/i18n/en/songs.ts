import { music } from './music'

const signed = (n: number) => `${n > 0 ? '+' : '−'}${Math.abs(n)}`

/** Song list, importing, reading and warming up. */
export const songs = {
  title: 'Songs',
  back: 'Back to the songs',
  all: 'See the songs',
  /** The list, by shelf. */
  list: {
    add: 'Add a new song',
    addText: 'Paste the chord sheet or the tab. The app finds the easiest way to play it with the chords you already know.',
    mine: 'Your songs',
    savedInAccount: 'Saved here and in your account.',
    savedHere: 'Saved only in this browser.',
    noArtist: 'No artist',
    melody: 'Melody, one note at a time',
    knowsAll: 'You already know every chord',
    knows: (n: number, total: number) => `You know ${n} of ${total} chords`,
    levels: {
      1: { title: 'Easy', text: 'Open chords and simple melodies. The closest to what you already know come first.' },
      2: { title: 'Medium', text: 'Barre chords, power chords and faster changes.' },
      3: { title: 'Hard', text: 'Very fast notes and changes. Start at half speed.' },
    },
  },
  /** A song that comes with the app. */
  builtIn: {
    missing: 'This song is not here',
    /** Before and after the link to the page for adding a song. */
    loopBefore: 'This is only the chord progression, simplified. To play along with the lyrics, bring the chord sheet to',
    loopAfter: '.',
  },
  /** Adding or editing a song of your own. */
  add: {
    newSong: 'New song',
    editSong: 'Edit song',
    name: 'Song name',
    artist: 'Artist',
    untitled: 'Untitled',
    sheet: 'Chord sheet or tab',
    noSheet: 'No chord sheet at hand?',
    useSample: 'Use an example',
    sampleTitle: 'Example',
    sample: `[Intro] Am  F  C  G

[Verse]
Am              F
Write the lyrics down here
C               G
and the chords on the line above

[Solo]
e|-----------------|
B|-----5-8-5-------|
G|-5-7-------7-5---|
D|---------------7-|
A|-----------------|
E|-----------------|`,
    nothingFound: 'I found no chords or tab in this text. The chords need a line of their own, above the lyrics.',
    foundChords: (names: string[]) => `Found ${names.length} ${names.length === 1 ? 'chord' : 'chords'}: ${names.join(', ')}.`,
    foundTabs: (n: number) => `Found ${n} ${n === 1 ? 'tab' : 'tabs'}.`,
    capoAt: (fret: number) => `Capo on fret ${fret}.`,
    easyNeeds: 'For the easy version all you need is:',
    more: 'Tempo and strumming',
    tempo: 'Tempo (bpm)',
    strum: 'Strumming',
    chordLength: 'Length of each chord',
    halfBar: 'Half a bar',
    oneBar: 'One bar',
    twoBars: 'Two bars',
    save: 'Save changes',
    saveAndOpen: 'Save and open',
  },
  /** Bringing a chord sheet from Cifra Club, a Brazilian site. */
  cifraClub: {
    title: 'Bring it from Cifra Club',
    find: 'Find the song on this Brazilian chord site.',
    search: 'Search Cifra Club',
    copy: 'Select the chord sheet, copy it and come back.',
    paste: 'Paste what I copied',
    nothingCopied: 'Nothing copied yet.',
    clipboardBlocked: 'The browser did not let the app read the clipboard. Click the box and paste with Ctrl+V.',
    /** Before and after the button to drag. */
    shortcutBefore: 'On a computer there is a shortcut: drag',
    shortcut: 'Play on Riffada',
    shortcutAfter: 'to the bookmarks bar and click it with the chord sheet open.',
    dragIt: 'Drag this button to the bookmarks bar. Then just click it with the chord sheet open.',
    /** Shown by the bookmark itself, on a page with no chord sheet. */
    openSheetFirst: 'Open a chord sheet page first.',
  },
  /** A song the person added. */
  mine: {
    missing: 'This song is not in this browser',
    edit: 'Edit',
    remove: 'Delete song',
    skipStrings: (strings: number[]) => `In this tuning the chord shapes do not work on the ${music.strings(strings)}: leave ${strings.length > 1 ? 'them' : 'it'} out of the chord.`,
    view: 'What to see',
    lyrics: 'Lyrics and chords',
    withBand: 'Play with the band',
    tabKey: 'The tab stays in the key of the original sheet.',
    removeTitle: 'Delete song?',
    removeText: (title: string, everywhere: boolean) => `"${title}" leaves ${everywhere ? 'all your devices' : 'this browser'}.`,
    removeYes: 'Delete',
  },
  /** Reading the sheet: size, scrolling and metronome. */
  reader: {
    size: 'Lyrics size',
    sizeUnit: 'lyrics',
    chords: 'Chords',
    toolbar: 'Reading',
    scroll: 'Scroll',
    scrollSpeed: 'Scroll speed',
    scrollUnit: 'scroll',
    metronome: 'Metronome',
    tempo: 'Tempo',
    tap: 'Tap',
    tapHow: 'Tap three times to the beat of the song',
    playTab: 'Play this tab',
  },
  /** Version, key and capo. */
  arrange: {
    version: 'Version',
    versions: { easy: 'Easy', power: 'Power chords', original: 'Original' },
    key: 'Key',
    /** When the key of the song is not known. */
    originalKey: 'Original',
    moved: signed,
    sameKey: 'as recorded',
    semitones: (n: number) => `${signed(n)} half ${Math.abs(n) === 1 ? 'step' : 'steps'}`,
    /** The first part is in bold. */
    capoAt: (fret: number) => `Capo on fret ${fret}`,
    capoWhy: 'to sound in this key.',
    noCapo: 'No capo.',
    otherKey: 'The original recording is in another key.',
    easiestKey: 'Pick the easiest key for me',
    recordingKey: 'Back to the key of the recording',
    haveCapo: 'I have a capo',
  },
  chordKnown: 'You know it',
  chordNew: 'New',
  /** Each chord gets played before the song opens. */
  warmup: {
    title: 'Chords first',
    ready: 'Chords under your fingers',
    text: (times: number) => `Play each chord ${times} times to open the song.`,
    readyText: 'They all rang. Go ahead, or play another one from the list.',
    opening: 'They all rang. The song is about to open.',
    list: 'Chords of the song',
    count: (n: number, total: number) => `${n} of ${total}`,
    known: 'You already know this one',
    new: 'New chord',
    listenTo: (chord: string) => `Listen to ${chord}`,
    toSong: 'Go to the song',
    toChords: 'Go to the chords',
    left: (n: number) => `${n} ${n === 1 ? 'chord' : 'chords'} to go.`,
    notRecognized: 'If the app does not recognize a chord that is right, stop listening and mark it yourself.',
    tooHard: 'Is one of them hard? Change the version or the key',
  },
  done: { title: 'Encore, encore, encore', again: 'Play again', others: 'See other songs' },
}

import type { LessonText } from '../../shape'

export const bar = {
  name: 'Dive bar', crowd: 'Thirty people and a dog',
  objective: 'Build your first chords and change between them in time.',
  lessons: {
    em: {
      title: 'E minor', summary: 'Two fingers and it already sounds heavy',
      steps: {
        read1: { title: 'The metal chord', text: ['E minor takes just two fingers and uses all six strings. It is the easiest chord on the guitar and home to half of all metal.', 'Your middle and ring fingers sit side by side on fret 2.'] },
        Em: { tips: ['Curve your fingers so they do not touch the 3rd string.', 'Play string by string before you strum them all.'] },
        play1: { title: 'Em in time', text: 'One downstroke at the start of each bar. Let it ring.' },
      },
    },
    'e-major': {
      title: 'E major', summary: 'Em plus one finger',
      steps: {
        E: { tips: ['Build Em and add your index finger on the 3rd string, fret 1.', 'Compare the two: minor sounds dark, major sounds bright. The difference is a single note.'] },
        quiz1: { question: 'What changes from Em to E?', options: ['The 3rd string goes from open to fret 1', 'Every finger moves', 'You stop playing the 6th string'], explain: 'That note is called the third. It decides whether a chord is major or minor.' },
        'Em>E': { tip: 'Your middle and ring fingers stay put. Only the index goes up and down.' },
      },
    },
    am: {
      title: 'A minor', summary: 'The same shape, one string over',
      steps: {
        Am: { tips: ['It is the whole E shape, moved one string toward the thin ones.', 'The 6th string stays silent. Start your strum on the 5th.'] },
        'E>Am': { tip: 'All three fingers move together, like a rubber stamp. Barely lift them.' },
        play1: { title: 'E and Am on the road', text: 'Two bars of each. Look at the next chord before it arrives.' },
      },
    },
    downstrokes: {
      title: 'A picking hand made of stone', summary: 'Strum in time without stopping your hand',
      steps: {
        read1: { title: 'Your picking hand is the drummer', text: ['If your fretting hand slips, the other one keeps going. Everybody forgives a missed note. Nobody forgives the music stopping.', 'Count out loud: one, two, three, four. Strum down on every number.'] },
        play1: { title: 'Four downstrokes', text: 'Keep your arm swinging. The change happens in the air, between one strum and the next.' },
        play2: { title: 'Eight downstrokes, punk style', text: 'Only downstrokes, small movement. Arm getting tired? Slow it down.' },
      },
    },
    'a-major': {
      title: 'A major', summary: 'Three fingers squeezed into one fret',
      steps: {
        A: { tips: ['All three fingers fit on fret 2 if you tilt your hand a little.', 'Your index finger ends up farther from the fret, and that is fine. Press just a bit harder.'] },
        'E>A': { tip: 'Let your index finger lead: it goes from the 3rd string to the 4th, one fret up, staying close to the neck.' },
      },
    },
    'd-major': {
      title: 'D major', summary: 'The triangle on the thin strings',
      steps: {
        D: { tips: ['Your fingers form a triangle. The ring finger is the tip, on fret 3.', 'Only four strings ring. Start your strum on the 4th string.'] },
        'A>D': { tip: 'Picture the whole shape before you move. Your fingers land together.' },
        play1: { title: 'Three chords and the truth', text: 'A, D and E have been holding up rock and roll since the 50s.' },
      },
    },
    'eyes-off': {
      title: 'Change without looking', summary: 'The guide finger and the chord built in the air',
      steps: {
        read1: { title: 'Your hand learns the way', text: ['If you look at your hand you arrive late, because your eyes wait for the finger to land. Find a guide finger: the one that stays on the same string from one chord to the next.', 'From A to D, your ring finger stays on the 2nd string and moves up one fret. From D to E, your index finger stays on the 3rd string and moves back one fret. The rest of the hand settles around it.'], tip: 'Build the shape in the air, a finger\'s width from the strings, and land everything together.' },
        'D>E': { tip: 'For the first half, look at your hand. For the second, look only at the screen and trust your index finger, which never leaves the 3rd string.' },
        play1: { title: 'Eyes on the highway', text: 'Read the chord that is coming, not your hand. If you miss, keep going.' },
      },
    },
    'read-chord-sheet': {
      title: 'Read a chord sheet', summary: 'What is written and what you fill in',
      steps: {
        read1: { title: 'The chord sits above the syllable', text: ['On a chord sheet, the chord name sits above the syllable where it comes in. Sing the syllable, change the chord. The strumming is not written down: you get that by listening.', 'A letter on its own is major: A. With an m it is minor: Am. The rest is seasoning: for A7 or Asus4, a plain A will do until you learn the other one.'], tip: 'The names in brackets, like Intro and Chorus, are the sections. Many songs use the same chords in several of them.' },
        quiz1: { question: 'The sheet asks for D/F#, which you do not know yet. What do you play instead?', options: ['F#', 'D', 'Dm'], explain: 'The chord is what comes before the slash. After it comes just the lowest note, and the bass player usually takes care of that.' },
        play1: { title: 'Two in one bar', text: 'When two chords are written close together, each one usually gets half the bar: two beats.' },
      },
    },
    'show-bar': {
      title: 'Dive bar show', summary: 'A whole song with A, D, E and Em',
      steps: {
        read1: { title: 'Tonight\'s set', text: ['Verse with Em and A, chorus with A, D and E. Nothing you have not practiced.', 'If you miss a chord, mute the strings and come back in on the next bar. That is what any band does.'] },
        play1: { title: 'Put It on My Tab', text: 'Verse, chorus, verse, chorus. Keep your picking hand moving.' },
      },
    },
  } satisfies Record<string, LessonText>,
}

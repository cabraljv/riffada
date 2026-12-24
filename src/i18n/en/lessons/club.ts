import type { LessonText } from '../../shape'

export const club = {
  name: 'Club', crowd: 'Full house, 300 people',
  objective: 'Finish the open chords and learn the strum that works for almost everything.',
  lessons: {
    g: {
      title: 'G major', summary: 'The chord that stretches your hand',
      steps: {
        G: { tips: ['Middle finger on the 6th string, index on the 5th, ring finger all the way over on the 1st.', 'Every string rings. If the 4th is dead, curve your index finger more.'] },
        'Em>G': { tip: 'These two chords are neighbors. Move your middle finger first and the others follow.' },
        'G>D': { tip: 'This is the most common change in rock. It is worth weeks of practice.' },
      },
    },
    c: {
      title: 'C major', summary: 'The little staircase',
      steps: {
        C: { tips: ['Your fingers go down like a staircase: fret 3, fret 2, fret 1.', 'The open 1st string tends to die here. Stay on the very tip of your index finger.'] },
        'C>Am': { tip: 'Only your ring finger moves. Index and middle stay where they are.' },
        'G>C': { tip: 'The shape on the thick strings moves over one string, now with your ring and middle fingers. Land them together.' },
      },
    },
    dm: {
      title: 'D minor', summary: 'The saddest of them all',
      steps: {
        Dm: { tips: ['It looks like D, but your index finger goes to the 1st string, fret 1.', 'Compare it with D. One note drops and the whole mood changes.'] },
        'Am>Dm': { tip: 'Your middle finger moves over one string and the rest settles around it.' },
      },
    },
    'classic-strum': {
      title: 'The classic strum', summary: 'Down, down, up, up, down, up',
      steps: {
        read1: { title: 'Your arm never stops', text: ['Your arm goes down and up the whole time, like a pendulum. You only choose when the pick touches the strings.', 'In the classic strum it hits going down on 1 and 2, comes up on the "and" of 2, misses on 3, then goes up, down and up.'], tip: 'Say it out loud: down, down-up, up, down-up.' },
        play1: { title: 'Just Em', text: 'A single chord, so your mind is free for your picking hand.' },
        play2: { title: 'With a change', text: 'The last upstroke falls between the chords. It is fine to hit open strings there, nobody notices.' },
      },
    },
    'new-strums': {
      title: 'Two new strums', summary: 'Same arm, different pattern',
      steps: {
        read1: { title: 'Eight passes, you pick which ones', text: ['Your arm passes eight times per bar: down on the numbers and up on every "and". A strum is just the choice of which passes touch the strings.', 'Touch on all of them? A full sound, made for a chorus. Skip a few? There is room for the voice.'], tip: 'Strum a little harder on 2 and 4, where the snare drum hits. The same strum comes alive.' },
        play1: { title: 'Every pass', text: 'Down and up nonstop. On the way up, catch only the three thinnest strings.' },
        play2: { title: 'With a breath', text: 'Down, down-up, up, down. The last upstroke is gone, and that is when you change chords.' },
      },
    },
    'one-minute': {
      title: 'One-minute changes', summary: 'The drill that frees up your chords',
      steps: {
        read1: { title: 'Count and write it down', text: ['Pick two chords, set one minute and count the changes. The app keeps your record.', 'With 30 changes a minute you can play most songs without getting stuck. With 60 you stop thinking about it.'], tip: 'Make each chord ring clean at least once before you change. Fast and sloppy does not count.' },
        'C>G': { tip: 'Take your eyes off your picking hand. It knows where it is.' },
        'D>Em': { tip: 'Release the pressure before you move. A stiff hand is a slow hand.' },
      },
    },
    fingerpicking: {
      title: 'Arpeggios', summary: 'The chord, note by note',
      steps: {
        read1: { title: 'Hold the chord and move the pick', text: ['An arpeggio is a chord played one string at a time, with all of them ringing together. Build the whole chord and hold it: only your picking hand works.', 'Always start with the bass, the lowest note, which gives the chord its name. In Am and C it is on the 5th string.'], tip: 'If a note dies, do not stop. Find out later which finger touched it.' },
        play1: { title: 'Up and down', text: 'From low to high and back. Do not let go of the chord halfway through.' },
        play2: { title: 'Four chords', text: 'The bass changes strings: 6th for Em and G, 5th for C, 4th for D. Aim for it and the rest follows.' },
      },
    },
    sevenths: {
      title: 'Seventh chords', summary: 'E7, A7 and D7, the spice of the blues',
      steps: {
        read1: { title: 'One more note, one less finger', text: ['The 7 in a chord name is a fourth note added to the chord. It sounds restless, like it wants to go somewhere else.', 'The good news: on guitar this usually takes a finger away instead of adding one. E7 is E without the ring finger.'] },
        E7: { tips: ['Build E and lift your ring finger. The 4th string now rings open.'] },
        A7: { tips: ['Two fingers on fret 2, with the open 3rd string between them.', 'If the 3rd string dies, curve your middle finger more.'] },
        D7: { tips: ['It is the D triangle turned around: now the tip is your index finger, on fret 1.'] },
        'E7>A7': { tip: 'Your middle finger jumps one string and stays on fret 2. Move it first.' },
        play1: { title: 'Itching to leave', text: 'Hear how each chord seems to push the next one.' },
      },
    },
    blues: {
      title: 'Twelve-bar blues', summary: 'The mold rock came from',
      steps: {
        read1: { title: 'Three phrases of four', text: ['The blues repeats a twelve-bar pattern. First phrase: four bars of A7. Second: two of D7 and two of A7. Third: E7, D7, A7 and E7, which throws you back to the start.', 'Learn the pattern and you can play with any blues band in the world, even without a rehearsal.'], tip: 'Count the bars out loud, not just the beats: one two three four, two two three four.' },
        play1: { title: 'Twice around', text: 'Four downstrokes per bar. The second time around ends at home, on A7.' },
        play2: { title: 'The engine', text: 'Two strings at a time, all downstrokes. Your index finger stays on fret 2 and your ring finger comes and goes on fret 4.' },
      },
    },
    'whole-song': {
      title: 'From start to finish', summary: 'The map of a song and the seams',
      steps: {
        read1: { title: 'Read the map before you play', text: ['Every song is made of blocks: intro, verse, chorus, ending. Before you play, look over the whole chord sheet and count how many times each block goes around.', 'Almost everyone gets stuck at the seam, where one block turns into another. Practice the seam on its own and the whole song comes together.'], tip: 'Made a mistake halfway? Keep your picking hand moving and come in on the next chord. People notice the stop, not the mistake.' },
        play1: { title: 'Just the seam', text: 'The last two bars of the verse and the first two of the chorus, around and around.' },
        play2: { title: 'Dust on the Road', text: 'A song written for this app. 4-bar intro, 8-bar verse, 8-bar chorus, verse, chorus and out.' },
      },
    },
    'show-club': {
      title: 'Club show', summary: 'The House of the Rising Sun, the easy version',
      steps: {
        read1: { title: 'A classic in six', text: ['This traditional song counts to six instead of four. The accents fall on 1 and 4.', 'Instead of the F barre chord, we use Fmaj7: three fingers and an open 1st string.'] },
        Fmaj7: { tips: ['It is C with your ring and middle fingers moved over one string.', 'Only from the 4th string to the 1st.'] },
        play1: { title: 'The House of the Rising Sun', text: 'One bar per chord. Down, down, down-up, down.' },
      },
    },
  } satisfies Record<string, LessonText>,
}

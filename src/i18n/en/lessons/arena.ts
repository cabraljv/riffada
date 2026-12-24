import type { LessonText } from '../../shape'

export const arena = {
  name: 'Arena', crowd: 'Twenty thousand voices on the chorus',
  objective: 'Beat the barre chord and start playing solos.',
  lessons: {
    'mini-barre': {
      title: 'Mini barre', summary: 'Two strings today, six later',
      steps: {
        read1: { title: 'Start with two strings', text: ['A barre is one finger pressing several strings. Before all six, start with two: lay the tip of your index finger across the 1st and 2nd.', 'Roll the finger slightly onto its side, where it is harder, and get close to the fret. We will practice in the middle of the neck, at frets 3, 5 and 7: the strings give more easily there than near the nut.'] },
        play1: { title: 'One, the other, both', text: 'Play each string alone to check it, then both together. The finger does not move.' },
        play2: { title: 'Now three', text: 'Your index finger lies down as far as the 3rd string. Rest in the gaps: really let your hand go.' },
        Dm7: { tips: ['Your index finger lies across fret 1, only on the 1st and 2nd strings. The middle finger completes it on the 3rd.', 'Strum from the 4th string down.'] },
        play3: { title: 'Dm7 joins the circle', text: 'Your index finger lies down and lifts in time. Get ready for Dm7 during Am.' },
      },
    },
    barre: {
      title: 'The barre chord', summary: 'Every beginner\'s final boss',
      steps: {
        read1: { title: 'The finger that becomes the nut', text: ['Your index finger lies across all six strings and does the job of the nut. The rest of your hand builds an E in front of it.', 'Roll your index finger a little to use its side, which is harder. Pull with the weight of your arm instead of crushing with your thumb.'], tip: 'Nobody gets it in the first week. Two minutes a day, and one day it rings.' },
        F: { tips: ['Practice just the index finger first. Then add the others.', 'Strings 5, 4 and 3 are held by the other fingers. Your index only has to hold the 6th, 2nd and 1st.'] },
        'C>F': { tip: 'Land your index finger first. The other three arrive together.' },
      },
    },
    'movable-barre': {
      title: 'The barre on the move', summary: 'F#m, Gm and Bm with nothing new to memorize',
      steps: {
        read1: { title: 'Two shapes, every chord', text: ['The Em shape with a barre moves along the 6th string: fret 2 is F#m, fret 3 is Gm.', 'The Am shape with a barre moves along the 5th string: fret 2 is Bm, fret 3 is Cm.'] },
        Bm: { tips: ['Build an Am with your middle, ring and pinky fingers, move up two frets and lay your index finger behind them.'] },
        play1: { title: 'Arena ballad', text: 'Lighters up.' },
      },
    },
    pentatonic: {
      title: 'Minor pentatonic', summary: 'Five notes, almost every rock solo',
      steps: {
        read1: { title: 'The box at fret 5', text: ['In A minor, the first box starts at fret 5. Index finger always on 5, and ring or pinky on 7 or 8.', 'Memorize it with your fingers, not your head. Go up and down until your hand does it alone.'] },
        play1: { title: 'Up and down', text: 'Alternate picking: down, up, down, up.' },
      },
    },
    phrases: {
      title: 'Pentatonic phrases', summary: 'From scale to melody',
      steps: {
        read1: { title: 'A scale is an alphabet', text: ['Going up and down the scale is reciting the alphabet. A phrase says something: few notes, a clear rhythm and a pause at the end.', 'Three tricks work in almost any solo: repeat the phrase, change only its ending, and finish on the root, the note that names the key. In A minor it is on the 4th string, fret 7, and on the 1st string, fret 5.'] },
        play1: { title: 'Question and answer', text: 'Both phrases start the same. The first one hangs in the air, the second one comes home.' },
        play2: { title: 'The phrase that climbs', text: 'The same idea climbs from string to string, then comes down to rest on A.' },
      },
    },
    bend: {
      title: 'Bend and vibrato', summary: 'Make the guitar sing',
      steps: {
        read1: { title: 'Push up to the next note', text: ['In a bend you push the string with your ring finger until the note goes up. Middle and index help from behind.', 'Play the target note first so you know where to land. A bend that falls short sounds out of tune.', 'For vibrato, rock the string in a small, steady movement, turning your forearm.'] },
        play1: { title: 'Cry, guitar', text: 'The target note comes first, then your bend has to reach the same pitch.' },
      },
    },
    improv: {
      title: 'Improvise', summary: 'The app asks and you answer',
      steps: {
        read1: { title: 'Making things up with a few notes', text: ['Improvising is building phrases on the spot from notes you already know will fit. In A minor, everything in the box at fret 5 fits.', 'The app plays a phrase and then the highway goes empty. That space is yours. Start with a single note, repeated in a good rhythm, and open up from there.'], tip: 'Stuck? Repeat what the app played and change the last note.' },
        play1: { title: 'One for me, one for you', text: 'Play the phrase along with the app. In the empty bar, make up the answer over the drums.' },
        play2: { title: 'Two for me, two for you', text: 'Now you get more room. Use pauses: silence is an answer too.' },
        play3: { title: 'Over the rhythm', text: 'Choose "Just play" and let the guide guitar handle the chords. You play on top, using only the box. Want more time? Turn on "Repeat".' },
      },
    },
    'show-arena': {
      title: 'Arena show', summary: 'Your first solo, in A minor',
      steps: {
        read1: { title: 'Four phrases', text: ['The whole solo lives in the box at fret 5. It is four phrases, with room to breathe between them.', 'Learn one phrase at a time. A good solo breathes like a singer.'] },
        play1: { title: 'Light at the Back of the Stadium', text: 'A solo written for this app. Let the long notes sing.' },
      },
    },
  } satisfies Record<string, LessonText>,
}

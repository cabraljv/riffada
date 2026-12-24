import type { LessonText } from '../../shape'

export const festival = {
  name: 'Festival', crowd: 'A hundred thousand people and fire on stage',
  objective: 'Speed, advanced technique and a signature of your own.',
  lessons: {
    alternate: {
      title: 'Fast picking', summary: 'Speed comes from relaxing',
      steps: {
        read1: { title: 'The smallest movement', text: ['The tip of the pick barely leaves the string. The smaller the movement, the faster it can go.', 'Go up 5 bpm at a time. When your forearm tightens, that is your limit for today.'] },
        play1: { title: 'Rapid fire', text: 'Four notes per beat, all palm muted.' },
      },
    },
    tapping: {
      title: 'Tapping', summary: 'Both hands on the neck',
      steps: {
        read1: { title: 'Your picking hand hammers too', text: ['Tap fret 12 with the middle finger of your picking hand and pull off. Your fretting hand adds frets 5 and 8.', 'The three notes make an E minor. Repeated fast, it sounds like two guitarists.'], tip: 'Mute the strings you are not using with the side of your hand, so they do not rumble.' },
        play1: { title: 'Twelve, five, eight', text: 'Start slow. All three notes at the same volume.' },
      },
    },
    'own-riff': {
      title: 'Write your own riff', summary: 'Three rules to get past the blank page',
      steps: {
        read1: { title: 'Pedal, pause and surprise', text: ['Choose a pedal note, like the open 6th string, palm muted. It keeps coming back.', 'Between the pedal notes, put two or three notes from the pentatonic. Leave a hole of silence.', 'On the fourth repeat, change the ending. The ear loves to be fooled once.'] },
        play1: { title: 'A ready-made example', text: 'Notice the pause and the different ending. Then change the notes and make it yours.' },
      },
    },
    'show-festival': {
      title: 'Festival show', summary: 'Korobeiniki: the grand finale',
      steps: {
        read1: { title: 'A Russian song turned metal', text: ['You have heard this melody in a famous falling-block game. It is a folk song from 1861.', 'It stays on the three thin strings. The second part climbs to fret 5 on the 1st string, with your pinky.'] },
        play1: { title: 'Korobeiniki', text: 'From start to finish. The fire on stage is up to you.' },
      },
    },
  } satisfies Record<string, LessonText>,
}

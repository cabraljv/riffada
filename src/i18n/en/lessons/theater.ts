import type { LessonText } from '../../shape'

export const theater = {
  name: 'Theater', crowd: 'Twelve hundred people, seated for now',
  objective: 'Get heavy: power chords, palm muting and the gallop.',
  lessons: {
    'open-power': {
      title: 'Open power chords', summary: 'E5, A5 and D5: a wall of sound',
      steps: {
        read1: { title: 'Just root and fifth', text: ['A power chord is neither major nor minor. Without the third, distortion sounds tight instead of muddy.', 'Play only three strings. The others stay quiet, touched by your fretting hand and the palm of your picking hand.'] },
        E5: { tips: ['Keep the stroke short. Only from the 6th to the 4th string.'] },
        A5: { tips: ['The same shape, one string over.', 'Keep the 6th string quiet: start the stroke on the 5th.'] },
        play1: { title: 'Wall of sound', text: 'Eight downstrokes, short and straight.' },
      },
    },
    'movable-power': {
      title: 'Movable power chords', summary: 'One shape, twelve chords',
      steps: {
        read1: { title: 'The shape that travels', text: ['Index finger on the root, ring and pinky two frets up, on the next two strings.', 'On the 6th string: fret 1 is F, 3 is G, 5 is A. On the 5th string: fret 2 is B, 3 is C, 5 is D. The shape never changes.'] },
        G5: { tips: ['Lay your index finger lightly to mute the thin strings.'] },
        'G5>C5': { tip: 'Your hand does not open or close. It just moves over.' },
        play1: { title: 'Three-chord punk', text: 'Release the pressure to slide, but keep your fingers on the strings.' },
      },
    },
    'palm-mute': {
      title: 'Palm mute', summary: 'The "chug" that makes metal metal',
      steps: {
        read1: { title: 'Palm on the bridge', text: ['Rest the side of your picking hand right on the bridge, where the strings come out.', 'Too far forward, the note dies. Too far back, it rings open. The right spot gives a short, fat sound.'] },
        play1: { title: 'Muted and open', text: 'Notes marked PM are palm muted. The others explode.' },
      },
    },
    'accent-riff': {
      title: 'Riff with accents', summary: 'Mute, mute, open',
      steps: {
        read1: { title: 'The weight is in the contrast', text: ['If everything is loud, nothing is loud. Your palm holds back almost every note and lets a few ring open. Those are the accents.', 'Count eight strokes in three groups: 3, 3 and 2. Open only the first of each group and mute the rest.'], tip: 'Say it out loud: one-two-three, one-two-three, one-two. The accent is always the one.' },
        play1: { title: 'Three, three, two', text: 'Open E5 on the accent and a muted 6th string on the rest. All downstrokes.' },
        play2: { title: 'Hot Iron', text: 'An original riff. Same count, now with the power chords moving.' },
      },
    },
    gallop: {
      title: 'Gallop', summary: 'Dum, da-dum, dum, da-dum',
      steps: {
        read1: { title: 'One long, two short', text: ['The gallop is one long note and two short ones, over and over. Down, down-up. It is the engine of classic heavy metal.', 'Start ridiculously slow. A loose wrist matters more than speed.'] },
        play1: { title: 'Gallop in E', text: 'All palm muted on the 6th string.' },
        play2: { title: 'Gallop on the move', text: 'Same picking hand, now with G5 and A5.' },
      },
    },
    legato: {
      title: 'Hammer-on and pull-off', summary: 'Two notes from one stroke',
      steps: {
        read1: { title: 'Hammer and pull', text: ['In a hammer-on you pick once and the second finger drops on the string like a hammer.', 'In a pull-off the finger leaves by tugging the string slightly down, and the note behind it rings.'], tip: 'In tab, h is a hammer-on and p is a pull-off.' },
        play1: { title: 'Little hammer', text: 'Both notes have to come out at the same volume.' },
      },
    },
    slide: {
      title: 'Slide', summary: 'Glide into the note',
      steps: {
        read1: { title: 'Slide without letting up', text: ['Pick the first note and slide the same finger to the new fret, keeping the string pressed the whole way. The second note rings without another stroke.', 'Look at the fret you are going to, not at your finger. Your hand goes where your eyes are.'], tip: 'In tab a slide is a slash: 5/7 goes up from fret 5 to fret 7.' },
        play1: { title: 'There and back', text: 'One stroke for every two notes. If the second one vanishes, press harder on the way.' },
        play2: { title: 'Power chord on skates', text: 'The whole shape glides from G5 to A5. Your fingers do not open or close.' },
      },
    },
    'show-theater': {
      title: 'Theater show', summary: 'In the Hall of the Mountain King, metal version',
      steps: {
        read1: { title: 'Grieg wrote metal in 1875', text: ['This melody sits almost entirely on the low strings, up to fret 3. It is perfect for distortion.', 'Start at 60% speed. Its charm is getting faster with every lap.'] },
        play1: { title: 'In the Hall of the Mountain King', text: 'Alternate picking. Mute lightly with your palm.' },
      },
    },
  } satisfies Record<string, LessonText>,
}

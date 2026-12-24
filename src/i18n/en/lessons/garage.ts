import type { LessonText } from '../../shape'

export const garage = {
  name: 'Garage', crowd: 'Your neighbors',
  objective: 'Get to know your guitar, tune it and play your first clean notes.',
  lessons: {
    'meet-guitar': {
      title: 'Meet your guitar', summary: 'What each part is called and what it does',
      steps: {
        quiz1: { question: 'You want a fuller, deeper sound for rhythm. Which pickup do you choose?', options: ['The one near the neck', 'The one near the bridge', 'Either one, they sound the same'], explain: 'Near the neck the string swings wider, so the sound is full. Near the bridge it is brighter and cuts through, great for heavy riffs.' },
        quiz2: { question: 'You are asked to play fret 3. Where does your finger go?', options: ['In the space just behind the third metal bar', 'Right on top of the third metal bar', 'On the third knob on the body'], explain: 'The metal bars are the frets, and each one names the space behind it. Your finger presses in that space, never on the metal.' },
      },
    },
    tune: {
      title: 'Tune before you play', summary: 'E, A, D, G, B, E: every time, no exceptions',
      steps: {
        read1: { title: 'An out-of-tune guitar fools you', text: ['When the guitar is out of tune, the right chord sounds wrong and you blame your hands.', 'From the thickest string to the thinnest, the notes are E, A, D, G, B, E.'], tip: 'Always tune up to the note. If you go past it, drop well below and come back up: that keeps the string from slipping later.' },
        quiz1: { question: 'Which one is the 6th string?', options: ['The thickest, on top when you play', 'The thinnest, at the bottom when you play'], explain: 'Counting starts at the thinnest. The 1st string is the high E and the 6th is the low E.' },
      },
    },
    posture: {
      title: 'Posture and pick', summary: 'How to hold everything without locking your wrist',
      steps: {
        read1: { title: 'Sit without twisting', text: ['Rest the guitar on your right leg and point the neck slightly up. Keep your back straight.', 'Do not tilt the guitar to see the frets. It is tempting at first, but it bends the wrist of your fretting hand.'], tip: 'Left-handed? Swap sides, and turn on left-handed mode on the Vest page so the 3D guitar flips too.' },
        read2: { title: 'The pick', text: ['Close your picking hand without squeezing. Lay the pick on the side of your index finger and rest your thumb on top. Only the tip shows.', 'The movement comes from the wrist, not the elbow. Think of shaking water off your hand.'] },
        read3: { title: 'The fretting hand', text: ['Your thumb sits behind the neck, roughly in line with your middle finger. The other fingers reach the strings curved and press with the tips.', 'Press right behind the fret, at the end of the space closest to the body. There the note comes out clean with less effort.'], tip: 'Keep the nails on your fretting hand short. Long nails keep your fingertips from reaching the string.' },
        play1: { title: 'Downstrokes on the 6th string', text: 'One stroke per beat, nothing to press. Just follow the drums.' },
      },
    },
    'fretboard-map': {
      title: 'The fretboard map', summary: 'Frets, strings and how to read tab',
      steps: {
        read1: { title: 'How to read tab', text: ['A tab has six lines, one per string. The bottom line is the thickest string, the top line is the thinnest.', 'The number is the fret. Zero is an open string. Stacked numbers are played together.'], tip: 'In this app the 3D guitar is laid out like the tab: thick string at the bottom, nut on the left.' },
      },
    },
    spider: {
      title: 'The spider', summary: 'The exercise that wakes up all four fingers',
      steps: {
        read1: { title: 'One finger per fret', text: ['Index on fret 1, middle on 2, ring on 3, pinky on 4. One note per beat, from the thickest string to the thinnest.', 'Keep each finger down until the next one lands. Your pinky will complain. That is normal, it has never worked a day in its life.'], tip: 'If your shoulder creeps up or your hand hurts, stop and shake out your arms. Pain is not practice.' },
        play1: { title: 'Slow spider', text: 'Watch for the next finger. Every note has to ring until the one after it.' },
      },
    },
    'read-tab': {
      title: 'Read tab while playing', summary: 'From numbers to your first melody',
      steps: {
        read1: { title: 'Where, but not when', text: ['A tab tells you where to press, but almost never the rhythm. Listen to the song first: the numbers show the place, your ear shows the time.', 'Letters between the numbers are techniques: h and p are hammer-ons and pull-offs, b is a bend, a slash / is a slide and PM means palm mute. Each one has its own lesson on the tour.'], tip: 'Read from left to right, a short chunk at a time. Memorize four notes, play them, and only then take the next ones.' },
        quiz1: { question: 'There is a 3 on the second line, counting from the bottom. What do you play?', options: ['The 2nd string at fret 3', 'The 5th string at fret 3', 'The 3rd string at fret 2'], explain: 'The bottom line is the 6th string, the thickest. The second line from the bottom is the 5th, and the number is the fret.' },
        play1: { title: 'Frère Jacques', text: 'An old French song. Every little phrase comes twice, so you can fix it the second time.' },
      },
    },
    metronome: {
      title: 'Play with the click', summary: 'Make friends with the metronome',
      steps: {
        read1: { title: 'The click vanishes when you nail it', text: ['The metronome clicks once per beat. Speed is measured in bpm, beats per minute: at 60 bpm you get one every second.', 'If your note lands right with it, it covers the click and the click disappears. If you hear them apart, you are early or late.'], tip: 'Tap your foot along. Your foot keeps time while your head takes care of the frets.' },
        play1: { title: 'One per click', text: 'No drums here, just the click. Try to make it disappear.' },
        play2: { title: 'Two per click', text: 'Downstroke on the click, upstroke halfway to the next. Make both the same size.' },
        play3: { title: 'Silence counts too', text: 'In the gaps, rest your hand on the strings and keep counting. Coming back on time is the challenge.' },
      },
    },
    'mute-strings': {
      title: 'Quiet the other strings', summary: 'Half of a clean sound is silence',
      steps: {
        read1: { title: 'Both hands keep things quiet', text: ['With distortion, a forgotten open string turns into noise. Playing clean means hitting the note and silencing the rest.', 'The palm of your picking hand rests on the strings thicker than yours. Your fretting index finger lightly touches the thinner ones. Touching is not pressing: the string goes quiet and makes no note.'], tip: 'Turn the volume up and play nothing. If the guitar rumbles, you need more hand on the strings.' },
        play1: { title: 'Note and silence', text: 'Play on one beat and mute on the next: ease your finger without leaving the string, and the note stops right away.' },
        play2: { title: 'Skipping strings', text: 'By the time the new note starts, the old one must be quiet. Take it slow and listen for leftovers.' },
      },
    },
    'how-to-practice': {
      title: 'How to practice', summary: 'Fifteen minutes a day beat three hours on Sunday',
      steps: {
        read1: { title: 'A little, every day', text: ['Your fingers learn while you sleep. Fifteen minutes a day get you further than a weekend marathon.', 'Build your session like this: 2 minutes of warm-up, 5 of chord changes, 3 of strumming and 5 of music. The Practice page already sets it up for you.'], tip: 'Keep your guitar on a stand, in sight. A guitar in its case does not get played.' },
        read2: { title: 'Slow and right, then fast', text: ['If you miss the same spot three times, you are going too fast. Slow down until it comes out clean.', 'Got it right three times in a row? Add 5 beats per minute. Stuck? Go back. That is how you get to metal speed.'] },
        read3: { title: 'Isolate what trips you up', text: ['Do not repeat the whole song because of one change. Take just the two chords that trip you up and work on them for a minute.', 'Then put them back in the song.'] },
        quiz1: { question: 'The riff is clean at 70 but falls apart at 90. What do you do?', options: ['Keep trying at 90 until it works', 'Go back to 75 and add 5 at a time', 'Move on to another riff'], explain: 'Repeating it sloppy teaches your hands to be sloppy. Go up little by little, always clean.' },
      },
    },
    'show-garage': {
      title: 'Garage show', summary: 'Your first riff, with drums and distortion',
      steps: {
        read1: { title: 'A one-string riff', text: ['Everything happens on the 6th string: open, fret 3, fret 5 and fret 2. Use your index on fret 2, middle on fret 3 and pinky on fret 5.', 'Play it at your own pace first. Then the drums come in and you follow.'] },
        play1: { title: 'Open Gate', text: 'A riff written for this app. Listen to one lap, then join in.' },
      },
    },
  } satisfies Record<string, LessonText>,
}

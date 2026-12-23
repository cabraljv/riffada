/** Fans, levels, trophies and guitars. */
export const rewards = {
  /** In the order of RANKS, in src/data/rewards.ts. */
  ranks: ['Roadie', 'Garage band', 'Dive bar act', 'Opening act', 'Name on the poster', 'Headliner', 'Gold record', 'Metal legend'],
  guitars: { sangria: 'Sangria', midnight: 'Midnight', thunder: 'Thunderstorm', venom: 'Venom', amethyst: 'Amethyst', doubloon: 'Doubloon' },
  trophies: {
    first: { name: 'Plugged in', how: 'Finish your first lesson' },
    streak3: { name: 'Three nights in a row', how: 'Practice 3 days in a row' },
    streak7: { name: 'A week on tour', how: 'Practice 7 days in a row' },
    streak30: { name: 'Immortal', how: 'Practice 30 days in a row' },
    five: { name: 'A handful', how: 'Learn 5 chords' },
    ten: { name: 'Walking dictionary', how: 'Learn 10 chords' },
    change30: { name: 'Loose fingers', how: 'Make 30 changes in a minute' },
    change60: { name: 'Possessed fingers', how: 'Make 60 changes in a minute' },
    flawless: { name: 'Three picks', how: 'Finish a lesson with the top score' },
    theory5: { name: 'Knows why', how: 'Finish 5 theory lessons' },
    theory: { name: 'Doctor of noise', how: 'Finish all the theory' },
    imported: { name: 'Tape trader', how: 'Add a song of your own' },
    hours: { name: 'Ten hours on the road', how: 'Reach 10 hours of practice' },
    vest: { name: 'Full vest', how: 'Sew on every patch' },
  },
  notices: {
    trophy: 'New trophy on your vest.',
    level: 'You leveled up.',
    guitar: 'A new guitar is waiting on your vest.',
    goal: 'Daily goal reached',
    noSpace: { title: 'The browser is out of space', text: 'Today\'s practice is not being saved here. Download a backup on your Vest page and delete songs you do not use.' },
  },
}

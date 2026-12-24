/** The guided tuner. */
export const tuner = {
  /** What to do now: a big line and a small one. `string` is "6th string" and `note` is "low E". */
  prompt: {
    ready: ['Guitar in tune', 'All six strings are in place.'],
    silent: ['No sound coming in', 'Check the guitar volume, the cable and the chosen input.'],
    passed: (string: string) => ['In tune', `${string} done. The next one is coming up.`],
    /** The person played a string that was already tuned. `ordinal` is "5th". */
    already: (ordinal: string, string: string, note: string) => [`The ${ordinal} is already done`, `Now play the ${string}, ${note}.`],
    play: (string: string, note: string) => [`Play the ${string}`, `Open string, ${note}`],
    hold: (string: string, note: string) => ['Hold it there', `${string}, ${note}`],
    tighten: ['Tighten the peg', 'The string is too low.'],
    loosen: ['Loosen the peg', 'The string is too high.'],
    tooLow: (string: string) => [`Is this the ${string}?`, 'It sounds very low. If this is the one, tighten it a lot.'],
    tooHigh: (string: string) => [`Is this the ${string}?`, 'It sounds very high. If this is the one, loosen it a lot.'],
    /** Going over the six strings, right after tuning them. */
    check: (string: string) => [`Check: play the ${string}`, 'Tuning one string moves the others. Play the ones that are left, one at a time.'],
    drifted: (string: string) => [`Fix the ${string}`, 'It drifted while you tuned the others.'],
    /** Only checking a guitar that should be in tune already. */
    quickCheck: (string: string) => [`Play the ${string}`, 'Open, one string at a time. If any of them is off, the meter shows up.'],
    off: (string: string) => [`Fix the ${string}`, 'It is out of tune.'],
  },
  tuned: (n: number) => `${n} of 6 tuned`,
  checked: (n: number) => `${n} of 6 checked`,
  cents: (note: string, cents: number) => `${note}, ${cents} cents`,
  hearNote: 'Hear the note',
  keys: 'Arrow keys change strings, space plays the note',
  opening: { title: 'Opening the input', text: 'If the browser asks, allow the microphone.' },
  notListening: 'I cannot hear you',
  error: 'I cannot hear the guitar',
  asleep: { title: 'Ready to listen', text: 'The browser only allows sound after a click.', start: 'Start tuning' },
  again: 'Tune again',
  /** A peg on the headstock, read aloud. */
  peg: {
    tune: (string: string, note: string) => `Tune the ${string}, ${note}`,
    tuned: (string: string, note: string) => `Tune the ${string}, ${note}, in tune`,
    unchecked: (string: string, note: string) => `Tune the ${string}, ${note}, still to check`,
  },
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** Entry screen, account, tour, vest and settings. */
export const home = {
  language: 'Language',
  nav: {
    label: 'Main', tour: 'Tour', practice: 'Practice', songs: 'Songs', theory: 'Theory', chords: 'Chords', vest: 'Vest',
    version: 'Riffada version',
  },
  /** Top bar: how the practice is going. */
  status: {
    label: (rank: string, fans: number, days: number, minutes: number, goal: number) =>
      `${rank}, ${fans} ${fans === 1 ? 'fan' : 'fans'}, ${days} ${days === 1 ? 'day' : 'days'} in a row, ${minutes} of ${goal} minutes today`,
    fans: (n: number): string => (n === 1 ? 'fan' : 'fans'),
    days: (n: number): string => (n === 1 ? 'day' : 'days'),
    today: 'min today',
  },

  entry: {
    guitar: 'Red V-shaped guitar with the E minor chord marked on it',
    title: 'From the garage to the festival',
    text: 'Learn rock and metal guitar. Everything you learn becomes a patch on your vest.',
    account: 'Account',
    what: 'What to do',
    offline: 'No connection to the server. Continue as a guest and create your account later.',
    guest: 'Continue as a guest',
    guestKeeps: 'The practice already in this browser stays here, and only here.',
    guestNew: 'Your practice stays in this browser only. You can create an account later, on your Vest page.',
  },
  onboarding: {
    title: 'What can you already play?',
    text: 'Mark what you can play without thinking. Not sure? Leave it blank. You can change it later in each lesson.',
    all: 'I know all of these',
    none: 'Clear all',
    begin: (patches: number) => (patches ? `Start with ${patches} ${patches === 1 ? 'patch' : 'patches'}` : 'Start from scratch'),
  },

  account: {
    create: 'Create account',
    signIn: 'Log in',
    haveOne: 'I have an account',
    delete: 'Delete account',
    deleteTitle: 'Delete your account?',
    deleteText: 'Your account and your practice leave the server right away, for good. Backup copies are deleted within 30 days. The practice in this browser stays here.',
    username: 'Username',
    usernameHint: '3 to 32 letters or numbers, with no spaces or accents.',
    password: 'Password',
    passwordHint: 'At least 8 characters. There is no email to recover it, so keep it safe.',
    showPassword: 'Show password',
    wait: 'One moment…',
    /** Someone else's practice is in this browser. */
    takesAlong: (owner: string) => `The practice in this browser, from ${owner}, goes along to the new account.`,
    swaps: (owner: string) => `This browser holds the practice of ${owner}. Logging in with another name swaps it for the one in that account. What ${owner} has already sent stays on the server.`,

    of: (name: string) => `${name}'s account`,
    state: {
      out: '', syncing: 'Syncing…', ok: 'Everything is saved on the server.', waiting: 'No connection. It will try again by itself.',
      full: 'The server has no more room for your practice. It is still saved here, so download a backup.',
    },
    /** `shown` is the number written the way of the language. */
    remaining: (n: number, shown: string) => `${shown} ${n === 1 ? 'record' : 'records'} left to send.`,
    sync: 'Sync now',
    download: 'Download from server',
    signOut: 'Log out',
    again: (name: string) => `Log in again, ${name}`,
    againText: 'You are logged out at this address. Log in to keep syncing from where you stopped.',
    invite: 'Do not lose your practice',
    inviteText: 'With an account, your progress and every note you play are saved on the server and show up on any device. Without one, everything stays only here.',
  },

  tour: {
    guitar: 'Your guitar, with the fingers of the next lesson',
    /** The summary of a lesson has no period at the end. */
    next: (summary: string, minutes: number) => `${summary}. ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}.`,
    completed: 'Tour complete',
    completedText: 'You played every stage. Now keep the rust off your chords.',
    toPractice: 'Go to practice',
    count: (learned: number, total: number) => `${learned} of ${total} lessons on your vest, ${total - learned} to go.`,
    crowd: (crowd: string, learned: number, total: number) => `${crowd}. ${learned === total ? 'Stage conquered.' : `${learned} of ${total} learned.`}`,
    states: { done: 'Learned', known: 'Already knew it', next: 'Next lesson', future: 'Not learned yet' },
    lesson: (summary: string, minutes: number) => `${summary}. Takes about ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}.`,
    teaches: (chords: string[]) => `You will learn ${chords.join(', ')}.`,
    start: 'Start lesson',
    redo: 'Redo lesson',
    know: 'I already know this',
    unknow: 'Unmark it, I do not know this yet',
  },

  vest: {
    fans: (shown: string) => `${shown} fans.`,
    toNext: (shown: string, rank: string) => `${shown} more to reach ${rank}.`,
    top: 'There is no bigger stage than yours.',
    patches: 'Your patches',
    empty: 'Your vest is still bare. Every lesson you learn becomes a patch here.',
    toTour: 'Go to the tour',
    diary: 'Practice log',
    streak: 'Days in a row',
    time: 'Total time',
    chords: 'Chords',
    changes: 'Chord change record',
    calendar: (days: number, weeks: number) => `${days} ${days === 1 ? 'day' : 'days'} of practice in the last ${weeks} weeks`,
    /** `month` goes from 0 to 11. */
    day: (day: number, month: number, minutes: number) => `${MONTHS[month]} ${day}: ${minutes} min`,
    calendarText: 'Each dot is a day, each column a week. A full dot means you hit your goal.',
    guitars: 'Your guitars',
    guitar: (name: string) => `${name} guitar`,
    inUse: 'In use',
    use: 'Play this one',
    unlocksAt: (shown: string) => `At ${shown} fans`,
    locked: (shown: string) => `You can look, but it is only yours when you reach ${shown} fans.`,
    trophies: 'Trophies',
  },

  settings: {
    title: 'Settings',
    license: 'Free software, under the AGPL-3.0 license.',
    source: 'See the source code',
    leftHanded: 'I play left-handed (mirrors the guitar)',
    capo: 'I have a capo',
    input: (name: string) => `Guitar input: ${name || 'microphone'}`,
    goal: 'Daily goal',
    minutes: (n: number) => `${n} ${n === 1 ? 'minute' : 'minutes'}`,
    backup: 'The backup is a file with your lessons, records and songs, to keep or take to another device.',
    download: 'Download backup',
    restore: 'Restore backup',
    restoreAsk: {
      title: 'Restore the backup?', yes: 'Restore',
      account: 'The progress in your account, on every device, will be replaced by the one in the file.',
      here: 'The progress in this browser will be replaced by the one in the file.',
    },
    restored: 'Progress restored.',
    notBackup: 'This file is not a backup from this app. Choose the .json you downloaded here.',
    erase: 'Delete everything',
    eraseAsk: {
      title: 'Delete everything?',
      account: 'Lessons, records and songs disappear from this browser, and you are logged out. What is on the server stays there.',
      here: 'Lessons, records and songs disappear from this browser. This cannot be undone.',
    },
  },
}

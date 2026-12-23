/** Things that went wrong and what to do about them. */
export const errors = {
  /** The audio input. */
  disconnected: 'The audio input was disconnected. Plug the cable back in and try again.',
  blocked: 'The browser blocked the audio input. Allow it from the padlock next to the address and try again.',
  noInput: 'No audio input found. Connect the microphone or your multi-effects and try again.',
  unplugged: (name: string) => `${name} is not connected. Plug it in or choose another input.`,
  insecure: 'The audio input only works on a secure address (https or localhost).',
  failed: 'The audio input did not open. Close other programs that may be using it and try again.',
  recording: 'Could not open the recording. Turn off the Recording button to play with the app\'s band.',
  /** Answers of the server, by the code it sends. A code that is not here falls back to `internal`. */
  api: {
    offline: 'No connection to the server. Your practice is still saved here.',
    internal: 'The server failed. Try again in a little while.',
    name: 'The name needs 3 to 32 letters or numbers, with no spaces or accents.',
    password: 'The password needs at least 8 characters.',
    name_taken: 'That name is taken. If it is yours, use Log in.',
    full_house: 'The server is not taking new accounts right now.',
    credentials: 'Wrong name or password.',
    login: 'Log in to your account.',
    slow_down: 'Too many attempts in a row. Wait a few minutes.',
    busy: 'The server is busy. Try again in a little while.',
    too_big: 'That is too much data at once.',
    format: 'The server did not understand the request.',
    outdated: 'The app was updated. Reload the page to keep syncing.',
    full: 'Your account reached the storage limit of the server.',
  } as Record<string, string>,
  /** Anything else, when the app itself breaks. */
  unexpected: 'Something failed in the app. Reload the page and try again.',
  crash: { title: 'A string snapped', text: 'Something failed on this screen. Your practice is saved.', back: 'Back to the tour' },
  /** The app moved to another address and could not fetch the practice left in the old one. */
  oldAddress: {
    title: 'Your practice is still on its way', text: 'The app moved to a new address and the old one did not answer. If you used to practice there, try again.',
    retry: 'Try again', skip: 'Open anyway',
  },
}

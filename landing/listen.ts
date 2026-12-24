import { mic, micProblem, type MicFrame } from '../src/audio/mic'
import type { Key } from './copy'
import { FreeEar, type Heard } from './ear'

type Hooks = {
  onFrame: (f: MicFrame) => void
  onHeard: (h: Heard) => void
  /** It stopped by itself: the input did not open, or the cable came out. */
  onProblem: (text: Key) => void
}
const WORDS: Record<ReturnType<typeof micProblem>['t'], Key> = {
  blocked: 'listenBlocked', noInput: 'listenNone', unplugged: 'listenNone', insecure: 'listenFailed', failed: 'listenFailed', disconnected: 'listenLost',
}

/** Opens the visitor's guitar, with the same input the app uses. Returns how to close it, or null if it did not open. */
export async function listen({ onFrame, onHeard, onProblem }: Hooks): Promise<(() => void) | null> {
  const ear = new FreeEar()
  try {
    return await mic.listen((f) => {
      onFrame(f)
      const heard = ear.feed(f)
      if (heard) onHeard(heard)
    }, () => onProblem(WORDS.disconnected))
  } catch (e) {
    onProblem(WORDS[micProblem(e).t])
    return null
  }
}

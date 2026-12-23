/** How the person wants to be judged: not at all, tapping the rhythm or with the app listening to the guitar. */
export type Mode = 'free' | 'tap' | 'mic'
/** Who said it was right: the guitar that was heard, the tapped rhythm, the touched screen or the person. */
export type JudgedBy = Mode | 'screen'

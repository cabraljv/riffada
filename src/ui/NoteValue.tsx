/** A drawn rhythm symbol, for a value in beats. `dot` adds half of it and shows up at its side. */
export function NoteValue({ beats, size = 44, dot }: { beats: number; size?: number; dot?: boolean }) {
  const open = beats >= 2
  return (
    <svg className="note-value" width={size * (dot ? 0.85 : 0.7)} height={size} viewBox={dot ? '0 0 34 40' : '0 0 28 40'} aria-hidden>
      <ellipse cx="11" cy="32" rx="7.4" ry="5.2" transform="rotate(-20 11 32)" fill={open ? 'none' : 'currentColor'} stroke="currentColor" strokeWidth={open ? 2.6 : 1} />
      {beats < 4 && <path d="M17.6 30V6" stroke="currentColor" strokeWidth="2.2" />}
      {beats <= 0.5 && <path d="M17.6 6c1 6 8 7 7 14" fill="none" stroke="currentColor" strokeWidth="2.6" />}
      {beats <= 0.25 && <path d="M17.6 13c1 6 8 7 7 14" fill="none" stroke="currentColor" strokeWidth="2.6" />}
      {dot && <circle cx="26" cy="31" r="3" fill="currentColor" className="note-value-dot" />}
    </svg>
  )
}

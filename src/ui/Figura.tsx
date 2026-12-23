/** Figura rítmica desenhada; o valor sai em tempos. */
export function Figura({ tempos, size = 44 }: { tempos: number; size?: number }) {
  const open = tempos >= 2
  return (
    <svg className="figura" width={size * 0.7} height={size} viewBox="0 0 28 40" aria-hidden>
      <ellipse cx="11" cy="32" rx="7.4" ry="5.2" transform="rotate(-20 11 32)" fill={open ? 'none' : 'currentColor'} stroke="currentColor" strokeWidth={open ? 2.6 : 1} />
      {tempos < 4 && <path d="M17.6 30V6" stroke="currentColor" strokeWidth="2.2" />}
      {tempos <= 0.5 && <path d="M17.6 6c1 6 8 7 7 14" fill="none" stroke="currentColor" strokeWidth="2.6" />}
      {tempos <= 0.25 && <path d="M17.6 13c1 6 8 7 7 14" fill="none" stroke="currentColor" strokeWidth="2.6" />}
    </svg>
  )
}

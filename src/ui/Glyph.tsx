/** Small controls (play, close and so on): a plain line, so they do not compete with the 3D icons. */
const PATHS = {
  play: <path d="M7 4.5v15l12.5-7.5z" fill="currentColor" stroke="none" />,
  stop: <rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor" stroke="none" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  back: <path d="M14.5 5.5L8 12l6.5 6.5" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  repeat: <path d="M4 11a7 7 0 0112-4.5L19 9M19 4.5V9h-4.5M20 13a7 7 0 01-12 4.5L5 15M5 19.5V15h4.5" />,
  down: <path d="M12 4v15M6 13.5l6 6 6-6" />,
  up: <path d="M12 20V5M6 10.5l6-6 6 6" />,
  scroll: <path d="M12 3.5v12M7 11l5 5 5-5M6 20h12" />,
  sound: <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 010 6M18 6.5a8 8 0 010 11" />,
  mic: <path d="M12 3.5a2.8 2.8 0 012.8 2.8v5a2.8 2.8 0 01-5.6 0v-5A2.8 2.8 0 0112 3.5zM6 11.5a6 6 0 0012 0M12 17.5V21" />,
  rotate: <path d="M4 12c0-2.5 3.6-4.5 8-4.5s8 2 8 4.5-3.6 4.5-8 4.5M14.5 13.5l-3 3 3 3" />,
  expand: <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />,
  shrink: <path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5" />,
  highway: <path d="M3.5 6h17M3.5 12h4M14.5 12h6M3.5 18h17M7.5 9h7v6h-7z" />,
  trash: <path d="M5 7h14M9.5 7V4.5h5V7M7 7l1 13h8l1-13M10.5 11v5M13.5 11v5" />,
}
export type GlyphName = keyof typeof PATHS
export const Glyph = ({ name, size = 22 }: { name: GlyphName; size?: number }) => (
  <svg className={`glyph glyph-${name}`} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {PATHS[name]}
  </svg>
)

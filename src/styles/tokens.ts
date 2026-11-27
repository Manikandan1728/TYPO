/**
 * Design tokens for Wordpace.
 *
 * These values are the single source of truth shared between Tailwind
 * (via tailwind.config.ts) and any runtime code that needs them.
 * Prefer the Tailwind utility classes in JSX; import these tokens only
 * when you need a value outside of class strings (e.g. canvas drawing,
 * Three.js materials, inline style calculations).
 */

// ── Colour palette ──────────────────────────────────────────────────
export const colors = {
  midnight: '#0B0B0C',
  surface: '#151517',
  surfaceElevated: '#1C1C1F',
  white: '#FFFFFF',
  muted: '#999999',
  lime: '#C6F432',
  /** Barely-visible border used for dividers & card borders */
  subtle: 'rgba(255, 255, 255, 0.08)',
  borderMuted: '#2A2A2E',
} as const

// ── Typography ──────────────────────────────────────────────────────
export const fonts = {
  display: '"Space Grotesk", sans-serif',
  body: '"Inter", sans-serif',
  mono: '"JetBrains Mono", monospace',
  serif: '"Instrument Serif", serif',
} as const

// ── Spacing scale (rem) ─────────────────────────────────────────────
export const spacing = {
  xs: '0.25rem',
  sm: '0.5rem',
  md: '1rem',
  lg: '1.5rem',
  xl: '2rem',
  '2xl': '3rem',
  '3xl': '4rem',
  '4xl': '6rem',
} as const

// ── Transitions ─────────────────────────────────────────────────────
export const transitions = {
  fast: '150ms cubic-bezier(0.4, 0, 0.2, 1)',
  base: '250ms cubic-bezier(0.4, 0, 0.2, 1)',
  slow: '400ms cubic-bezier(0.4, 0, 0.2, 1)',
} as const

export type ColorToken = keyof typeof colors
export type FontToken = keyof typeof fonts

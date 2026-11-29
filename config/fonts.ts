// Fonts for the Temple UI, loaded with next/font (self-hosted at build time, no runtime Google request).
// next/font requires its options to be written as literals at the call site, so the loader calls
// live here in config rather than in components. Consumed by app/layout.tsx.
import { Pixelify_Sans, Press_Start_2P } from 'next/font/google';

// Heavy 8-bit display font — headings and titles only (hard to read at length).
export const displayFont = Press_Start_2P({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-pixel-display', // mapped to Tailwind `font-display` in app/globals.css
  display: 'swap',
});

// Readable pixel-style font — body text, dialogue, answers.
export const bodyFont = Pixelify_Sans({
  subsets: ['latin'],
  variable: '--font-pixel-body', // mapped to Tailwind `font-body` in app/globals.css
  display: 'swap',
});

// All user-facing copy for the Temple UI. Components import from here; no strings in components.

export const TEMPLE_TEXT = {
  title: 'The Sauce of Truth', // Main heading on the Temple page (app/page.tsx)
  tagline: 'Where the wise gather to share their wisdom.', // Line beneath the title (app/page.tsx)
  underConstruction: 'The temple is still being carved from the mountain. Return soon, traveler.', // Phase 0 placeholder (app/page.tsx)
} as const;

// Error messages returned by POST /api/ask (lib/ask/). Shown to the user by the Temple UI.
export const ASK_ERROR_TEXT = {
  invalidBody: 'The temple could not read your question. Please try again.',
  empty: 'Speak your question first, traveler.',
  tooShort: (min: number) => `Your question is too short. Use at least ${min} characters.`,
  tooLong: (max: number) => `Your question is too long. Keep it under ${max} characters.`,
  rateLimited: (retryAfterSeconds: number) =>
    `The council needs a moment to rest. Ask again in ${retryAfterSeconds} seconds.`,
  dailyCap: 'The council has answered all the questions it can today. Return tomorrow, traveler.',
  internal: 'Something went wrong in the temple. Please try again.',
} as const;

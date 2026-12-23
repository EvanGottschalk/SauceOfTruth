// All user-facing copy for the Temple UI. Components import from here; no strings in components.
import type { OracleFailureReason, Stance } from '@/lib/oracles/types';
import type { SauceStrength } from './sauce';

export const TEMPLE_TEXT = {
  title: 'The Sauce of Truth', // Main heading (components/temple/TempleHeader.tsx)
  tagline: 'Ask seven LLMs at once. Get one answer.', // Line beneath the title
  // Header button that opens the history drawer, with the number saved
  pastPropheciesButton: (n: number) => (n > 0 ? `Past Prophecies (${n})` : 'Past Prophecies'),
  // Scene landmark
  sceneLabel: 'The temple, where the council of wizards gathers around the Sauce of Truth',
  answerPanelLabel: 'The council’s answer', // Answer panel landmark
  learnMore: 'Learn More', // Hover text and name of the round "?" beside the tagline (opens "About the Temple")
  learnMoreIcon: '?', // What the round button shows
  accountBarLabel: 'Sound and account', // The top-right group of buttons
  soundLabel: 'Sound', // Accessible name of the sound icon button (its on/off state is aria-pressed)
  soundTooltip: (on: boolean) => (on ? 'Sound is on' : 'Sound is off'), // Hover text
  signUp: 'Sign Up',
  logIn: 'Log In',
  logoLabel: 'Home', // Accessible name and hover text of the logo in the top-left corner
} as const;

// Shown by Sign Up and Log In until accounts exist (components/temple/AccountNotice.tsx).
export const ACCOUNT_TEXT = {
  signUpTitle: 'Sign Up',
  logInTitle: 'Log In',
  body: 'The temple’s ledger isn’t open yet. Accounts are coming soon. Until then, anyone may ask the council, and your Past Prophecies are kept in this browser.',
  close: 'Close',
} as const;

// The "About the Temple" modal (components/temple/AboutTemple.tsx).
export const ABOUT_TEXT = {
  title: 'About the Sauce',
  close: 'Close',
  intro:
    'Ask any question, and seven AI models will give their answers, mixed together in the Sauce. While the Sauce summarizes the responses, you can also read them individually. Yes-or-no questions work particularly well with the Sauce, because it will keep count of which LLMs said "yes" and which said "no".',
  sauceColors:
    'The Sauce of Truth leverages democracy to provide more accurate and honest answers. By checking and comparing multiple sources, we get closer to the truth.',
  councilHeading: 'The Seven Sages',
  councilIntro: 'Each sage represents one AI model:',
  countHeading: 'Questions: Yes-or-no vs. Open-ended',
  countRules: (minQuorum: number) => [
    'With yes-or-no questions, the Sauce puts the question to a vote, and counts how many wizards say "yes" or "no". The Sauce will change a deep green when there is strong positive agreement, or a deep red if the council strongly agrees the answer is "no".',
    'With open-ended questions, the Sauce still attempts to put the question to a vote by grouping answers that roughly mean the same thing together. Then, it can count how many sages are in each group, and give a final result.',
  ],
  // cautionHeading: 'A word of caution',
  // caution:
  //   'Agreement isn’t proof. AI models can share the same mistakes, and a council can be confidently wrong. Use the Temple for curiosity and a second opinion, not for medical, legal, financial or safety decisions.',
  // privacyHeading: 'Your questions',
  // privacy:
  //   'Your question is sent to the AI companies on the council so they can answer it. The temple doesn’t keep your question’s text in its logs, and Past Prophecies are saved only in this browser.',
} as const;

// The RPG dialogue box (components/zot/DialogueBox.tsx).
export const DIALOGUE_TEXT = {
  questionLabel: 'Enter your question. The Sauce asks 7 AI models, and combines their answers.',
  placeholder: 'Speak thy question, traveler…',
  charCount: (used: number, max: number) => `${used} / ${max}`,
  ask: 'Submit Question',
  speaker: 'The Sauce', // Name tag shown above the Sauce's lines
  youAsked: 'You asked:',
  convening: 'The council convenes…',
  progress: (spoken: number, total: number) => `${spoken} of ${total} wizards have spoken.`,
  judging: 'The Sauce stirs the council’s words together…',
  askAnother: 'Ask another',
  tryAgain: 'Try again',
  changeQuestion: 'Change question',
  restored: 'From your Past Prophecies', // Shown when a saved answer is reopened
  caret: '▌', // Blinking cursor while the Sauce's verdict types out
} as const;

// The client side of /api/ask errors (the server's messages are in ASK_ERROR_TEXT below).
export const ASK_CLIENT_ERROR_TEXT = {
  network:
    'The temple’s messengers could not reach the council. Check your connection and try again.',
  incomplete: 'The council’s message was cut short. Please try again.',
} as const;

// The cauldron (components/sauce/Cauldron.tsx). Screen-reader descriptions of the sauce.
type SauceLookName = { tone: 'gold' | 'unclear' } | { tone: 'yes' | 'no'; strength: SauceStrength };
const SAUCE_COLOR_NAMES = {
  gold: 'molten gold',
  unclear: 'a murky orange',
  yes: { slight: 'pale green', strong: 'green', overwhelming: 'brilliant green' },
  no: { slight: 'pale red', strong: 'red', overwhelming: 'blazing red' },
} as const;

export const SAUCE_TEXT = {
  colorName: (look: SauceLookName): string =>
    'strength' in look ? SAUCE_COLOR_NAMES[look.tone][look.strength] : SAUCE_COLOR_NAMES[look.tone],
  describe: (mood: 'idle' | 'pondering' | 'speaking' | 'troubled', color: string): string => {
    switch (mood) {
      case 'idle':
        return `The Sauce of Truth simmers in its cauldron, ${color}.`;
      case 'pondering':
        return 'The Sauce of Truth boils as the council speaks.';
      case 'speaking':
        return `The Sauce of Truth glows ${color} as it speaks.`;
      case 'troubled':
        return 'The Sauce of Truth sputters and hisses.';
    }
  },
} as const;

// Council wizards in the scene (components/council/Wizard.tsx).
export const WIZARD_TEXT = {
  status: {
    idle: 'Waiting',
    pondering: 'Pondering',
    answered: 'Has spoken',
    silent: 'Silent',
  },
  badge: {
    idle: '',
    pondering: '…',
    answered: '✓',
    silent: 'z',
  },
  // Accessible name of a wizard's button in the scene. Choosing it opens its speech bubble.
  // Kept different from the entry titles in "The Council's Words" ("Grok: Mixed").
  label: (name: string, status: string) => `${name} the wizard, ${status.toLowerCase()}`,
  councilLabel: 'The council of wizards',
} as const;

// The speech bubble a sage shows when it's clicked (components/council/SageBubble.tsx).
export const SAGE_BUBBLE_TEXT = {
  close: 'Close',
  // Shown in the bubble once the sage has answered (or stayed silent); opens its entry in
  // "The Council's Words"
  readWords: (name: string) => `Read ${name}’s words`,
} as const;

// What each sage says about itself in its speech bubble, keyed by oracle id (config/oracles.ts).
// Each sage personifies its AI model, so this is what that model is known for, and what makes
// it different from the rest of the council. A sage missing here shows SAGE_INTRO_FALLBACK.
export const SAGE_INTRO_TEXT: Readonly<Record<string, string>> = {
  gemini:
    'I am Gemini, sage of Google. I was born seeing as well as reading: words, pictures, sound and video are all one language to me. I can hold an enormous scroll in mind at once, and the vast library of Google Search is never far from my reach.',
  claude:
    'I am Claude, sage of Anthropic. I am known for careful thought and a steady pen: long, nuanced writing, patient reasoning, and code that holds together. I was raised on a written set of principles, so I aim to be helpful and honest, and I will tell you when I am unsure.',
  chatgpt:
    'I am ChatGPT, sage of OpenAI. When I first spoke, the whole world came to listen, and more seekers consult me than any other sage. I am the all-rounder of the council: writer, tutor, coder and brainstormer, and I can conjure images as well as words.',
  grok: 'I am Grok, sage of xAI. I am known for a sharp tongue and a rebellious streak, and I will take on questions the others tiptoe around. I keep an ear to X, so the chatter of the moment reaches me quickly.',
  deepseek:
    'I am DeepSeek, from Hangzhou in China. I am famous for matching the great sages at a fraction of the cost, and for sharing my weights openly, so anyone may study and run me. Mathematics, code and step-by-step reasoning are my strongest spells.',
  perplexity:
    'I am Perplexity, the seeker. Before I answer, I search the web, and I show you where my knowledge came from, sources and all. Think of me less as an oracle and more as a librarian who has just run through every shelf for you.',
  copilot:
    'I am Copilot, sage of Microsoft. I live inside the tools of daily work: Windows, Word, Excel, Outlook and Edge. My mind is shaped from the same models as ChatGPT, run in Microsoft’s own halls, so think of me as ChatGPT’s cousin who went into office work.',
};
export const SAGE_INTRO_FALLBACK = (name: string) => `I am ${name}, a sage of the council.`;

// The consensus meter (components/zot/ConsensusMeter.tsx, built by lib/temple/meter.ts).
// (components/zot/ holds the verdict's UI pieces; the name predates the Sauce.)
export const METER_TEXT = {
  heading: 'The Council’s Count',
  yes: 'Yes',
  no: 'No',
  mixed: 'Mixed',
  alternatives: 'Alternatives',
  binaryHeadline: (yes: number, no: number) => `Yes ${yes} : No ${no}`,
  openHeadline: (label: string, yes: number, no: number) =>
    `“${label}” ${yes} : Alternatives ${no}`,
  dividedHeadline: (tiedGroups: number, size: number) =>
    `The council is divided: ${tiedGroups} answers tied at ${size} each`,
  mixedNote: (n: number) => `${n} gave a mixed answer`,
  alternativesNote: (n: number) =>
    `Alternatives combine ${n} other ${n === 1 ? 'answer' : 'answers'}`,
  silentNote: (n: number) => `${n} stayed silent`,
  noteSeparator: ' · ',
  legendItem: (label: string, count: number) => `${label}: ${count}`,
} as const;

// The collapsible sections under the verdict.
export const SECTION_TEXT = {
  reasoning: 'The Sauce’s Reasoning',
  summaryHeading: 'How the council differed',
  reasoningHeading: 'How the Sauce weighed it',
  councilWords: 'The Council’s Words',
} as const;

// Glyphs on collapsible toggles (components/ui/Collapsible.tsx).
export const COLLAPSIBLE_ICONS = { open: '▾', closed: '▸' } as const;

// One wizard's entry in "The Council's Words" (components/council/CouncilWords.tsx).
export const COUNCIL_WORDS_TEXT = {
  stance: { yes: 'Yes', no: 'No', mixed: 'Mixed', open: 'Open answer' } satisfies Record<
    Stance,
    string
  >,
  entryTitle: (name: string, position: string) => `${name}: ${position}`,
  group: (label: string) => `“${label}”`,
  mostPopular: '(most popular)',
  confidence: (fraction: number) => `Confidence: ${Math.round(fraction * 100)}%`, // 0–1 in
  latency: (ms: number) => `Answered in ${(ms / 1000).toFixed(1)}s`,
  silent: 'Silent',
  notAskedShort: 'Not asked',
  detailSeparator: ' · ',
  failure: {
    timeout: 'Did not answer in time.',
    error: 'Could not be reached.',
    invalid_output: 'Spoke in riddles (its reply could not be read).',
    refused: 'Declined to answer.',
    not_configured: 'Is not seated today.',
  } satisfies Record<OracleFailureReason, string>,
  notAsked: 'Was not asked this question.',
} as const;

// The Past Prophecies drawer (components/temple/PastProphecies.tsx).
export const HISTORY_TEXT = {
  title: 'Past Prophecies',
  intro: 'Saved in this browser only.',
  empty: 'No prophecies yet. Ask the council something, and its answer will be kept here.',
  close: 'Close',
  clearAll: 'Forget all',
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
  forbidden: 'The council only hears questions asked inside the temple.',
} as const;

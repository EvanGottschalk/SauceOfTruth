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
  // Hover text and name of the cauldron in the scene, which also opens "About the Sauce"
  cauldronLabel: 'About the Sauce',
  accountBarLabel: 'Sound and account', // The top-right group of buttons
  soundLabel: 'Sound', // Accessible name of the sound icon button (its on/off state is aria-pressed)
  soundTooltip: (on: boolean) => (on ? 'Sound is on' : 'Sound is off'), // Hover text
  signUp: 'Sign Up',
  logIn: 'Log In',
  logoLabel: 'Home', // Accessible name and hover text of the logo in the top-left corner
} as const;

// Accounts: the logged-in corner buttons (components/temple/TempleHeader.tsx), the Account
// drawer (components/account/AccountDrawer.tsx) and Privy's login modal. Plain wording only.
export const ACCOUNT_TEXT = {
  // Privy's login modal (components/account/AccountProvider.tsx)
  privyLandingHeader: 'Log in or sign up', // ≤ 35 characters
  privyLoginMessage: (grant: number) => `New accounts get ${grant} free questions.`, // ≤ 100
  // Shown on Sign Up and Log In when PRIVY_APP_ID isn't set on the server
  unavailable: 'Accounts aren’t available right now.',
  // Corner button with the questions left; it opens the Account drawer
  questionsLeft: (n: number) => (n === 1 ? '1 question' : `${n} questions`),
  questionsLoading: 'Account',
  accountButtonLabel: (summary: string) => `Account: ${summary}`, // Its accessible name
  // The Account drawer
  title: 'Account',
  close: 'Close',
  signedInAs: 'Signed in as',
  questionsHeading: 'Questions',
  noPlan: 'No plan',
  planLine: (planName: string, left: number, renews: string) =>
    `${planName}: ${left} left this month (renews ${renews})`,
  planPaused: (planName: string) =>
    `${planName}: paused until your card payment goes through. Extra questions still work.`,
  creditsLine: (n: number) => `Extra questions: ${n} (never expire)`,
  walletsHeading: 'Your wallets',
  walletsIntro: 'Made for you with your account. Used to pay for top-ups with crypto.',
  solanaWallet: 'Solana',
  evmWallet: 'Ethereum & Base',
  walletPending: 'Being created…',
  linkedHeading: 'Linked wallets',
  linkedIntro: 'Wallets you linked can also pay for top-ups.',
  noLinked: 'None yet.',
  linkWallet: 'Link a wallet',
  copy: 'Copy',
  copied: 'Copied',
  copyLabel: (what: string) => `Copy ${what} address`,
  logOut: 'Log Out',
  loadError: 'Couldn’t load your account. Try again in a moment.',
  retry: 'Try again',
} as const;

// Messages in GET /api/me's JSON errors (app/api/me/route.ts).
export const ME_ERROR_TEXT = {
  unauthorized: 'You’re not logged in, or your session has expired.',
  not_configured: 'Accounts aren’t set up on this server.',
  internal: 'Something went wrong loading your account.',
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
  progress: (spoken: number, total: number) => `${spoken} of ${total} sages have spoken.`,
  judging: 'The council’s words mix together in the Sauce…',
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
  // The heading at the top of the bubble (also its accessible name)
  title: (name: string) => `Sage of ${name}`,
} as const;

// What each sage says about itself in its speech bubble, keyed by oracle id (config/oracles.ts).
// Each sage personifies its AI model, so this is what that model is known for, and what makes
// it different from the rest of the council. Keep it plain and technically accurate.
// A sage missing here shows SAGE_INTRO_FALLBACK.
export const SAGE_INTRO_TEXT: Readonly<Record<string, string>> = {
  gemini:
    'I am the Sage of Gemini, made by Google. Gemini models are natively multimodal: they accept text, images, audio and video as input. They support very long context windows, of about a million tokens, and can ground their answers in Google Search results.',
  claude:
    'I am the Sage of Claude, made by Anthropic. Claude models are known for strong coding and tool use, long-form writing, and following detailed instructions closely. Anthropic trains them with a published set of principles (its "constitution") and focuses heavily on AI safety.',
  chatgpt:
    'I am the Sage of ChatGPT, made by OpenAI. ChatGPT is the most widely used AI chatbot, and its 2022 launch started the current wave of AI assistants. It runs on OpenAI’s GPT models and is a general-purpose assistant for writing, coding, analysis, image generation and voice.',
  grok: 'I am the Sage of Grok, made by xAI. Grok has access to real-time posts on X (formerly Twitter), so it can draw on current events and public discussion. It is designed to be less restrictive than most assistants, and answers in a more casual tone.',
  deepseek:
    'I am the Sage of DeepSeek, made by DeepSeek, an AI lab in Hangzhou, China. Its models match the performance of other leading models on many benchmarks at a fraction of the cost. They are open-weight, so anyone can download and run them, and are especially strong at math, coding and step-by-step reasoning.',
  perplexity:
    'I am the Sage of Perplexity, made by Perplexity AI. Perplexity is an AI search engine: before answering, it searches the web and cites the sources it used. Its answers reflect current information, and you can check them against the original sources.',
  copilot:
    'I am the Sage of Copilot, made by Microsoft. Copilot is built into Windows, Microsoft 365 apps (Word, Excel, Outlook and Teams) and the Edge browser. It is largely powered by OpenAI’s GPT models, hosted on Microsoft’s Azure cloud. In this council, it answers with a different GPT model than the Sage of ChatGPT.',
};
export const SAGE_INTRO_FALLBACK = (name: string) => `I am the Sage of ${name}.`;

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

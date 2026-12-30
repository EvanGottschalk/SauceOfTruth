// Account settings: Privy login (components/account/AccountProvider.tsx, lib/auth/privy.ts),
// the sign-up grant (lib/credits/) and the account API (app/api/me/route.ts).

// Credits every new account gets once, at sign-up (on top of the 1 question asked without an
// account). They never expire.
export const SIGNUP_GRANT_CREDITS = 3;

// Names of the .env values Privy needs. Both are read on the server only: the app ID is public
// and is passed to the browser by app/layout.tsx, so no NEXT_PUBLIC_ copy is needed.
export const PRIVY_ENV = {
  appId: 'PRIVY_APP_ID',
  appSecret: 'PRIVY_APP_SECRET',
} as const;

// How accounts are created and logged into. A wallet can't be used to create an account or log
// in (Plan 3, D13); wallets are linked afterwards, from the account menu. Each method must also be
// enabled in the Privy dashboard (User management → Authentication).
export const LOGIN_METHODS = ['email', 'google', 'sms'] as const;

// Every account gets an embedded Solana wallet and an embedded EVM wallet (one address, used on
// Ethereum and Base) when it's created. 'all-users' also creates them for existing users without
// them at their next login.
export const EMBEDDED_WALLETS = {
  ethereum: { createOnLogin: 'all-users' },
  solana: { createOnLogin: 'all-users' },
} as const;

// Wallets a logged-in user can link (used only to pay). Shown in this order in Privy's
// link-wallet modal. 'detected_*' adds any other installed browser-extension wallet.
export const LINKABLE_WALLETS = [
  'phantom',
  'metamask',
  'coinbase_wallet',
  'solflare',
  'detected_solana_wallets',
  'detected_ethereum_wallets',
  'wallet_connect',
] as const;
export const LINKABLE_WALLET_CHAINS = 'ethereum-and-solana' as const;

// Privy's login modal, styled to match the Temple (colors from THEME_COLORS in config/ui_config.ts;
// its text is ACCOUNT_TEXT.privy* in config/ui_text.ts).
export const PRIVY_APPEARANCE = {
  theme: 'stone', // Key of THEME_COLORS used as the modal background
  accentColor: 'torch', // Key of THEME_COLORS used for buttons
} as const;

// The Account drawer (components/account/AccountDrawer.tsx): how the renewal date is written
// (with SITE_LANG), and how long a copy button says "Copied".
export const RENEWAL_DATE_FORMAT: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
export const COPIED_FEEDBACK_MS = 1_500;

// GET /api/me. The request carries the Privy access token as `Authorization: Bearer <token>`.
// With `?refresh=1` the server also reloads the user's email, phone and wallets from Privy (sent
// after logging in and after linking a wallet); without it, only the database is read.
export const ME_ROUTE = '/api/me';
export const ME_REFRESH_PARAM = 'refresh';
export const AUTH_HEADER = 'authorization';
export const BEARER_PREFIX = 'Bearer ';

export const ME_ERROR_STATUS = {
  unauthorized: 401, // No access token, or one that is invalid or expired
  not_configured: 503, // PRIVY_APP_ID, PRIVY_APP_SECRET or DATABASE_URL is missing
  internal: 500,
} as const;
export type MeErrorCode = keyof typeof ME_ERROR_STATUS;

// Names of the structured server log lines GET /api/me writes when something fails.
export const ME_LOG_EVENTS = { failed: 'me_failed', refreshFailed: 'me_refresh_failed' } as const;

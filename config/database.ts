// Database settings and the fixed values stored in its columns. Consumed by lib/db/,
// lib/credits/ and drizzle.config.ts (server-side only). The database is Neon Postgres;
// see docs/dev_notes/Plans/3 - User Accounts & Payments.md.

// Env var holding the Neon connection string; see .env.example.
export const DATABASE_ENV = { url: 'DATABASE_URL' } as const;

// drizzle-kit reads the connection string from this file when run locally (`yarn db:migrate`).
export const LOCAL_ENV_FILE = '.env.local';

// Where the schema lives and where drizzle-kit writes SQL migrations (relative to the repo root).
export const DB_SCHEMA_PATH = './lib/db/schema.ts';
export const DB_MIGRATIONS_FOLDER = './drizzle';

// Connection pool. Serverless instances are frozen between requests, so idle connections are
// closed quickly rather than left open.
export const DB_POOL = {
  max: 5,
  idleTimeoutMillis: 5_000,
  connectionTimeoutMillis: 5_000,
} as const;

// ── Column values ────────────────────────────────────────────────────────────────────────────

// Stripe's subscription statuses, stored as Stripe sends them.
export const SUBSCRIPTION_STATUSES = [
  'incomplete',
  'incomplete_expired',
  'trialing',
  'active',
  'past_due',
  'canceled',
  'unpaid',
  'paused',
] as const;
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

// Plan questions can be used only in these statuses. A failed renewal (past_due) pauses them
// while Stripe retries; top-up credits still work.
export const USABLE_SUBSCRIPTION_STATUSES: readonly SubscriptionStatus[] = ['active', 'trialing'];

// Why a user's credit balance changed (one row per change in credit_ledger).
export const CREDIT_REASONS = ['signup_grant', 'topup', 'question', 'refund', 'admin'] as const;
export type CreditReason = (typeof CREDIT_REASONS)[number];

// Which allowance paid for a question.
export const QUESTION_PAID_WITH = ['anon_free', 'plan', 'credits'] as const;
export type QuestionPaidWith = (typeof QUESTION_PAID_WITH)[number];

// How a question ended. Empty while it's still running.
export const QUESTION_OUTCOMES = ['answered', 'no_quorum', 'error'] as const;

// Wallet families in the wallets table. 'ethereum' covers every EVM chain (one address on
// Ethereum and Base). EVM addresses are stored lowercase; Solana addresses are case-sensitive and
// stored as given.
export const WALLET_CHAIN_TYPES = ['solana', 'ethereum'] as const;
export type WalletChainType = (typeof WALLET_CHAIN_TYPES)[number];

export const PAYMENT_KINDS = ['subscription_invoice', 'topup'] as const;
export const PAYMENT_METHODS = ['card', 'crypto'] as const;
export const PAYMENT_STATUSES = ['pending', 'succeeded', 'failed', 'refunded'] as const;

// Money columns (Postgres numeric: precision = total digits, scale = digits after the point):
// per-question costs in US dollars, and the USD price of a token used for a crypto quote.
export const COST_USD_NUMERIC = { precision: 12, scale: 6 } as const;
export const TOKEN_PRICE_USD_NUMERIC = { precision: 20, scale: 8 } as const;
// Token amounts are stored in base units (lamports, wei, USDC's 6-decimal units) as whole
// numbers; 78 digits fits any 256-bit EVM amount.
export const BASE_UNITS_PRECISION = 78;

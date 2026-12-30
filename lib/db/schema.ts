// The database schema (Neon Postgres, through Drizzle). After changing it, run `yarn db:generate`
// to write a new SQL migration in drizzle/, then `yarn db:migrate` to apply it.
// Column values come from config/database.ts, config/pricing.ts and config/payments.ts.
import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import {
  BASE_UNITS_PRECISION,
  COST_USD_NUMERIC,
  CREDIT_REASONS,
  PAYMENT_KINDS,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  QUESTION_OUTCOMES,
  QUESTION_PAID_WITH,
  SUBSCRIPTION_STATUSES,
  TOKEN_PRICE_USD_NUMERIC,
  WALLET_CHAIN_TYPES,
} from '@config/database';
import { CRYPTO_CHAINS, CRYPTO_TOKENS } from '@config/payments';
import { PLAN_IDS } from '@config/pricing';

// ── Enums ────────────────────────────────────────────────────────────────────────────────────
export const planEnum = pgEnum('plan', PLAN_IDS);
export const subscriptionStatusEnum = pgEnum('subscription_status', SUBSCRIPTION_STATUSES);
export const creditReasonEnum = pgEnum('credit_reason', CREDIT_REASONS);
export const questionPaidWithEnum = pgEnum('question_paid_with', QUESTION_PAID_WITH);
export const questionOutcomeEnum = pgEnum('question_outcome', QUESTION_OUTCOMES);
export const paymentKindEnum = pgEnum('payment_kind', PAYMENT_KINDS);
export const paymentMethodEnum = pgEnum('payment_method', PAYMENT_METHODS);
export const paymentStatusEnum = pgEnum('payment_status', PAYMENT_STATUSES);
export const cryptoTokenEnum = pgEnum('crypto_token', CRYPTO_TOKENS);
export const cryptoChainEnum = pgEnum('crypto_chain', CRYPTO_CHAINS);
export const walletChainTypeEnum = pgEnum('wallet_chain_type', WALLET_CHAIN_TYPES);

const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());
const baseUnits = (name: string) => numeric(name, { precision: BASE_UNITS_PRECISION, scale: 0 });

// ── Tables ───────────────────────────────────────────────────────────────────────────────────

// One row per Privy account. `credits` = sign-up grant + top-ups (they never expire); every
// change to it is also a credit_ledger row, written in the same transaction.
export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    privyDid: text('privy_did').notNull().unique(),
    email: text('email'),
    phone: text('phone'),
    solanaAddress: text('solana_address'),
    evmAddress: text('evm_address'),
    stripeCustomerId: text('stripe_customer_id').unique(),
    credits: integer('credits').notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [check('users_credits_not_negative', sql`${t.credits} >= 0`)],
);

// Every wallet on a user's Privy account: the embedded Solana and EVM wallets made at sign-up
// (also copied to users.solana_address / evm_address) and any wallet the user linked. Kept in
// step with Privy by lib/accounts/ (GET /api/me?refresh=1). A crypto payment must come from one
// of the paying user's wallets (Plan 3, D11). An address belongs to one user at a time.
export const wallets = pgTable(
  'wallets',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    chainType: walletChainTypeEnum('chain_type').notNull(),
    address: text('address').notNull(),
    embedded: boolean('embedded').notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index('wallets_user_id_idx').on(t.userId),
    uniqueIndex('wallets_chain_type_address_unique').on(t.chainType, t.address),
  ],
);

// Stripe subscriptions. Each paid invoice starts a period and resets `questions_used`; unused
// plan questions don't roll over. `pending_plan` is a downgrade that starts at the next renewal.
export const subscriptions = pgTable(
  'subscriptions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    stripeSubscriptionId: text('stripe_subscription_id').notNull().unique(),
    plan: planEnum('plan').notNull(),
    status: subscriptionStatusEnum('status').notNull(),
    periodStart: timestamp('period_start', { withTimezone: true }).notNull(),
    periodEnd: timestamp('period_end', { withTimezone: true }).notNull(),
    questionsAllowed: integer('questions_allowed').notNull(),
    questionsUsed: integer('questions_used').notNull().default(0),
    cancelAtPeriodEnd: boolean('cancel_at_period_end').notNull().default(false),
    pendingPlan: planEnum('pending_plan'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index('subscriptions_user_id_idx').on(t.userId),
    check(
      'subscriptions_questions_used_in_range',
      sql`${t.questionsUsed} >= 0 AND ${t.questionsUsed} <= ${t.questionsAllowed}`,
    ),
    check('subscriptions_period_order', sql`${t.periodEnd} > ${t.periodStart}`),
  ],
);

// Every question asked. The text is stored (Plan 3, D16); the Privacy Policy must say so.
// `refunded_at` is set when a failed question's allowance is given back, at most once.
export const questions = pgTable(
  'questions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').references(() => users.id),
    anonHash: text('anon_hash'),
    question: text('question').notNull(),
    paidWith: questionPaidWithEnum('paid_with').notNull(),
    subscriptionId: uuid('subscription_id').references(() => subscriptions.id),
    outcome: questionOutcomeEnum('outcome'),
    costUsd: numeric('cost_usd', COST_USD_NUMERIC),
    refundedAt: timestamp('refunded_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    index('questions_user_id_created_at_idx').on(t.userId, t.createdAt),
    check('questions_has_asker', sql`${t.userId} IS NOT NULL OR ${t.anonHash} IS NOT NULL`),
    check(
      'questions_plan_has_subscription',
      sql`(${t.paidWith} = 'plan') = (${t.subscriptionId} IS NOT NULL)`,
    ),
  ],
);

// Crypto quotes: a locked USD price and token amount, valid until `expires_at`, used once.
export const cryptoQuotes = pgTable(
  'crypto_quotes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    topups: integer('topups').notNull(),
    token: cryptoTokenEnum('token').notNull(),
    chain: cryptoChainEnum('chain').notNull(),
    amountUsdCents: integer('amount_usd_cents').notNull(),
    amountBaseUnits: baseUnits('amount_base_units').notNull(),
    priceUsedUsd: numeric('price_used_usd', TOKEN_PRICE_USD_NUMERIC).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    index('crypto_quotes_user_id_idx').on(t.userId),
    check('crypto_quotes_topups_positive', sql`${t.topups} > 0`),
  ],
);

// Money received: Stripe invoices (subscriptions), Stripe Checkout sessions (card top-ups) and
// on-chain transactions (crypto top-ups). Each external id can be recorded only once.
export const payments = pgTable(
  'payments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    kind: paymentKindEnum('kind').notNull(),
    method: paymentMethodEnum('method').notNull(),
    token: cryptoTokenEnum('token'),
    chain: cryptoChainEnum('chain'),
    amountBaseUnits: baseUnits('amount_base_units'),
    amountUsdCents: integer('amount_usd_cents').notNull(),
    credits: integer('credits'),
    status: paymentStatusEnum('status').notNull(),
    stripeInvoiceId: text('stripe_invoice_id').unique(),
    stripeSessionId: text('stripe_session_id').unique(),
    txHash: text('tx_hash'),
    quoteId: uuid('quote_id').references(() => cryptoQuotes.id),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index('payments_user_id_idx').on(t.userId),
    // Ethereum and Base hashes share a format, so uniqueness is per chain.
    uniqueIndex('payments_chain_tx_hash_unique').on(t.chain, t.txHash),
    uniqueIndex('payments_quote_id_unique').on(t.quoteId),
    check(
      'payments_crypto_fields',
      sql`(${t.method} = 'crypto') = (${t.txHash} IS NOT NULL AND ${t.chain} IS NOT NULL AND ${t.token} IS NOT NULL)`,
    ),
  ],
);

// One row per change to users.credits, with the balance after it.
export const creditLedger = pgTable(
  'credit_ledger',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    delta: integer('delta').notNull(),
    reason: creditReasonEnum('reason').notNull(),
    balanceAfter: integer('balance_after').notNull(),
    paymentId: uuid('payment_id').references(() => payments.id),
    questionId: uuid('question_id').references(() => questions.id),
    createdAt: createdAt(),
  },
  (t) => [
    index('credit_ledger_user_id_created_at_idx').on(t.userId, t.createdAt),
    check('credit_ledger_delta_not_zero', sql`${t.delta} <> 0`),
    check('credit_ledger_balance_not_negative', sql`${t.balanceAfter} >= 0`),
    // The sign-up grant happens once per user.
    uniqueIndex('credit_ledger_one_signup_grant')
      .on(t.userId)
      .where(sql`${t.reason} = 'signup_grant'`),
    // A question is charged at most once and refunded at most once.
    uniqueIndex('credit_ledger_question_reason_unique')
      .on(t.questionId, t.reason)
      .where(sql`${t.questionId} IS NOT NULL`),
    // A payment grants credits at most once.
    uniqueIndex('credit_ledger_payment_unique')
      .on(t.paymentId)
      .where(sql`${t.paymentId} IS NOT NULL`),
  ],
);

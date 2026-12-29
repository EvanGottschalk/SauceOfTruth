# 9 - Accounts & Payments

**Status:** In progress. Phase 1 (database and question allowances) built on 2026-12-24. Phases 2–6 (Privy login, the allowance in `/api/ask`, card payments, crypto top-ups, launch readiness) are not built yet. Plan: `Plans/3 - User Accounts & Payments.md`. Prices: `Costs/Cost Estimates Explained.md`.

## What it is (when finished)
- Visitors get **1 free question** without an account. Creating an account (email, Google or SMS, through Privy) gives **3 more**.
- After that, users **subscribe** or buy **top-ups**:

  | Option | Price | Questions | Notes |
  |---|---|---|---|
  | Basic | $4.95 / month | 90 / month | Card. Unused questions don't roll over. |
  | Premium | $9.95 / month | 200 / month | Card. No rollover. |
  | Premium Plus | $29.95 / month | 777 / month | Card. No rollover. |
  | Top-up | $4.95 | 50 | Card or crypto (SOL, ETH, USDC on Solana, Ethereum or Base). Never expire. |

- A question that fails (the council is silent, or an internal error) is given back.

## Why
LLM answers cost about $0.03 per question. Accounts and payments let the app keep a free taste while covering its costs. Crypto top-ups serve the crypto-native users the app is built for.

## Built So Far (Phase 1, 2026-12-24)
Nothing is visible to users yet. Phase 1 is the storage and the rules the later phases use.

### The two buckets
A signed-in user's questions come from two places:
- **Plan questions:** on the subscription row. Each paid invoice starts a billing period with the plan's full amount and none used. Unused ones are dropped at renewal.
- **Credits:** the sign-up grant (3) and top-ups (50 each). They never expire. Every change is a row in `credit_ledger`, with the balance after it.

**Plan questions are used first**, because they expire. Plan questions only count while the subscription is `active` or `trialing` and its period covers now; a failed renewal (`past_due`) pauses them, and credits still work.

### Rules (`lib/credits/index.ts`)
| Function | Does |
|---|---|
| `getBalance(db, userId, now?)` | Credits, the current plan (questions left this period, period end, whether it's usable) and the total the user can ask now. |
| `takeQuestion(db, { userId, question, now? })` | Takes one question (plan first, then credits) and records the question with its text. With nothing left, returns `no_questions` and records nothing. |
| `giveBackQuestion(db, questionId, now?)` | Gives a failed question back to the bucket that paid for it, **once**. A plan question isn't given back if its billing period has already ended. Anonymous questions aren't handled here. |
| `grantCredits(db, { userId, amount, reason, paymentId? })` | Adds credits (`topup` or `admin`). With a `paymentId`, a payment can grant only once, so a retried webhook or a repeated confirm is safe. |
| `grantSignupCredits(db, userId)` | The 3-credit sign-up grant (`SIGNUP_GRANT_CREDITS`), once per user. |
| `startPlanPeriod(db, { userId, stripeSubscriptionId, plan, status, periodStart, periodEnd, cancelAtPeriodEnd? })` | Creates or renews a subscription's period. Called again for the same period (a retried invoice webhook), it only updates the status and **doesn't** reset the questions used. A renewal applies the plan Stripe reports and clears any pending downgrade. |
| `changePlan(db, { stripeSubscriptionId, newPlan })` | **Upgrade:** now; this period's questions go up by the difference between the plans (Basic → Premium adds 110). **Downgrade:** saved as `pending_plan` and applied at renewal. Choosing the current plan again cancels a pending downgrade. Calling it twice is harmless. |

**Safety with requests at once:** every function runs in one transaction and first locks the user's row (or the subscription's) with `SELECT … FOR UPDATE`. Two questions sent at the same moment with one question left can't both get it. Two refunds of the same question can't both succeed. The database backs this up with constraints (below).

### Database (`lib/db/`)
- **Neon Postgres** through **Drizzle ORM** and Neon's serverless driver (`lib/db/client.ts`, `getDb()`: one pool per server instance, settings in `DB_POOL`). Functions take a `Db` (any Drizzle Postgres database or transaction with our schema), so tests pass an in-memory one.
- **Schema:** `lib/db/schema.ts`. **Migrations:** `drizzle/` (first one: `0000_init.sql`).

| Table | Holds |
|---|---|
| `users` | Privy id (`privy_did`), email, phone, embedded wallet addresses, Stripe customer id, `credits` |
| `subscriptions` | Stripe subscription id, plan, Stripe status, current period, `questions_allowed` / `questions_used`, `cancel_at_period_end`, `pending_plan` |
| `questions` | Who asked (user or anonymous hash), the question text, which bucket paid (`anon_free` / `plan` / `credits`), outcome, cost, `refunded_at` |
| `credit_ledger` | Every change to `users.credits`: delta, reason (`signup_grant` / `topup` / `question` / `refund` / `admin`), balance after, the payment or question it belongs to |
| `payments` | Stripe invoices, Stripe Checkout sessions and on-chain transactions, with USD amount (cents) and token amount (base units) |
| `crypto_quotes` | Locked price and token amount for a crypto top-up, valid until `expires_at`, used once |

**Constraints the database enforces:**
- `users.credits` and every ledger `balance_after` are ≥ 0.
- `questions_used` stays between 0 and `questions_allowed`, and a period's end is after its start.
- One sign-up grant per user. A question is charged at most once and refunded at most once. A payment grants credits at most once.
- Each Stripe invoice, Checkout session and crypto quote is recorded once. A transaction hash is recorded once **per chain** (Ethereum and Base hashes share a format).
- A plan-paid question always names its subscription. Every question has an asker (user or anonymous hash).
- Money is stored without floating point: prices in cents, token amounts in base units (lamports, wei, USDC's 6-decimal units), per-question cost and token prices as fixed-point `numeric`.

### Config
- `config/database.ts`: the `DATABASE_URL` env name, pool settings, migration paths, and the fixed column values (subscription statuses, credit reasons, payment kinds…). `USABLE_SUBSCRIPTION_STATUSES` decides when plan questions count.
- `config/pricing.ts`: the three plans (`PLANS`, prices in cents, questions per month, Stripe price env names), `TOP_UP`, the crypto quote lifetime.
- `config/accounts.ts`: `SIGNUP_GRANT_CREDITS`.
- `config/payments.ts`: accepted tokens and chains, and the mainnet treasury addresses.

### Commands
| Command | Does |
|---|---|
| `yarn db:generate` | After a schema change: writes a new SQL migration in `drizzle/`. |
| `yarn db:migrate` | Applies migrations to the database in `DATABASE_URL` (read from `.env.local` locally). |
| `yarn db:studio` | Opens Drizzle Studio to browse the database. |

### Tests
`tests/unit/credits/credits.test.ts` (20 tests) runs against **PGlite**, a full Postgres in memory, with the real migration applied (`tests/helpers/testDb.ts`). So the migration SQL, constraints and row locks are tested, not mocked. It covers: the sign-up grant once; spending credits and the ledger; refusing with nothing left; plan before credits; falling back to credits when the plan is used up; `past_due` and expired periods; two requests at once with one question left; giving back to each bucket once; no give-back after a period ends; payment grants once; bad amounts; retried invoices; renewals; upgrades; downgrades and cancelling them; and the database refusing negative credits and a reused transaction hash.

PGlite has one connection, so "two at once" runs one transaction after the other. In Neon, the row lock does the same job.

## Not Built Yet
Privy login and `/api/me` (Phase 2), the allowance in `/api/ask` with the paywall (Phase 3), Stripe subscriptions and card top-ups (Phase 4), crypto top-ups (Phase 5), legal pages and launch (Phase 6). See the plan.

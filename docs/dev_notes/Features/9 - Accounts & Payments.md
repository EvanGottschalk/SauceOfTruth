# 9 - Accounts & Payments

**Status:** In progress. Phase 1 (database and question allowances) built on 2026-12-24. Phase 2 (Privy login, `GET /api/me`, the account UI) built on 2026-12-29. Phases 3–6 (the allowance in `/api/ask`, card payments, crypto top-ups, launch readiness) are not built yet. Plan: `Plans/3 - User Accounts & Payments.md`. Prices: `Costs/Cost Estimates Explained.md`.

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

## Built So Far (Phase 2, 2026-12-29): Privy Login
Users can create an account and log in. Questions aren't limited yet (Phase 3), so the questions count shown is informational until then.

### What users see
- **Logged out:** Sign Up and Log In in the top-right corner both open **Privy's modal** (it handles sign-up and log-in in one flow) with **email**, **Google** and **SMS**. A wallet can't be used to create an account or log in. The modal uses the Temple's colors and says new accounts get 3 free questions. The buttons are disabled until Privy has loaded; without `PRIVY_APP_ID` on the server they stay disabled, with "Accounts aren't available right now" as hover text.
- **At sign-up:** Privy creates an **embedded Solana wallet** and an **embedded EVM wallet** (one address for Ethereum and Base) for every account. The first account load gives the **3-credit sign-up grant**.
- **Logged in:** the corner shows one pill with the **questions the user can ask now** (e.g. "3 questions"), which opens the **Account drawer**, and Past Prophecies beneath it. The drawer shows:
  - who's signed in (email, or phone for SMS accounts);
  - questions: the plan line (name, left this month, renewal date, or "paused" after a failed card payment), or "No plan", and the extra questions (credits);
  - **Your wallets:** the embedded Solana and EVM addresses with Copy buttons ("Being created…" in the moment before Privy makes them);
  - **Linked wallets** and **Link a wallet**, which opens Privy's link-wallet modal (Phantom, MetaMask, Coinbase Wallet, Solflare, other detected wallets, WalletConnect). Linked wallets will be used only to pay for crypto top-ups;
  - **Log Out**.
- Plans, Manage subscription and Fund wallet come with Phases 4–5.

### How it works
- **Browser:** `components/account/AccountProvider.tsx` wraps the app (in `app/layout.tsx`). It sets up `PrivyProvider` (login methods, embedded wallets, link-wallet list and Solana wallet connectors, appearance; all from `config/accounts.ts`) and provides the account state that `useAccount()` (`hooks/useAccount.ts`) returns: `available`, `ready`, `loggedIn`, `me`, `meError`, `logIn`, `logOut`, `linkWallet`, `refresh`.
- **The app ID** is read on the server by `app/layout.tsx` (`PRIVY_APP_ID`) and passed to the provider, so no `NEXT_PUBLIC_PRIVY_APP_ID` is needed (the plan had listed one).
- **Loading the account:** after login, the provider calls `GET /api/me?refresh=1` with the Privy access token. It calls again whenever the Privy user's logins or wallets change (the embedded wallets appearing just after sign-up, linking or unlinking a wallet), so the database stays in step. `refresh()` reloads without `?refresh` (for Phase 3, after each question). An answer is kept only for the login it was fetched for.
- **`GET /api/me`** (`app/api/me/route.ts`):
  1. reads `Authorization: Bearer <token>` and verifies it locally against Privy's public keys (`lib/auth/privy.ts`, `@privy-io/node`): no API call;
  2. finds the user by Privy id. If they're new, or `?refresh=1` was sent, it reads their profile from Privy's API (needs `PRIVY_APP_SECRET`) and saves it (`syncUser` in `lib/accounts/index.ts`): email (or the Google account's email), phone, embedded wallet addresses, every wallet, and the sign-up grant (once ever), in one transaction;
  3. returns the account (`MeResponse` in `lib/accounts/contract.ts`): profile, embedded and linked wallets, credits, the current plan, and the total the user can ask now.
  - Errors are JSON: `unauthorized` (401: no token, or invalid/expired), `not_configured` (503: missing Privy keys or `DATABASE_URL`), `internal` (500). Responses are `Cache-Control: private, no-store`.
  - If Privy's API is down during a refresh, a known user is still answered from the database (and the failure logged); a new user gets `internal`.
- **The `wallets` table** (migration `0001_wallets.sql`): one row per wallet on a user's Privy account, embedded or linked, with `chain_type` (`solana` | `ethereum`; `ethereum` covers Ethereum and Base). Unlinked wallets are removed on the next refresh. An address belongs to one user at a time (unique on chain type + address); if Privy moves a wallet to another account, the row moves too. EVM addresses are stored lowercase; Solana addresses as given (they're case-sensitive). Phase 5 checks a crypto payment's sender against this table.
- **CSP** (`config/security.ts`, `PRIVY_CSP`): allows Privy's API and iframe (`auth.privy.io`), Privy's RPC hosts, the WalletConnect and Coinbase Wallet relays, WalletConnect's verify iframes and wallet list, and Cloudflare Turnstile (Privy's bot check), from Privy's CSP guide. Images may come from any `https:` host (wallet icons in Privy's modal).

### Packages
`@privy-io/react-auth` 3.54 (browser) and `@privy-io/node` 0.43 (server; Privy has deprecated `@privy-io/server-auth`). Privy's optional peers are installed because its bundle imports them: `@solana/kit`, `@solana-program/memo`, `@solana-program/system`, `@solana-program/token` (also needed for Phase 5), and `@stripe/stripe-js` 1.x (imported by Privy's card on-ramp screen; the build fails without it).

### Privy dashboard settings (yours)
- Logins: **Email**, **Google**, **SMS** on; wallet login off.
- Embedded wallets: **Ethereum** and **Solana** on.
- **Allowed origins:** every domain the site runs on. Localhost already works (the login modal opened in the e2e run).
- Check whether SMS codes carry a per-message cost (D13).

### Tests
- `tests/unit/accounts/accounts.test.ts` (12 tests, PGlite with the real migrations; Privy replaced by fakes): reading a Privy user (email, Google email, phone, embedded vs linked wallets, lowercase EVM, the first embedded wallet as the main one); the bearer header; creating a user with the grant once; adding, removing and moving wallets; the account summary; and `GET /api/me` (401 without a valid token, 503 without keys or database, creating a user on first call, no Privy call without `?refresh`, answering a known user when Privy is down).
- `tests/unit/hardening.test.ts`: the CSP allows Privy.
- `tests/e2e/temple.spec.ts`: Sign Up and Log In open Privy's modal on desktop and mobile (or are disabled without `PRIVY_APP_ID`).

## Built So Far (Phase 1, 2026-12-24)
Phase 1 is the storage and the rules the later phases use.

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
| `wallets` | (Phase 2) Every embedded and linked wallet: user, chain type, address, embedded or not |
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
The allowance in `/api/ask` with the paywall (Phase 3), Stripe subscriptions and card top-ups (Phase 4), crypto top-ups (Phase 5), legal pages and launch (Phase 6). See the plan.

# 3 - User Accounts & Payments

**Status:** Planned on 2026-12-23 (subscription plans added the same day). **Phase 1 built on 2026-12-24** (see `Features/9 - Accounts & Payments.md`); not yet applied to a Neon database (needs `DATABASE_URL`). **Phase 2 built on 2026-12-29** (Privy login, `GET /api/me`, the Account drawer). Phases 3–6 not started. Source: `User Accounts.md`. Costs and prices: `Costs/Cost Estimates.xlsx` and `Costs/Cost Estimates Explained.md`.

## Goals
1. **Free questions, then pay.**
   - With no account: **1** free question. The 2nd attempt asks the visitor to create an account.
   - With an account: **3** more free questions. After that, the user subscribes or buys a top-up.
2. **Accounts through Privy**, created with email, Google or SMS. Every account gets a Solana wallet and an EVM wallet (one address, used on both Ethereum and Base). After creating an account, users can also connect their own wallets.
3. **Our own database** for users, balances, subscriptions, payments and questions (Privy only handles login and wallets).
4. **Subscriptions** (card, monthly, no rollover):

   | Plan | Price | Questions |
   |---|---|---|
   | Basic | $4.95 / month | 90 / month |
   | Premium | $9.95 / month | 200 / month |
   | Premium Plus | $29.95 / month | 777 / month |

5. **Top-ups:** 50 questions for $4.95. They **roll over** (never expire). Pay by **card**, or by **crypto**: **SOL** (Solana), **ETH** (Ethereum or Base) or **USDC** (Solana, Ethereum or Base).
6. **Prices checked against the cost model** (margins below).

## Decisions
| # | Question | Decision |
|---|---|---|
| D1 | What stores account data? | **Neon Postgres** (serverless, through the Vercel Marketplace) with **Drizzle ORM** and SQL migrations. Neon scales to zero, so it costs little at low traffic, and it is plain Postgres if we move later. Supabase would also work (~$25/mo), but its auth and storage would overlap with Privy. Upstash Redis stays for rate limits. |
| D2 | What do users pay? | The three plans and the top-up in Goals 4–5. All prices, question counts and names live in `config/pricing.ts`. |
| D3 | How do subscriptions work? | **Stripe Billing**, card only. Each paid invoice (the first one and every renewal) sets the plan's questions for that billing period. Unused plan questions **don't roll over**. Users change plan, update their card or cancel in **Stripe's Customer Portal**. |
| D4 | Plan changes and cancellation? | **Upgrade:** takes effect immediately; Stripe charges the prorated difference; the questions left this period go up by the difference between the two plans (e.g. Basic → Premium adds 110). **Downgrade:** at the next renewal. **Cancel:** the plan stays until the end of the paid period. **Failed renewal:** the plan's questions pause while Stripe retries; top-up questions still work. |
| D5 | Can top-ups be bought without a subscription? | **Yes**, by any account (confirmed 2026-12-24). It is the pay-as-you-go option, and the only option for crypto users (wallets can't be charged monthly). |
| D6 | How are balances kept? | Two buckets. **Plan questions**: on the subscription row, reset every period. **Credits**: the 3-question sign-up grant and top-ups, which never expire, kept with a **credit ledger** (every grant, top-up, question and refund is a row; the balance on the user row changes in the same transaction). **Plan questions are used first**, because they expire; credits are used after. |
| D7 | What if a question fails? | One question is **taken before** the council runs (one atomic `UPDATE … WHERE left > 0`, from the right bucket). If the question ends in `no_quorum` or `internal`, it is **given back** to the same bucket. Users never pay for a silent council. |
| D8 | How is the "1 free question without an account" enforced? | A signed, HttpOnly **anonymous cookie**, plus the hashed IP in Upstash (at most **3** anonymous questions per IP per day, so shared networks still work). Clearing cookies and switching networks can get around it. A **daily cap on free questions** limits what that can cost. |
| D9 | Daily limits? | The global daily cap splits in two: a **free-question cap** (anonymous questions and sign-up credits) and a much higher **safety cap** for paid questions. Every account also gets a **per-account daily safety limit** of **100 questions a day on every plan** (confirmed 2026-12-24) against scripted use; it matters most for Premium Plus, which only breaks even at full use if a question costs ≤ ~$0.037. All of it lives in `config/limits.ts`. |
| D10 | How are crypto top-ups taken? | **Directly, on-chain, to our own treasury addresses, verified by our server.** No processor, so no fee, and SOL and ETH work (Stripe's crypto option takes 1.5% and supports only stablecoins; MoonPay Commerce takes 1–2%). The server only needs the treasury's **public** addresses, kept in `TREASURY_ADDRESSES` in `config/payments.ts` (added 2026-12-24): one each for Ethereum Mainnet, Base Mainnet (both `0x249a…aD3C`) and Solana Mainnet (`A6H5…Hfd3`). No private key is ever on the server. |
| D11 | How is a crypto payment matched to a user? | The user asks for a **quote** (number of top-ups, token, chain). It locks a USD price and a token amount for **10 minutes**. They pay from their Privy wallet or a connected wallet, and the app sends us the transaction hash. The server checks that the transaction is confirmed, was sent to our treasury, has the right token and at least the quoted amount, came from one of **the user's own linked wallets**, and is newer than the quote. Each transaction hash can be used once (unique in the database). |
| D12 | Where do SOL and ETH prices come from? | **Pyth** (Hermes price API, free), with CoinGecko as a backup. USDC counts as $1. If both price sources fail, SOL/ETH quotes are paused; USDC still works. |
| D13 | Which login methods? | **Email** (one-time code), **Google** and **SMS** (one-time code by text). **A wallet can't be used to create an account or log in** (decided 2026-12-24). Every account gets embedded Solana and Ethereum wallets at sign-up (`createOnLogin: 'all-users'`). Afterwards, users can **link their own wallets** (Phantom, MetaMask, Coinbase Wallet and others through WalletConnect) from the account menu, with Privy's link-wallet flow. Linked wallets are used only to pay. Other login methods are a config change later. Check in the Privy dashboard whether SMS codes carry a per-message cost. |
| D14 | How do users get crypto into a new embedded wallet? | Through Privy's **funding** flow (buy with a card through an on-ramp, or transfer from an exchange). Users who already hold crypto can **link their own wallet** and pay from it. |
| D15 | A $SAUCE token? | **Not now.** See below. Credits stay **off-chain, non-transferable, with no cash value**. On the future features list as "on hold". |
| D16 | Questions in the database? | **Yes, including the question text** (decided 2026-12-24). Each question gets a row (user, text, which bucket paid for it, cost, outcome). The ledger needs it, and it is the groundwork for cross-device history and shareable links. The Privacy Policy must say that questions are stored. **Syncing Past Prophecies across devices** is the last, optional step of this plan. |
| D17 | Which networks during development? | **Solana devnet, Ethereum Sepolia and Base Sepolia**, and **Stripe test mode**. Mainnet only in production. The network set is chosen in `config/payments.ts` from an env flag. |
| D18 | Privy's cost? | **Proceed with Privy** (decided 2026-12-24). You'll talk to Privy separately about startup or volume pricing above 10K MAU. |
| D19 | Business entity and sales tax? | **No entity yet** (2026-12-24). Everything is built and tested in **Stripe test mode**. Going live with Stripe waits on the entity, and the Stripe Tax decision (0.5% per transaction) is made then. Crypto top-ups don't depend on Stripe and **go live on mainnet as soon as they're built** (decided 2026-12-24). |
| D20 | A cheaper Sauce model? | **Not in this plan** (decided 2026-12-24). The Sauce stays on Opus; comparing a cheaper judge gets its own plan after accounts ship (on the future features list). |

## Feedback on the $SAUCE Token Idea
The instinct is right: a token would make "1 token = 1 question" feel native for crypto users. I recommend against it for this update:

1. **Legal risk is the biggest cost.** A token you sell, that people can trade, and that the app's success could make worth more, looks a lot like a security to the SEC. Selling it can also bring money-transmitter rules. Off-chain credits with no cash value avoid almost all of that. *(This is not legal advice; talk to a crypto lawyer before any token.)*
2. **Price volatility breaks the "1 token = 1 question" promise.** Our cost is fixed in dollars (~$0.03). If $SAUCE rises 10×, questions get very expensive for users; if it falls 90%, we lose money on every question. Fixing that needs a dynamic rate, and then the token is just a worse dollar.
3. **More to build and secure:** token contracts on Solana and on EVM, liquidity, listings, a treasury and audits. That's more than all of the plan below.
4. **Users still need SOL/ETH/USDC first** to buy $SAUCE, so it adds a step instead of removing one.

**What gets most of the benefit with none of the risk:** credits work like tokens inside the app, with crypto as a first-class way to pay. If you want something on-chain later, two lighter options are (a) on-chain receipts or verdict records (already on the future list), or (b) a **non-transferable** points/rewards program. Either can come after there's real usage.

## Pricing Summary (from the Cost Model)
- **Cost per question:** ~$0.03 (LLMs; the Sauce on Opus is the largest part) + ~$0.0005 hosting.
- **Margins:**

  | Option | Typical use* | Full use |
  |---|---|---|
  | Basic | 68% | 35% |
  | Premium | 72% | 32% |
  | Premium Plus | 72% | **16%** |
  | Top-up (card / crypto) | 60% / 69% | same |

  \* Typical use assumes subscribers use 40% / 35% / 30% of their plan's questions.
- **Base scenario:** profitable from Year 1 (about +$8K, +$46K, +$141K in Years 1–3). The lifetime margin per subscriber is ~$39 after free questions, and still ~$13 if every subscriber uses every question. **Low** loses ~$1–2K a year. These rest on guessed usage, especially **subscriber retention** (85%/month in Base); check it first once there is data.
- **Free tier and Privy** remain the largest costs besides the LLMs. The plan keeps 1 + 3 free questions as specified.

## Data Model (Neon Postgres)
| Table | Key columns |
|---|---|
| `users` | `id`, `privy_did` (unique), `email`, `phone`, `solana_address`, `evm_address`, `stripe_customer_id?` (unique), `credits` (≥ 0; sign-up grant + top-ups), `created_at` |
| `wallets` | (added in Phase 2) `id`, `user_id`, `chain_type` (`solana` \| `ethereum`), `address` (unique per chain type; EVM lowercase), `embedded`. Every embedded and linked wallet; D11's "the user's own linked wallets" check reads it. |
| `subscriptions` | `id`, `user_id`, `stripe_subscription_id` (unique), `plan` (`basic` \| `premium` \| `premium_plus`), `status`, `period_start`, `period_end`, `questions_allowed`, `questions_used`, `cancel_at_period_end`, `pending_plan?` (downgrade at renewal) |
| `credit_ledger` | `id`, `user_id`, `delta` (+/–), `reason` (`signup_grant` \| `topup` \| `question` \| `refund` \| `admin`), `balance_after`, `payment_id?`, `question_id?`, `created_at` |
| `questions` | `id`, `user_id?`, `anon_hash?`, `question`, `paid_with` (`anon_free` \| `plan` \| `credits`), `subscription_id?`, `outcome` (`answered` \| `no_quorum` \| `error`), `cost_usd`, `refunded_at?`, `created_at` |
| `payments` | `id`, `user_id`, `kind` (`subscription_invoice` \| `topup`), `method` (`card` \| `crypto`), `token?`, `chain?`, `amount_base_units?`, `amount_usd_cents`, `credits?`, `status`, `stripe_invoice_id?` / `stripe_session_id?` / `tx_hash?` (each unique), `quote_id?`, `created_at` |
| `crypto_quotes` | `id`, `user_id`, `topups`, `token`, `chain`, `amount_usd_cents`, `amount_base_units`, `price_used_usd`, `expires_at`, `used_at?` |

Built in Phase 1 (`lib/db/schema.ts`, migration `drizzle/0000_init.sql`). Token amounts are whole numbers in base units (lamports, wei, USDC's 6-decimal units); USD amounts are cents.

## API
| Route | Does |
|---|---|
| `POST /api/ask` (changed) | Works out who is asking: a Privy access token (verified on the server) or the anonymous cookie. Checks the daily limits, takes one question from the right bucket (D6–D7), runs the council, gives it back on failure. New JSON errors before the stream: **`signup_required`** (anonymous allowance used), **`payment_required`** (no plan questions or credits left) and **`daily_limit`** (per-account safety limit). |
| `GET /api/me` | Profile, wallet addresses, plan (name, questions left, renewal date) and credits. Creates the user row and the 3-credit grant on first call. With `?refresh=1` (sent after login and whenever the user's Privy logins or wallets change) it re-reads the profile and wallets from Privy; otherwise it reads only the database. *(Built in Phase 2.)* |
| `POST /api/payments/card/checkout` | Creates a Stripe Checkout Session for a **plan** (subscription mode) or **top-ups** (payment mode, with a quantity); returns its URL. |
| `POST /api/payments/card/portal` | Opens Stripe's Customer Portal (change plan, update card, cancel). |
| `POST /api/payments/card/webhook` | Stripe webhook (signature-checked; skips the same-origin guard). Each event is handled **once** (unique Stripe ids): `checkout.session.completed` (top-ups → credits), `invoice.paid` (start or renew the plan period), `customer.subscription.updated` (upgrades, downgrades, cancel at period end), `customer.subscription.deleted`, `invoice.payment_failed` (pause plan questions). |
| `POST /api/payments/crypto/quote` | Returns a quote for N top-ups (D11–D12). |
| `POST /api/payments/crypto/confirm` | Takes `{ quoteId, txHash }`, verifies (D11) and grants the credits. If the transaction isn't final yet, it answers `pending` and the client asks again. |

## UI
- **Header:** when logged out, Sign Up / Log In open Privy's modal (replacing `AccountNotice`'s "coming soon"). When logged in: **questions left** (plan questions this period + top-up credits, e.g. "143 this month · 50 extra"), a **Plans** button, and an account menu (email or phone, plan and renewal date, Manage subscription → Stripe portal, embedded wallet addresses with copy buttons, fund wallet, **Link a wallet** / linked wallets, log out).
- **Paywall:**
  - Anonymous, after the free question: "Create a free account to get 3 more questions" → Privy sign-up. The typed question is kept and asked right after sign-up.
  - Out of questions: "You've used your questions" → **Plans**. A subscriber who runs out mid-period sees the top-up first, with the next renewal date.
- **Plans drawer:**
  - **Subscriptions:** three plan cards (price, questions per month, "unused questions don't roll over") → Stripe Checkout. A current subscriber sees their plan marked, and upgrade/downgrade goes through the portal.
  - **Top-up:** 50 questions for $4.95, "never expire", with a quantity picker. **Card** → Stripe Checkout. **Crypto** → pick token and chain → exact amount and 10-minute countdown → **Pay** (signs with the Privy or connected wallet) → "Confirming…" → done. Includes a "Paste a transaction hash" fallback if the page was closed mid-payment.
- All copy goes in `config/ui_text.ts`, written plainly (no roleplay wording in payment or account text).

## Config & Env
- **New config:**
  - `config/pricing.ts`: the three plans (id, name, price, questions per month, Stripe price id env names), top-up (price, questions, max per purchase), quote lifetime;
  - `config/payments.ts` (created 2026-12-24 with `TREASURY_ADDRESSES`): to that, add chains, testnet treasury addresses, token mint/contract addresses per network, confirmations required per chain, price-feed ids and URLs;
  - `config/accounts.ts`: login methods (email, Google, SMS), embedded-wallet settings, linkable wallet types, sign-up grant, anonymous allowance, cookie name and lifetime.
- **Changed config:**
  - `config/limits.ts`: free and paid daily caps, the per-account daily limit, the anonymous per-IP limit;
  - `config/api.ts`: new routes and error codes;
  - `config/security.ts`: the CSP must allow Privy (`auth.privy.io`, its iframe), WalletConnect, Stripe Checkout and portal redirects, the RPC hosts and the price feeds.
- **New `.env` values** (each gets a placeholder and explanation in `.env.example`):
  - ~~`NEXT_PUBLIC_PRIVY_APP_ID`~~: not needed (Phase 2). `app/layout.tsx` reads `PRIVY_APP_ID` on the server and passes it to the browser. You already have `PRIVY_APP_ID` and `PRIVY_APP_SECRET`.
  - `DATABASE_URL`: Neon.
  - `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`.
  - `STRIPE_PRICE_BASIC`, `STRIPE_PRICE_PREMIUM`, `STRIPE_PRICE_PREMIUM_PLUS`, `STRIPE_PRICE_TOPUP`: the Stripe price ids. They differ between test mode and live mode.
  - `SOLANA_RPC_URL` (Helius), `ETHEREUM_RPC_URL`, `BASE_RPC_URL` (Alchemy).
  - `ANON_COOKIE_SECRET`: signs the anonymous cookie.
  - `PAYMENTS_NETWORK`: `testnet` or `mainnet`.

## Steps

### Phase 1: Database
1. Add Neon (Vercel Marketplace) and Drizzle; schema for the six tables; first migration; `lib/db/` client.
2. `lib/credits/`: take one (plan first, then credits), give back, grant, period reset and upgrade top-up, all in transactions, unit-tested (including two questions at once with 1 question left, and a refund to the right bucket).

### Phase 2: Privy Login *(built 2026-12-29; see `Features/9`)*
3. `PrivyProvider` in a client wrapper in `app/layout.tsx`; login methods (email, Google, SMS) and embedded wallets for all users from `config/accounts.ts`. Enable the same methods in the Privy dashboard.
4. Server: verify the Privy access token (`lib/auth/privy.ts`); `GET /api/me` creates the user and the 3-credit grant once, and keeps the user's linked wallet addresses up to date.
5. Header: Sign Up / Log In open Privy; logged-in state with questions left and account menu, including **Link a wallet**. Remove `AccountNotice`.
6. CSP update; check login on desktop and mobile.

### Phase 3: The Allowance
7. Anonymous cookie + per-IP limit; `signup_required`.
8. `/api/ask` takes and gives back questions; `payment_required` and `daily_limit`; question rows; split daily caps.
9. Paywall modals; the question typed before sign-up is asked right after it.

### Phase 4: Card Payments (Subscriptions and Top-Ups)
10. Create the four Stripe products/prices in test mode; `config/pricing.ts`.
11. Checkout route (subscription and payment modes), Customer Portal route, and the webhook with every event in the API table, idempotent.
12. Plans drawer: plan cards, card top-up, return-from-Checkout state, Manage subscription. Test with the Stripe CLI: subscribe, renew (test clocks), upgrade, downgrade, cancel, failed renewal, top-up.

### Phase 5: Crypto Top-Ups
13. Price feed (Pyth + CoinGecko backup) and quotes.
14. Verification in `lib/payments/verify/`: `solana.ts` (SOL and SPL USDC transfers, `finalized` commitment) and `evm.ts` (native ETH and USDC `Transfer` logs on Ethereum and Base, with confirmations from config). Unit tests on recorded transaction fixtures, including wrong recipient, too little, wrong sender, reused hash and expired quote.
15. Plans drawer, crypto top-up: pay with the Privy wallet or a connected wallet, confirm polling, paste-a-hash fallback. Test end to end on devnet and the Sepolias.

### Phase 6: Launch Readiness
16. **Terms of Service, Privacy Policy, and subscription and refund terms.** Stripe requires them, and we now store emails, phone numbers, questions and payments, and renew automatically. The text is yours (or a lawyer's); the pages and links are mine.
17. **Going live with Stripe** (waits on the business entity, D19): live-mode products and prices, live webhook, the Stripe Tax decision.
18. Docs: `Features/9 - Accounts & Payments.md`, Software and UI Architecture, Full Description, `.env.example`, future features list.
19. Tests: unit (buckets, quotes, verification, allowance) and e2e (anonymous → paywall → sign-up with a Privy test account → 3 questions → paywall → Stripe test subscription → top-up).
20. *(Optional)* **Past Prophecies synced** across devices for logged-in users, from the `questions` table.

## Open Questions for You
_None right now._ Phase 1 needs a Neon `DATABASE_URL` (create it through the Vercel Marketplace).

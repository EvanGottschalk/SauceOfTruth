# Cost Estimates Explained

This explains `Cost Estimates.xlsx` (same folder) and the prices it models. Written 2026-12-23 for `Plans/3 - User Accounts & Payments.md`; updated the same day for the subscription plans.

**Short version:** a question costs us about **$0.03**. Revenue comes from three **monthly subscriptions** (no rollover) and **50-question top-ups** (they roll over; card or crypto). In the Base scenario the app is profitable from Year 1: about +$8K, +$46K and +$141K in Years 1–3. Every plan still makes money if subscribers use every question. Premium Plus has the thinnest margin at full use (16%). The free tier and Privy's fees are still the largest costs besides the LLMs. **The usage numbers are guesses**, so treat the results as a sense of scale, not a forecast.

## How the Workbook Is Laid Out

| Sheet | What it holds |
|---|---|
| **Yearly** | Totals for Years 1–3, plus a chart of monthly revenue vs. total cost. Start here. |
| **Assumptions** | Every input. **B4 picks the scenario** (Low / Base / High) and every other sheet follows it. Blue text = input, yellow = key assumption. Each input has a source or "Guess" beside it. |
| **Pricing** | The plans and top-up, their margins at typical use and at full use, and a **unit economics** block: what one subscriber earns and costs over their lifetime. |
| **Monthly** | The 36-month projection that Yearly sums up. Each column is one formula, copied down. |

To try an idea, change a blue cell. Everything recalculates.

## Prices

| Option | Price | Questions | Per question (all used) | Rolls over? | Paid by |
|---|---|---|---|---|---|
| **Basic** | $4.95 / month | 90 / month | $0.055 | No | Card |
| **Premium** | $9.95 / month | 200 / month | $0.050 | No | Card |
| **Premium Plus** | $29.95 / month | 777 / month | $0.039 | No | Card |
| **Top-up** | $4.95 once | 50 | $0.099 | Yes | Card or crypto (SOL, ETH, USDC) |

## What a Question Costs

| Part | Cost | Source |
|---|---|---|
| 7 council seats + the Sauce (LLM tokens) | **$0.030** | Measured at $0.02–0.025 on 2026-11-30 (`Features/6`). Rounded up because Copilot (gpt-5.4) was added after that, and Gemini's standard price starts 2027-01-01. |
| Vercel compute | ~$0.0005 | Estimate. A question is ~20–40 s of mostly waiting, and Fluid compute bills active CPU. |
| Upstash Redis | ~$0.00002 | 8 commands at $0.20 per 100K; the first 500K a month are free. |

The Sauce (Claude Opus 5.5) is the largest part of the LLM cost.

## Margin on Each Option

Fees: subscriptions pay 2.9% + 30¢ (card) plus 0.7% (Stripe Billing). Card top-ups pay 2.9% + 30¢. Crypto top-ups pay nothing to a processor.

| Option | Share of subscribers | Questions used (typical) | Margin, typical use | Margin, full use |
|---|---|---|---|---|
| Basic | 55% | 40% → 36 | $3.37 (68%) | $1.73 (35%) |
| Premium | 35% | 35% → 70 | $7.16 (72%) | $3.19 (32%) |
| Premium Plus | 10% | 30% → 233 | $21.46 (72%) | $4.87 (16%) |
| Top-up, card | — | all 50 | $2.98 (60%) | same |
| Top-up, crypto | — | all 50 | $3.43 (69%) | same |

- The **share of questions used** is a guess (you said users often won't use all of theirs). Heavier plans are assumed to use a smaller share. Change these in Pricing, column F.
- **Premium Plus at full use** breaks even if the real cost per question reaches **~$0.037**, only about 20% above the estimate. Open questions (a second Opus call) and retries cost more than average. Keep a daily safety limit on all plans so one account can't script hundreds of questions a day.
- Top-ups never expire, so the model assumes all 50 questions get used.

## Fixed Monthly Costs

| Service | USD / month | Notes |
|---|---|---|
| Vercel Pro | $20 | Already needed for launch. |
| Postgres (Neon Launch) | ~$19 | Usage-based; Supabase Pro would be ~$25. |
| Helius (Solana RPC) | $49 | Developer plan; used to verify Solana payments. |
| Alchemy (Ethereum + Base RPC) | $0 | Free tier covers payment checks. |
| Domain, email, monitoring | ~$5 | Estimate. |
| **Privy** | **$0 → $299 → $499 → ~$2,000+** | Free under 500 MAU; $299 for 500–2,499; $499 for 2,500–9,999. **Above 10K MAU the price isn't published.** The sheet assumes $2,000 + $0.05 per MAU over 10K. That is a placeholder, so confirm it with Privy. |

"MAU" is monthly active users: people who log in during the month. Anonymous visitors who ask their one free question don't log in, so they don't count.

## How the Projection Works

Each month:
1. **New visitors** ask their free question. Month 1 is set by the scenario and grows by a fixed percentage each month.
2. Some of them **create an account** and use about 2.5 of their 3 free questions.
3. Some new accounts **subscribe** (55% Basic, 35% Premium, 10% Premium Plus). Existing subscribers stay at the retention rate.
4. Some new accounts **buy top-ups without subscribing**, and some return the next month. Some subscribers also buy a top-up.
5. **Revenue** = subscribers × the average plan price ($9.20) + top-ups × $4.95.
6. **Costs** = every question used × $0.0305, plus payment fees, plus Privy at its tier, plus fixed services.

### The Three Scenarios

| Input | Low | Base | High |
|---|---|---|---|
| New visitors, month 1 | 1,000 | 3,000 | 10,000 |
| Monthly growth | 5% | 10% | 20% |
| Visitors who sign up | 15% | 25% | 35% |
| New accounts that subscribe | 2% | 4% | 7% |
| Subscribers who stay each month | 80% | 85% | 90% |
| New accounts that only buy top-ups | 1% | 2% | 3% |
| Top-up-only buyers who buy again next month | 40% | 50% | 60% |
| Subscribers who also top up in a month | 3% | 5% | 10% |

These usage numbers are **guesses**. There is no usage data yet. Replace them with real numbers once accounts are live.

## Results

| Scenario | | Year 1 | Year 2 | Year 3 |
|---|---|---|---|---|
| **Low** | Revenue | $1.6K | $3.7K | $6.7K |
| | Net | –$0.6K | –$1.2K | –$2.2K |
| **Base** | Revenue | $23.9K | $92.0K | $291K |
| | Total cost | $15.9K | $46.3K | $151K |
| | Net | **+$8.0K** | **+$45.7K** | **+$141K** |
| | Subscribers at year end | 360 | 1,180 | 3,710 |
| **High** | Net | +$204K | +$2.2M | +$20M |

- **Low** loses a small, bounded amount: there are too few users to cover the fixed costs and Privy's $299 tier.
- **High's Years 2–3 are not realistic.** 20% growth every month for 3 years means 3.8M monthly users. Read High as "pricing won't be the problem if growth happens". At that volume, the daily caps, the providers' rate limits and the Privy contract would all need renegotiating.

## Unit Economics (Base)

From the Pricing sheet:

| | Value |
|---|---|
| Visitors needed to get one subscriber | 100 (25% sign up × 4% subscribe) |
| Free questions given away per subscriber | 162.5 |
| **Cost of those free questions** | **$4.96** |
| Average time a subscriber stays | 6.7 months |
| Margin per subscriber per month (typical use, with top-ups) | $6.66 |
| **Lifetime margin per subscriber** | **$44.43** |
| Lifetime margin after free questions | **$39.47** |
| Privy MAU-months per subscriber | ~41, i.e. ~$2–5 of Privy fees |

**Stress tests, done by hand from the same inputs:**
- **Every subscriber uses every question:** the monthly margin drops to ~$2.71 and lifetime margin after free questions to ~$13. That is still positive, but Privy fees take a large share.
- **Subscribers stay only 2.5 months** (like the old pack model): about $12 after free questions. Still positive.

### Why This Beats the First Draft
The first draft (packs only, ~$0.14 per question) lost money in Base. Each paying buyer brought in only ~$3.60 a month and stopped after ~2.5 months, so they earned less than the ~$5 their free questions cost plus Privy. Subscriptions change three things: a higher average monthly payment ($9.20), a longer life (6.7 months at 85% retention), and questions people pay for but don't use. **Retention is the guess that matters most**: check it first once there is data.

## Levers
- **A cheaper Sauce model** lowers the cost of every question, and matters most for Premium Plus at full use.
- **Privy pricing** is the largest unknown above 10K MAU. Ask Privy about startup programs and their >10K pricing before launch.
- **Free questions:** each costs ~$0.03, and there are ~160 per subscriber.
- **Conversion and retention:** better paywall copy, a smooth first purchase and easy plan changes move these.

## Caveats
- Usage numbers are guesses, and all prices were looked up 2026-12-23 from third-party summaries as well as vendor pages. Re-check Privy, Stripe, Neon, Helius and Vercel on their pricing pages before relying on them.
- Sales tax / VAT on digital goods, chargebacks and refunds are not modeled.
- Crypto top-ups are priced in USD at payment time, so SOL/ETH price moves don't change revenue. Holding the received SOL/ETH is a separate treasury decision.
- Ethereum mainnet gas is paid by the buyer and can be large next to a $4.95 top-up. Solana and Base fees are fractions of a cent.

## Sources
- Privy tiers: [markaicode.com/pricing/privy-pricing](https://markaicode.com/pricing/privy-pricing/), [agentspay.ai/alternatives/privy](https://agentspay.ai/alternatives/privy) (both citing privy.io/pricing, Sept–Nov 2026)
- Stripe: [stripe.com/pricing](https://stripe.com/pricing); Stripe Billing 0.7% from [stripe.com/billing/pricing](https://stripe.com/billing/pricing); stablecoin rate via [eco.com comparison](https://eco.com/support/en/articles/14895614-stablecoin-payment-processor-fees-compared-2026)
- Vercel: [vercel.com/pricing](https://vercel.com/pricing)
- Neon vs. Supabase: [neon.com guide](https://neon.com/guides/neon-launch-plan-vs-supabase-pro-plan), [makerkit.dev](https://makerkit.dev/pricing-calculator/supabase-vs-neon)
- Helius: [helius.dev/docs/billing/plans](https://helius.dev/docs/billing/plans)
- Upstash: [upstash.com/pricing/redis](https://upstash.com/pricing/redis)
- MoonPay Commerce (formerly Helio): [support.moonpay.com](https://support.moonpay.com/en/articles/466267-moonpay-commerce-faqs)

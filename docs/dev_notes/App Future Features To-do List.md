# App Future Features To-do List

Features we plan to build after V1. None of these are part of `Plans/1 - Initial Development Plan.md`. When one is picked up, write a numbered plan for it in `Plans/` and move it to "In Progress".

## Planned

### Web3
- [ ] **On-chain records:** record questions and Zot's verdicts on-chain as a public, verifiable ledger of the council's answers.
- [ ] **Crypto rewards system:** some kind of crypto rewards for users. The design is still open.
- [ ] **$SAUCE token (on hold):** 1 token = 1 question. Put on hold on 2026-12-23 for legal risk, price volatility and build cost; credits stay off-chain. See "Feedback on the $SAUCE Token Idea" in `Plans/3 - User Accounts & Payments.md`. A non-transferable points program is the lighter alternative.
- [ ] **Crypto plan passes:** a 30-day Basic / Premium / Premium Plus pass paid up front in SOL, ETH or USDC (wallets can't be charged monthly, so Plan 3's subscriptions are card-only).
- [ ] **Annual plans:** yearly billing for the Plan 3 subscriptions at a discount (e.g. two months free).

### Other
- [ ] **Shareable answer links:** give each question and verdict its own URL. Needs a database.
- [ ] **Copilot itself:** if Microsoft releases a public Copilot chat API, switch Copilot's seat from Azure OpenAI to it.
- [ ] **Follow-up questions:** ask the council follow-ups in the context of a previous question.
- [ ] **Per-oracle accuracy weighting:** weight each wizard's vote by its track record.
- [ ] **Cheaper Sauce model:** compare verdict quality and cost with the Sauce on Sonnet instead of Opus. Opus is the largest part of the ~$0.03 per question, and it decides Premium Plus's margin at full use. Deferred from Plan 3 on 2026-12-24.

## In Progress
- [ ] **User accounts & payments:** Privy sign-in, free-question allowance, card subscriptions (Basic / Premium / Premium Plus), card and crypto top-ups, and (optionally) history synced across devices. Planned 2026-12-23 in `Plans/3 - User Accounts & Payments.md`.

## Done
- [x] **Copilot on the council** (2026-11-30): the seventh wizard, answered through Azure OpenAI. See `Features/7 - The Sauce, Copilot & Header.md`.

# App Future Features To-do List

Features we plan to build after V1. None of these are part of `Plans/1 - Initial Development Plan.md`. When one is picked up, write a numbered plan for it in `Plans/` and move it to "In Progress".

## Planned

### Web3
- [ ] **On-chain records:** record questions and Zot's verdicts on-chain as a public, verifiable ledger of the council's answers.
- [ ] **Crypto rewards system:** some kind of crypto rewards for users. The design is still open.

### Other
- [ ] **Shareable answer links:** give each question and verdict its own URL. Needs a database.
- [ ] **User accounts:** history synced across devices instead of `localStorage` only. The **Sign Up** and **Log In** buttons already exist in the header (they show a "coming soon" notice: `components/temple/AccountNotice.tsx`). Wire them to real sign-in.
- [ ] **Copilot itself:** if Microsoft releases a public Copilot chat API, switch Copilot's seat from Azure OpenAI to it.
- [ ] **Follow-up questions:** ask the council follow-ups in the context of a previous question.
- [ ] **Per-oracle accuracy weighting:** weight each wizard's vote by its track record.

## In Progress
_None yet._

## Done
- [x] **Copilot on the council** (2026-11-30): the seventh wizard, answered through Azure OpenAI. See `Features/7 - The Sauce, Copilot & Header.md`.

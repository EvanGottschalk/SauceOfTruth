# 2 - The Cauldron, Copilot & Header

**Status:** Built on 2026-11-30.

## Goals
1. **The Sauce replaces Zot in the UI.**
   - A cauldron of bubbling sauce on a fire sits at the center of the council.
   - The sauce speaks Zot's lines: the verdict, the errors and the "council is silent" message. It has no face; it's magic.
   - The fire, the bubbles and the steam are animated pixel art.
   - The sauce changes color with the answer:
     - molten **gold** by default;
     - **green** for a "yes" majority, more intense as the majority grows;
     - **red** for a "no" majority, more intense as the majority grows;
     - **orange** when the answer is unclear.
2. **Copilot becomes the 7th wizard.**
3. **Header:** three buttons in the top-right corner: a **Sound** icon (slashed when off), **Sign Up** and **Log In**. The old text Sound button goes away.

## Decisions
| # | Question | Decision |
|---|---|---|
| D1 | How does Copilot answer, given that Microsoft has no public Copilot chat API? (Microsoft 365's Copilot Chat API is a preview that needs a Microsoft 365 Copilot license and Entra sign-in.) | Through **Azure OpenAI**, Microsoft's hosting of the models behind Copilot, at the OpenAI-compatible v1 endpoint. Model **`gpt-5.4`**, a step above ChatGPT's `gpt-5.4-mini`, so the two seats don't cast the same vote. It needs `AZURE_OPENAI_API_KEY` and `AZURE_OPENAI_BASE_URL`. Until they're set, the backup (Claude) answers in Copilot's seat, as with any seat that has no key. |
| D2 | Should Zot be renamed inside the code too? | **No.** Every user-visible "Zot" (copy, labels, prompts' persona, fallbacks) becomes "the Sauce". The internal judge stays `lib/zot` / `zot_result` / `ZotVerdict`, so the API contract and saved Past Prophecies keep working. |
| D3 | How strong is "more intense"? | Lean = (yes − no) ÷ wizards who answered. Below **0.2**: orange (unclear). From 0.2: slight. From **0.5**: strong. From **0.85**: overwhelming. Each step is a deeper, brighter shade. All of these are in `config/sauce.ts`. |
| D4 | What color does an open question get? | The most popular answer counts as "yes" (as on the meter). A clear majority turns the sauce green. A tie, or a narrow lead, turns it orange. It never turns red, because "alternatives" isn't a "no". |
| D5 | What do Sign Up and Log In do, with no accounts yet? | They open a small "coming soon" notice (accounts are on the future features list). Their copy is in config, ready to be wired to real sign-in later. |
| D6 | Where do About and Past Prophecies go? | They stay in the header, beside the title. The top-right corner holds only the three new buttons. |
| D7 | What about the icons, the link preview and the 404/error pages, which showed Zot? | They now show the cauldron of golden sauce. |

## Steps
1. `config/sauce.ts`: shades, thresholds and motion. Sprites: cauldron, fire frames, bubbles, steam and the speaker icon. Remove Zot's sprites and the altar.
2. `lib/temple/sauce.ts`: tally → look (tone and strength), unit-tested. Rename the mood selector `zotMood` to `sauceMood`.
3. `components/sauce/Cauldron.tsx` replaces `components/zot/Zot.tsx`. CSS frame animations; all motion stops under reduced motion.
4. Copy: every "Zot" in the UI text, the About modal and the judge's prompts and fallbacks.
5. Copilot: `baseURLEnv` on oracle configs, the Copilot seat enabled, its price, and `.env.example`.
6. Header: `SoundToggle` (pixel speaker icon), Sign Up / Log In with the coming-soon modal.
7. Icons, link preview and notice pages.
8. Tests (unit + e2e) and docs.

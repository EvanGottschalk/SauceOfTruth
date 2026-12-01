// What each question costs, and the budget that raises an alert. Used by lib/usage/meter.ts and
// lib/ask/run.ts (server-side only).
//
// PRICES: US dollars per million tokens, looked up on 2026-11-30. Re-check them against each
// provider's pricing page from time to time. Where sources disagreed, the HIGHER price is used,
// so the budget alert errs on the side of firing early.

export interface ModelPrice {
  inputPerMTok: number;
  outputPerMTok: number; // Includes reasoning/thinking tokens
  perRequest?: number; // Flat fee per call (Perplexity charges one for its web search)
}

export const MODEL_PRICES: Record<string, ModelPrice> = {
  'claude-opus-5-5': { inputPerMTok: 4, outputPerMTok: 20 }, // The Sauce (the judge, lib/zot)
  'claude-sonnet-5-5': { inputPerMTok: 2, outputPerMTok: 10 }, // Claude seat + backup
  'gpt-5.4-mini': { inputPerMTok: 0.75, outputPerMTok: 4.5 },
  // Copilot's seat (Azure OpenAI). This is OpenAI's list price; check your Azure deployment's.
  // Longer IDs win when matching, so this never prices gpt-5.4-mini.
  'gpt-5.4': { inputPerMTok: 2.5, outputPerMTok: 15 },
  // Sources list $1.25 / $2.50 and $2 / $6; the higher is used
  'grok-4.20-0309-non-reasoning': { inputPerMTok: 2, outputPerMTok: 6 },
  // Sources list $0.14 / $0.28 up to $0.30 / $1.20 (peak hours); the higher is used
  'deepseek-flash': { inputPerMTok: 0.3, outputPerMTok: 1.2 },
  // Intro price is $0.75 / $3.75 until 2026-12-31; this is the standard price from 2027-01-01
  'gemini-3.8-flash': { inputPerMTok: 1.5, outputPerMTok: 7.5 },
  // Plus a request fee for the web search (low search context)
  sonar: { inputPerMTok: 1, outputPerMTok: 1, perRequest: 0.005 },
};

// A question whose estimated cost goes over this writes a `cost_alert` log line. Point a log
// alert (e.g. a Vercel log drain or monitor) at that event to get notified.
export const COST_BUDGET_PER_QUESTION_USD = 0.25;

// Name of the log line written when a question goes over budget.
export const COST_ALERT_LOG_EVENT = 'cost_alert';

export const TOKENS_PER_MILLION = 1_000_000;

// Counts the tokens every model call uses during one question, and estimates what they cost
// (prices in config/costs.ts). Server-side only. Calls that were cut off before the provider
// replied (timeouts, aborts) report no usage, so the estimate can be slightly low.
import { MODEL_PRICES, TOKENS_PER_MILLION, type ModelPrice } from '@config/costs';

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
}

export interface UsageEntry extends TokenUsage {
  model: string;
}

export interface UsageMeter {
  record: (model: string, usage: TokenUsage) => void;
  entries: () => readonly UsageEntry[];
}

export function createUsageMeter(): UsageMeter {
  const list: UsageEntry[] = [];
  return {
    record: (model, usage) => list.push({ model, ...usage }),
    entries: () => list,
  };
}

export interface ModelUsageSummary {
  calls: number;
  inputTokens: number;
  outputTokens: number;
  costUsd: number | null; // null when the model has no configured price
}

export interface UsageSummary {
  calls: number;
  inputTokens: number;
  outputTokens: number;
  costUsd: number; // Priced models only
  byModel: Record<string, ModelUsageSummary>;
  unpricedModels: string[]; // Counted in tokens but not in costUsd. Add them to MODEL_PRICES.
}

// The provider may report a dated version of the model ID (e.g. "gpt-5.4-mini-2026-03-17"),
// so a price also matches any model ID that starts with its key.
export function priceFor(
  model: string,
  prices: Record<string, ModelPrice> = MODEL_PRICES,
): ModelPrice | null {
  if (prices[model]) return prices[model];
  const key = Object.keys(prices)
    .filter((k) => model.startsWith(k))
    .sort((a, b) => b.length - a.length)[0];
  return key ? prices[key]! : null;
}

export function callCost(entry: UsageEntry, price: ModelPrice): number {
  return (
    (entry.inputTokens * price.inputPerMTok + entry.outputTokens * price.outputPerMTok) /
      TOKENS_PER_MILLION +
    (price.perRequest ?? 0)
  );
}

export function summarizeUsage(
  entries: readonly UsageEntry[],
  prices: Record<string, ModelPrice> = MODEL_PRICES,
): UsageSummary {
  const byModel: Record<string, ModelUsageSummary> = {};
  const unpriced = new Set<string>();
  let costUsd = 0;
  for (const e of entries) {
    const price = priceFor(e.model, prices);
    const cost = price ? callCost(e, price) : null;
    if (cost === null) unpriced.add(e.model);
    else costUsd += cost;
    const m = (byModel[e.model] ??= {
      calls: 0,
      inputTokens: 0,
      outputTokens: 0,
      costUsd: price ? 0 : null,
    });
    m.calls += 1;
    m.inputTokens += e.inputTokens;
    m.outputTokens += e.outputTokens;
    if (m.costUsd !== null && cost !== null) m.costUsd += cost;
  }
  return {
    calls: entries.length,
    inputTokens: entries.reduce((n, e) => n + e.inputTokens, 0),
    outputTokens: entries.reduce((n, e) => n + e.outputTokens, 0),
    costUsd,
    byModel,
    unpricedModels: [...unpriced],
  };
}

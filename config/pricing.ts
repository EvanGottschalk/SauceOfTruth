// Subscription plans and top-ups. Consumed by lib/credits/ now, and by the payment routes and the
// Plans drawer later (Plan 3). How these prices were chosen: docs/dev_notes/Costs/.
// Prices are in US cents, so no money math is done in floating point.

export const PLAN_IDS = ['basic', 'premium', 'premium_plus'] as const;
export type PlanId = (typeof PLAN_IDS)[number];

export interface Plan {
  id: PlanId;
  name: string; // Shown to users
  priceCents: number; // Per month
  questionsPerMonth: number; // Unused questions don't roll over
  stripePriceEnv: string; // Env var holding this plan's Stripe price id (differs in test and live mode)
}

export const PLANS: Record<PlanId, Plan> = {
  basic: {
    id: 'basic',
    name: 'Basic',
    priceCents: 495,
    questionsPerMonth: 90,
    stripePriceEnv: 'STRIPE_PRICE_BASIC',
  },
  premium: {
    id: 'premium',
    name: 'Premium',
    priceCents: 995,
    questionsPerMonth: 200,
    stripePriceEnv: 'STRIPE_PRICE_PREMIUM',
  },
  premium_plus: {
    id: 'premium_plus',
    name: 'Premium Plus',
    priceCents: 2995,
    questionsPerMonth: 777,
    stripePriceEnv: 'STRIPE_PRICE_PREMIUM_PLUS',
  },
};

// Top-ups: bought once, by card or crypto. Their questions never expire.
export const TOP_UP = {
  priceCents: 495,
  questions: 50,
  maxPerPurchase: 20, // Most top-ups in one purchase
  stripePriceEnv: 'STRIPE_PRICE_TOPUP',
} as const;

// How long a crypto quote's price and token amount are held (seconds).
export const CRYPTO_QUOTE_LIFETIME_SECONDS = 600;

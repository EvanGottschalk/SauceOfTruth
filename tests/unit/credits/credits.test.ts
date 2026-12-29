import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { SIGNUP_GRANT_CREDITS } from '@config/accounts';
import { PLANS } from '@config/pricing';
import {
  changePlan,
  getBalance,
  giveBackQuestion,
  grantCredits,
  grantSignupCredits,
  startPlanPeriod,
  takeQuestion,
} from '@/lib/credits';
import { creditLedger, payments, questions, subscriptions } from '@/lib/db/schema';
import { createTestDb, createUser, type TestDb } from '../../helpers/testDb';

const DAY = 86_400_000;
const NOW = new Date('2027-01-15T12:00:00Z');
const PERIOD_START = new Date(NOW.getTime() - 10 * DAY);
const PERIOD_END = new Date(NOW.getTime() + 20 * DAY);

let t: TestDb;
beforeAll(async () => {
  t = await createTestDb();
});
afterAll(async () => {
  await t.close();
});
beforeEach(async () => {
  await t.reset();
});

async function subscribe(
  userId: string,
  overrides: Partial<Parameters<typeof startPlanPeriod>[1]> = {},
) {
  return startPlanPeriod(t.db, {
    userId,
    stripeSubscriptionId: 'sub_test_1',
    plan: 'basic',
    status: 'active',
    periodStart: PERIOD_START,
    periodEnd: PERIOD_END,
    ...overrides,
  });
}

async function subRow() {
  const [row] = await t.db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.stripeSubscriptionId, 'sub_test_1'));
  return row!;
}

describe('sign-up grant', () => {
  it('grants the sign-up credits once', async () => {
    const user = await createUser(t.db);
    expect(await grantSignupCredits(t.db, user.id)).toEqual({
      granted: true,
      credits: SIGNUP_GRANT_CREDITS,
    });
    expect(await grantSignupCredits(t.db, user.id)).toEqual({
      granted: false,
      credits: SIGNUP_GRANT_CREDITS,
    });
    const ledger = await t.db.select().from(creditLedger);
    expect(ledger).toHaveLength(1);
    expect(ledger[0]).toMatchObject({ reason: 'signup_grant', delta: 3, balanceAfter: 3 });
  });

  it('a second sign-up grant row is refused by the database', async () => {
    const user = await createUser(t.db);
    const row = { userId: user.id, delta: 3, reason: 'signup_grant' as const, balanceAfter: 3 };
    await t.db.insert(creditLedger).values(row);
    await expect(t.db.insert(creditLedger).values(row)).rejects.toThrow();
  });
});

describe('takeQuestion', () => {
  it('spends a credit, records the question and logs the change', async () => {
    const user = await createUser(t.db);
    await grantSignupCredits(t.db, user.id);
    const result = await takeQuestion(t.db, {
      userId: user.id,
      question: 'Is it raining?',
      now: NOW,
    });
    expect(result).toMatchObject({
      ok: true,
      paidWith: 'credits',
      balance: { credits: 2, total: 2 },
    });
    const [q] = await t.db.select().from(questions);
    expect(q).toMatchObject({ question: 'Is it raining?', paidWith: 'credits', userId: user.id });
    const ledger = await t.db
      .select()
      .from(creditLedger)
      .where(eq(creditLedger.reason, 'question'));
    expect(ledger).toHaveLength(1);
    expect(ledger[0]).toMatchObject({ delta: -1, balanceAfter: 2, questionId: q!.id });
  });

  it('refuses when there is nothing left, and records nothing', async () => {
    const user = await createUser(t.db);
    const result = await takeQuestion(t.db, { userId: user.id, question: 'Q?', now: NOW });
    expect(result).toMatchObject({ ok: false, reason: 'no_questions', balance: { total: 0 } });
    expect(await t.db.select().from(questions)).toHaveLength(0);
  });

  it('uses plan questions before credits', async () => {
    const user = await createUser(t.db);
    await grantSignupCredits(t.db, user.id);
    await subscribe(user.id);
    const first = await takeQuestion(t.db, { userId: user.id, question: 'Q1?', now: NOW });
    expect(first).toMatchObject({
      ok: true,
      paidWith: 'plan',
      balance: { credits: 3, plan: { questionsLeft: PLANS.basic.questionsPerMonth - 1 } },
    });
  });

  it('falls back to credits when the plan is used up', async () => {
    const user = await createUser(t.db);
    await grantSignupCredits(t.db, user.id);
    await subscribe(user.id);
    await t.db.update(subscriptions).set({ questionsUsed: PLANS.basic.questionsPerMonth });
    const result = await takeQuestion(t.db, { userId: user.id, question: 'Q?', now: NOW });
    expect(result).toMatchObject({ ok: true, paidWith: 'credits', balance: { credits: 2 } });
  });

  it('pauses plan questions while a renewal has failed (past_due)', async () => {
    const user = await createUser(t.db);
    await grantSignupCredits(t.db, user.id);
    await subscribe(user.id, { status: 'past_due' });
    const balance = await getBalance(t.db, user.id, NOW);
    expect(balance.plan).toMatchObject({ usable: false });
    expect(balance.total).toBe(3);
    const result = await takeQuestion(t.db, { userId: user.id, question: 'Q?', now: NOW });
    expect(result).toMatchObject({ ok: true, paidWith: 'credits' });
  });

  it('ignores a plan whose period has ended', async () => {
    const user = await createUser(t.db);
    await subscribe(user.id);
    const later = new Date(PERIOD_END.getTime() + DAY);
    expect((await getBalance(t.db, user.id, later)).plan).toBeNull();
    const result = await takeQuestion(t.db, { userId: user.id, question: 'Q?', now: later });
    expect(result).toMatchObject({ ok: false, reason: 'no_questions' });
  });

  it('two requests at once with 1 question left: exactly one gets it', async () => {
    const user = await createUser(t.db);
    await grantCredits(t.db, { userId: user.id, amount: 1, reason: 'admin' });
    const results = await Promise.all([
      takeQuestion(t.db, { userId: user.id, question: 'A?', now: NOW }),
      takeQuestion(t.db, { userId: user.id, question: 'B?', now: NOW }),
    ]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect((await getBalance(t.db, user.id, NOW)).credits).toBe(0);
    expect(await t.db.select().from(questions)).toHaveLength(1);
  });
});

describe('giveBackQuestion', () => {
  it('gives a credit back once', async () => {
    const user = await createUser(t.db);
    await grantSignupCredits(t.db, user.id);
    const taken = await takeQuestion(t.db, { userId: user.id, question: 'Q?', now: NOW });
    if (!taken.ok) throw new Error('expected a question');
    expect(await giveBackQuestion(t.db, taken.questionId, NOW)).toEqual({
      givenBack: true,
      bucket: 'credits',
    });
    expect(await giveBackQuestion(t.db, taken.questionId, NOW)).toEqual({
      givenBack: false,
      reason: 'already_given_back',
    });
    expect((await getBalance(t.db, user.id, NOW)).credits).toBe(3);
    const refunds = await t.db.select().from(creditLedger).where(eq(creditLedger.reason, 'refund'));
    expect(refunds).toHaveLength(1);
    expect(refunds[0]).toMatchObject({ delta: 1, balanceAfter: 3 });
  });

  it('gives a plan question back to the plan', async () => {
    const user = await createUser(t.db);
    await grantSignupCredits(t.db, user.id);
    await subscribe(user.id);
    const taken = await takeQuestion(t.db, { userId: user.id, question: 'Q?', now: NOW });
    if (!taken.ok) throw new Error('expected a question');
    expect(await giveBackQuestion(t.db, taken.questionId, NOW)).toEqual({
      givenBack: true,
      bucket: 'plan',
    });
    expect((await subRow()).questionsUsed).toBe(0);
    expect((await getBalance(t.db, user.id, NOW)).credits).toBe(3);
  });

  it("doesn't give back a plan question after its period has ended", async () => {
    const user = await createUser(t.db);
    await subscribe(user.id);
    const taken = await takeQuestion(t.db, { userId: user.id, question: 'Q?', now: NOW });
    if (!taken.ok) throw new Error('expected a question');
    await subscribe(user.id, {
      periodStart: PERIOD_END,
      periodEnd: new Date(PERIOD_END.getTime() + 30 * DAY),
    });
    await t.db.update(subscriptions).set({ questionsUsed: 5 });
    expect(await giveBackQuestion(t.db, taken.questionId, NOW)).toEqual({
      givenBack: false,
      reason: 'period_over',
    });
    expect((await subRow()).questionsUsed).toBe(5);
  });
});

describe('grantCredits', () => {
  it('grants a payment once', async () => {
    const user = await createUser(t.db);
    const [payment] = await t.db
      .insert(payments)
      .values({
        userId: user.id,
        kind: 'topup',
        method: 'card',
        amountUsdCents: 495,
        credits: 50,
        status: 'succeeded',
        stripeSessionId: 'cs_test_1',
      })
      .returning();
    const grant = { userId: user.id, amount: 50, reason: 'topup' as const, paymentId: payment!.id };
    expect(await grantCredits(t.db, grant)).toEqual({ granted: true, credits: 50 });
    expect(await grantCredits(t.db, grant)).toEqual({ granted: false, credits: 50 });
  });

  it('rejects zero, negative and fractional amounts', async () => {
    const user = await createUser(t.db);
    for (const amount of [0, -5, 1.5]) {
      await expect(
        grantCredits(t.db, { userId: user.id, amount, reason: 'admin' }),
      ).rejects.toThrow();
    }
  });
});

describe('subscription periods and plan changes', () => {
  it('a retried invoice for the same period keeps the questions used', async () => {
    const user = await createUser(t.db);
    await subscribe(user.id);
    await t.db.update(subscriptions).set({ questionsUsed: 40 });
    expect(await subscribe(user.id)).toMatchObject({ reset: false });
    expect((await subRow()).questionsUsed).toBe(40);
  });

  it('a renewal resets the questions and drops unused ones', async () => {
    const user = await createUser(t.db);
    await subscribe(user.id);
    await t.db.update(subscriptions).set({ questionsUsed: 40 });
    const next = { periodStart: PERIOD_END, periodEnd: new Date(PERIOD_END.getTime() + 30 * DAY) };
    expect(await subscribe(user.id, next)).toMatchObject({ reset: true });
    expect(await subRow()).toMatchObject({
      questionsUsed: 0,
      questionsAllowed: PLANS.basic.questionsPerMonth,
    });
  });

  it('an upgrade adds the difference between the plans now', async () => {
    const user = await createUser(t.db);
    await subscribe(user.id);
    await t.db.update(subscriptions).set({ questionsUsed: 80 });
    const extra = PLANS.premium.questionsPerMonth - PLANS.basic.questionsPerMonth;
    expect(
      await changePlan(t.db, { stripeSubscriptionId: 'sub_test_1', newPlan: 'premium' }),
    ).toEqual({
      change: 'upgraded',
      questionsAllowed: PLANS.basic.questionsPerMonth + extra,
    });
    expect(await subRow()).toMatchObject({ plan: 'premium', questionsUsed: 80 });
    // Calling again (a retried webhook) changes nothing
    expect(
      (await changePlan(t.db, { stripeSubscriptionId: 'sub_test_1', newPlan: 'premium' })).change,
    ).toBe('unchanged');
  });

  it('a downgrade waits for the renewal, and can be cancelled', async () => {
    const user = await createUser(t.db);
    await subscribe(user.id, { plan: 'premium_plus' });
    const id = { stripeSubscriptionId: 'sub_test_1' };
    expect((await changePlan(t.db, { ...id, newPlan: 'basic' })).change).toBe(
      'downgrade_scheduled',
    );
    expect(await subRow()).toMatchObject({ plan: 'premium_plus', pendingPlan: 'basic' });
    expect((await changePlan(t.db, { ...id, newPlan: 'premium_plus' })).change).toBe(
      'downgrade_cancelled',
    );
    expect((await subRow()).pendingPlan).toBeNull();

    await changePlan(t.db, { ...id, newPlan: 'basic' });
    const next = { periodStart: PERIOD_END, periodEnd: new Date(PERIOD_END.getTime() + 30 * DAY) };
    await subscribe(user.id, { plan: 'basic', ...next });
    expect(await subRow()).toMatchObject({
      plan: 'basic',
      pendingPlan: null,
      questionsAllowed: PLANS.basic.questionsPerMonth,
    });
  });
});

describe('database constraints', () => {
  it('credits can never go below zero', async () => {
    const user = await createUser(t.db);
    await expect(
      t.client.exec(`UPDATE users SET credits = -1 WHERE id = '${user.id}'`),
    ).rejects.toThrow();
  });

  it('a transaction hash can be used once per chain', async () => {
    const user = await createUser(t.db);
    const base = {
      userId: user.id,
      kind: 'topup' as const,
      method: 'crypto' as const,
      token: 'USDC' as const,
      amountUsdCents: 495,
      status: 'succeeded' as const,
      txHash: '0xabc',
    };
    await t.db.insert(payments).values({ ...base, chain: 'base' });
    await expect(t.db.insert(payments).values({ ...base, chain: 'base' })).rejects.toThrow();
    await expect(
      t.db.insert(payments).values({ ...base, chain: 'ethereum' }),
    ).resolves.toBeDefined();
  });
});

// Question allowances (Plan 3, D6–D7). A signed-in user has two buckets:
//   - plan questions: on their subscription row, reset every billing period, never rolled over;
//   - credits: the sign-up grant and top-ups, which never expire, with every change logged in
//     credit_ledger.
// Plan questions are used first, because they expire. Every function runs in one transaction
// and locks the user's (or subscription's) row first, so two requests at once can't both spend
// the last question or both refund the same one. Server-side only.
import { and, desc, eq, gt, inArray, lt, lte, sql } from 'drizzle-orm';
import { SIGNUP_GRANT_CREDITS } from '@config/accounts';
import {
  USABLE_SUBSCRIPTION_STATUSES,
  type CreditReason,
  type SubscriptionStatus,
} from '@config/database';
import { PLANS, type PlanId } from '@config/pricing';
import type { Db } from '@/lib/db/client';
import { creditLedger, questions, subscriptions, users } from '@/lib/db/schema';

export interface PlanBalance {
  subscriptionId: string;
  plan: PlanId;
  questionsLeft: number; // This period
  periodEnd: Date;
  usable: boolean; // False while a renewal has failed (past_due) and similar
}

export interface Balance {
  credits: number;
  plan: PlanBalance | null; // The subscription whose period covers now, if any
  total: number; // Questions the user can ask right now
}

export type TakeResult =
  | { ok: true; questionId: string; paidWith: 'plan' | 'credits'; balance: Balance }
  | { ok: false; reason: 'no_questions'; balance: Balance };

export type GiveBackResult =
  | { givenBack: true; bucket: 'plan' | 'credits' }
  | { givenBack: false; reason: 'already_given_back' | 'not_refundable' | 'period_over' };

export type PlanChange = 'upgraded' | 'downgrade_scheduled' | 'downgrade_cancelled' | 'unchanged';

// Reasons that add credits (a refund goes through giveBackQuestion instead).
export type GrantReason = Extract<CreditReason, 'signup_grant' | 'topup' | 'admin'>;

// ── Reading ──────────────────────────────────────────────────────────────────────────────────

export async function getBalance(db: Db, userId: string, now: Date = new Date()): Promise<Balance> {
  const [user] = await db
    .select({ credits: users.credits })
    .from(users)
    .where(eq(users.id, userId));
  if (!user) throw new Error(`Unknown user ${userId}`);
  const [sub] = await db
    .select()
    .from(subscriptions)
    .where(
      and(
        eq(subscriptions.userId, userId),
        lte(subscriptions.periodStart, now),
        gt(subscriptions.periodEnd, now),
      ),
    )
    .orderBy(desc(subscriptions.periodEnd))
    .limit(1);
  const plan: PlanBalance | null = sub
    ? {
        subscriptionId: sub.id,
        plan: sub.plan,
        questionsLeft: sub.questionsAllowed - sub.questionsUsed,
        periodEnd: sub.periodEnd,
        usable: USABLE_SUBSCRIPTION_STATUSES.includes(sub.status),
      }
    : null;
  const planLeft = plan?.usable ? plan.questionsLeft : 0;
  return { credits: user.credits, plan, total: user.credits + planLeft };
}

// ── Asking ───────────────────────────────────────────────────────────────────────────────────

// Takes one question for a signed-in user (plan first, then credits) and records the question.
// Returns `no_questions` without recording anything when both buckets are empty.
export async function takeQuestion(
  db: Db,
  input: { userId: string; question: string; now?: Date },
): Promise<TakeResult> {
  const now = input.now ?? new Date();
  return db.transaction(async (tx) => {
    const user = await lockUser(tx, input.userId);

    const [sub] = await tx
      .select({ id: subscriptions.id })
      .from(subscriptions)
      .where(
        and(
          eq(subscriptions.userId, user.id),
          inArray(subscriptions.status, [...USABLE_SUBSCRIPTION_STATUSES]),
          lte(subscriptions.periodStart, now),
          gt(subscriptions.periodEnd, now),
          lt(subscriptions.questionsUsed, subscriptions.questionsAllowed),
        ),
      )
      .orderBy(desc(subscriptions.periodEnd))
      .limit(1)
      .for('update');

    if (sub) {
      await tx
        .update(subscriptions)
        .set({ questionsUsed: sql`${subscriptions.questionsUsed} + 1` })
        .where(eq(subscriptions.id, sub.id));
      const questionId = await insertQuestion(tx, {
        userId: user.id,
        question: input.question,
        paidWith: 'plan',
        subscriptionId: sub.id,
        createdAt: now,
      });
      return {
        ok: true,
        questionId,
        paidWith: 'plan',
        balance: await getBalance(tx, user.id, now),
      };
    }

    if (user.credits > 0) {
      const balanceAfter = await changeCredits(tx, user.id, -1);
      const questionId = await insertQuestion(tx, {
        userId: user.id,
        question: input.question,
        paidWith: 'credits',
        subscriptionId: null,
        createdAt: now,
      });
      await tx
        .insert(creditLedger)
        .values({ userId: user.id, delta: -1, reason: 'question', balanceAfter, questionId });
      return {
        ok: true,
        questionId,
        paidWith: 'credits',
        balance: await getBalance(tx, user.id, now),
      };
    }

    return { ok: false, reason: 'no_questions', balance: await getBalance(tx, user.id, now) };
  });
}

// Gives a failed question back to the bucket that paid for it, at most once. A plan question
// whose billing period has since ended isn't given back (that period's questions have expired).
export async function giveBackQuestion(
  db: Db,
  questionId: string,
  now: Date = new Date(),
): Promise<GiveBackResult> {
  return db.transaction(async (tx) => {
    const [q] = await tx.select().from(questions).where(eq(questions.id, questionId)).for('update');
    if (!q) throw new Error(`Unknown question ${questionId}`);
    if (q.refundedAt) return { givenBack: false, reason: 'already_given_back' };
    if (!q.userId || q.paidWith === 'anon_free')
      return { givenBack: false, reason: 'not_refundable' };

    let bucket: 'plan' | 'credits';
    if (q.paidWith === 'plan' && q.subscriptionId) {
      const [sub] = await tx
        .select()
        .from(subscriptions)
        .where(eq(subscriptions.id, q.subscriptionId))
        .for('update');
      if (!sub || sub.periodStart > q.createdAt || sub.questionsUsed === 0) {
        return { givenBack: false, reason: 'period_over' };
      }
      await tx
        .update(subscriptions)
        .set({ questionsUsed: sql`${subscriptions.questionsUsed} - 1` })
        .where(eq(subscriptions.id, sub.id));
      bucket = 'plan';
    } else {
      await lockUser(tx, q.userId);
      const balanceAfter = await changeCredits(tx, q.userId, 1);
      await tx
        .insert(creditLedger)
        .values({ userId: q.userId, delta: 1, reason: 'refund', balanceAfter, questionId: q.id });
      bucket = 'credits';
    }

    await tx.update(questions).set({ refundedAt: now }).where(eq(questions.id, q.id));
    return { givenBack: true, bucket };
  });
}

// ── Credits ──────────────────────────────────────────────────────────────────────────────────

// Adds credits. With a paymentId, a payment that already granted credits grants nothing again
// (so a retried webhook or confirm call is safe).
export async function grantCredits(
  db: Db,
  input: { userId: string; amount: number; reason: GrantReason; paymentId?: string },
): Promise<{ granted: boolean; credits: number }> {
  if (!Number.isInteger(input.amount) || input.amount <= 0) {
    throw new Error(`Credits to grant must be a positive whole number, got ${input.amount}`);
  }
  return db.transaction(async (tx) => {
    const user = await lockUser(tx, input.userId);
    if (input.paymentId) {
      const [existing] = await tx
        .select({ id: creditLedger.id })
        .from(creditLedger)
        .where(eq(creditLedger.paymentId, input.paymentId));
      if (existing) return { granted: false, credits: user.credits };
    }
    const balanceAfter = await changeCredits(tx, user.id, input.amount);
    await tx.insert(creditLedger).values({
      userId: user.id,
      delta: input.amount,
      reason: input.reason,
      balanceAfter,
      paymentId: input.paymentId ?? null,
    });
    return { granted: true, credits: balanceAfter };
  });
}

// The sign-up grant (3 credits), at most once per user.
export async function grantSignupCredits(
  db: Db,
  userId: string,
): Promise<{ granted: boolean; credits: number }> {
  return db.transaction(async (tx) => {
    const user = await lockUser(tx, userId);
    const [existing] = await tx
      .select({ id: creditLedger.id })
      .from(creditLedger)
      .where(and(eq(creditLedger.userId, userId), eq(creditLedger.reason, 'signup_grant')));
    if (existing) return { granted: false, credits: user.credits };
    return grantCredits(tx, { userId, amount: SIGNUP_GRANT_CREDITS, reason: 'signup_grant' });
  });
}

// ── Subscriptions ────────────────────────────────────────────────────────────────────────────

// Starts a billing period after a paid invoice (the first one or a renewal): the plan's full
// questions, with none used. Safe to call again for the same period: a retried webhook only
// updates the status and doesn't reset what was used.
export async function startPlanPeriod(
  db: Db,
  input: {
    userId: string;
    stripeSubscriptionId: string;
    plan: PlanId;
    status: SubscriptionStatus;
    periodStart: Date;
    periodEnd: Date;
    cancelAtPeriodEnd?: boolean;
  },
): Promise<{ subscriptionId: string; reset: boolean }> {
  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.stripeSubscriptionId, input.stripeSubscriptionId))
      .for('update');
    const cancel =
      input.cancelAtPeriodEnd === undefined ? {} : { cancelAtPeriodEnd: input.cancelAtPeriodEnd };

    if (!existing) {
      const [row] = await tx
        .insert(subscriptions)
        .values({
          userId: input.userId,
          stripeSubscriptionId: input.stripeSubscriptionId,
          plan: input.plan,
          status: input.status,
          periodStart: input.periodStart,
          periodEnd: input.periodEnd,
          questionsAllowed: PLANS[input.plan].questionsPerMonth,
          questionsUsed: 0,
          ...cancel,
        })
        .returning({ id: subscriptions.id });
      return { subscriptionId: row!.id, reset: true };
    }

    if (existing.userId !== input.userId) {
      throw new Error(`Subscription ${input.stripeSubscriptionId} belongs to another user`);
    }

    if (existing.periodStart.getTime() === input.periodStart.getTime()) {
      await tx
        .update(subscriptions)
        .set({ status: input.status, ...cancel })
        .where(eq(subscriptions.id, existing.id));
      return { subscriptionId: existing.id, reset: false };
    }

    await tx
      .update(subscriptions)
      .set({
        plan: input.plan,
        status: input.status,
        periodStart: input.periodStart,
        periodEnd: input.periodEnd,
        questionsAllowed: PLANS[input.plan].questionsPerMonth,
        questionsUsed: 0,
        pendingPlan: null,
        ...cancel,
      })
      .where(eq(subscriptions.id, existing.id));
    return { subscriptionId: existing.id, reset: true };
  });
}

// A plan change (D4). Upgrade: now, and this period's questions go up by the difference between
// the plans. Downgrade: saved as pending; startPlanPeriod applies the new plan at renewal.
// Choosing the current plan again cancels a pending downgrade. Safe to call again.
export async function changePlan(
  db: Db,
  input: { stripeSubscriptionId: string; newPlan: PlanId },
): Promise<{ change: PlanChange; questionsAllowed: number }> {
  return db.transaction(async (tx) => {
    const [sub] = await tx
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.stripeSubscriptionId, input.stripeSubscriptionId))
      .for('update');
    if (!sub) throw new Error(`Unknown subscription ${input.stripeSubscriptionId}`);

    if (input.newPlan === sub.plan) {
      if (!sub.pendingPlan) return { change: 'unchanged', questionsAllowed: sub.questionsAllowed };
      await tx.update(subscriptions).set({ pendingPlan: null }).where(eq(subscriptions.id, sub.id));
      return { change: 'downgrade_cancelled', questionsAllowed: sub.questionsAllowed };
    }

    const extra = PLANS[input.newPlan].questionsPerMonth - PLANS[sub.plan].questionsPerMonth;
    if (extra > 0) {
      const questionsAllowed = sub.questionsAllowed + extra;
      await tx
        .update(subscriptions)
        .set({ plan: input.newPlan, questionsAllowed, pendingPlan: null })
        .where(eq(subscriptions.id, sub.id));
      return { change: 'upgraded', questionsAllowed };
    }

    await tx
      .update(subscriptions)
      .set({ pendingPlan: input.newPlan })
      .where(eq(subscriptions.id, sub.id));
    return { change: 'downgrade_scheduled', questionsAllowed: sub.questionsAllowed };
  });
}

// ── Helpers ──────────────────────────────────────────────────────────────────────────────────

// Locks the user's row until the transaction ends; every balance change goes through this.
async function lockUser(tx: Db, userId: string) {
  const [user] = await tx
    .select({ id: users.id, credits: users.credits })
    .from(users)
    .where(eq(users.id, userId))
    .for('update');
  if (!user) throw new Error(`Unknown user ${userId}`);
  return user;
}

// Changes the credit balance and returns the new one. The CHECK constraint stops it going below 0.
async function changeCredits(tx: Db, userId: string, delta: number): Promise<number> {
  const [row] = await tx
    .update(users)
    .set({ credits: sql`${users.credits} + ${delta}` })
    .where(eq(users.id, userId))
    .returning({ credits: users.credits });
  return row!.credits;
}

// The question's time is the same `now` used to pick the bucket, so giveBackQuestion compares it
// with the billing period on one clock.
async function insertQuestion(
  tx: Db,
  values: {
    userId: string;
    question: string;
    paidWith: 'plan' | 'credits';
    subscriptionId: string | null;
    createdAt: Date;
  },
): Promise<string> {
  const [row] = await tx.insert(questions).values(values).returning({ id: questions.id });
  return row!.id;
}

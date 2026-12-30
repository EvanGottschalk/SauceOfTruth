// Accounts in our database: creating a user the first time they're seen, keeping their email,
// phone and wallets in step with Privy, and the account summary GET /api/me returns.
// Server-side only.
import { asc, eq, inArray } from 'drizzle-orm';
import type { PrivyProfile } from '@/lib/auth/privy';
import { getBalance, grantSignupCredits } from '@/lib/credits';
import type { Db } from '@/lib/db/client';
import { users, wallets } from '@/lib/db/schema';
import type { MeResponse } from './contract';

export async function findUserIdByDid(db: Db, privyDid: string): Promise<string | null> {
  const [row] = await db.select({ id: users.id }).from(users).where(eq(users.privyDid, privyDid));
  return row?.id ?? null;
}

// Creates the user if they're new, otherwise updates them, from their Privy profile; replaces
// their wallet list with the profile's; and gives the sign-up grant (once ever). All in one
// transaction. Safe to call any number of times. Returns the user's id.
export async function syncUser(db: Db, privyDid: string, profile: PrivyProfile): Promise<string> {
  return db.transaction(async (tx) => {
    const fields = {
      email: profile.email,
      phone: profile.phone,
      solanaAddress: profile.solanaAddress,
      evmAddress: profile.evmAddress,
    };
    const [user] = await tx
      .insert(users)
      .values({ privyDid, ...fields })
      .onConflictDoUpdate({ target: users.privyDid, set: fields })
      .returning({ id: users.id });
    if (!user) throw new Error(`Could not save user ${privyDid}`);

    // Wallets the user no longer has on Privy (unlinked) are removed.
    const keyOf = (w: { chainType: string; address: string }) => `${w.chainType}:${w.address}`;
    const keep = new Set(profile.wallets.map(keyOf));
    const stored = await tx
      .select({ id: wallets.id, chainType: wallets.chainType, address: wallets.address })
      .from(wallets)
      .where(eq(wallets.userId, user.id));
    const gone = stored.filter((w) => !keep.has(keyOf(w))).map((w) => w.id);
    if (gone.length > 0) await tx.delete(wallets).where(inArray(wallets.id, gone));

    // An address belongs to one account at a time. If Privy moved it to this user, it moves here.
    for (const wallet of profile.wallets) {
      await tx
        .insert(wallets)
        .values({ userId: user.id, ...wallet })
        .onConflictDoUpdate({
          target: [wallets.chainType, wallets.address],
          set: { userId: user.id, embedded: wallet.embedded },
        });
    }

    await grantSignupCredits(tx, user.id);
    return user.id;
  });
}

// The account summary for GET /api/me.
export async function getAccount(db: Db, userId: string, now = new Date()): Promise<MeResponse> {
  const [user] = await db
    .select({
      email: users.email,
      phone: users.phone,
      solanaAddress: users.solanaAddress,
      evmAddress: users.evmAddress,
    })
    .from(users)
    .where(eq(users.id, userId));
  if (!user) throw new Error(`Unknown user ${userId}`);
  const linked = await db
    .select({ chainType: wallets.chainType, address: wallets.address, embedded: wallets.embedded })
    .from(wallets)
    .where(eq(wallets.userId, userId))
    .orderBy(asc(wallets.createdAt), asc(wallets.address));
  const balance = await getBalance(db, userId, now);
  return {
    user: {
      ...user,
      linkedWallets: linked
        .filter((w) => !w.embedded)
        .map(({ chainType, address }) => ({ chainType, address })),
    },
    balance: {
      credits: balance.credits,
      total: balance.total,
      plan: balance.plan && {
        plan: balance.plan.plan,
        questionsLeft: balance.plan.questionsLeft,
        periodEnd: balance.plan.periodEnd.toISOString(),
        usable: balance.plan.usable,
      },
    },
  };
}

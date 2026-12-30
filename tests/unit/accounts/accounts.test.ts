// Accounts (Plan 3, Phase 2): reading a Privy user, saving them in our database, and GET /api/me.
// The database is PGlite with the real migrations; Privy itself is replaced by fakes.
import { eq } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ME_ERROR_STATUS, SIGNUP_GRANT_CREDITS } from '@config/accounts';
import { DATABASE_ENV } from '@config/database';
import { findUserIdByDid, getAccount, syncUser } from '@/lib/accounts';
import type { MeErrorBody, MeResponse } from '@/lib/accounts/contract';
import { bearerToken, profileFromPrivyUser, type PrivyProfile } from '@/lib/auth/privy';
import { startPlanPeriod } from '@/lib/credits';
import { creditLedger, users, wallets } from '@/lib/db/schema';
import { createTestDb, type TestDb } from '../../helpers/testDb';

// Fakes for the route test, set per test. vi.mock is hoisted, so they live in vi.hoisted.
const fake = vi.hoisted(() => ({
  db: null as unknown,
  privyConfigured: true,
  didForToken: {} as Record<string, string>,
  profiles: {} as Record<string, PrivyProfile>,
  profileCalls: 0,
}));
vi.mock('@/lib/db/client', () => ({ getDb: () => fake.db }));
vi.mock('@/lib/auth/privy', async (importOriginal) => {
  const real = await importOriginal<typeof import('@/lib/auth/privy')>();
  return {
    ...real,
    getPrivy: () => (fake.privyConfigured ? {} : null),
    verifyAccessToken: async (_privy: unknown, token: string) => fake.didForToken[token] ?? null,
    fetchProfile: async (_privy: unknown, did: string) => {
      fake.profileCalls++;
      const profile = fake.profiles[did];
      if (!profile) throw new Error('Privy is down');
      return profile;
    },
  };
});
const { GET } = await import('@/app/api/me/route');

const SOL_EMBEDDED = 'So1EmbeddedAddre55xxxxxxxxxxxxxxxxxxxxxxxxx';
const EVM_EMBEDDED = '0xAbCdEf0000000000000000000000000000000001';
const PHANTOM = 'PhantomLinkedAddre55xxxxxxxxxxxxxxxxxxxxxxx';
const METAMASK = '0x00000000000000000000000000000000000000Aa';

function profile(overrides: Partial<PrivyProfile> = {}): PrivyProfile {
  return {
    email: 'sage@example.com',
    phone: null,
    solanaAddress: SOL_EMBEDDED,
    evmAddress: EVM_EMBEDDED.toLowerCase(),
    wallets: [
      { chainType: 'solana', address: SOL_EMBEDDED, embedded: true },
      { chainType: 'ethereum', address: EVM_EMBEDDED.toLowerCase(), embedded: true },
    ],
    ...overrides,
  };
}

let t: TestDb;
beforeAll(async () => {
  t = await createTestDb();
  fake.db = t.db;
});
afterAll(async () => {
  await t.close();
});
beforeEach(async () => {
  await t.reset();
  fake.privyConfigured = true;
  fake.didForToken = {};
  fake.profiles = {};
  fake.profileCalls = 0;
  vi.stubEnv(DATABASE_ENV.url, 'postgres://test');
});
afterEach(() => {
  vi.unstubAllEnvs();
});

// ── Reading a Privy user ─────────────────────────────────────────────────────────────────────

describe('profileFromPrivyUser', () => {
  const base = { verified_at: 1, first_verified_at: 1, latest_verified_at: 1 };
  const embedded = (chain_type: 'solana' | 'ethereum', address: string, wallet_index: number) => ({
    ...base,
    type: 'wallet' as const,
    chain_type,
    address,
    connector_type: 'embedded' as const,
    wallet_client: 'privy' as const,
    wallet_client_type: 'privy' as const,
    wallet_index,
    id: null,
    chain_id: '1',
    delegated: false,
    imported: false,
    recovery_method: 'privy' as const,
    user_can_sign: true,
    public_key: address,
  });

  it('reads the email, the embedded wallets and linked wallets', () => {
    const result = profileFromPrivyUser({
      linked_accounts: [
        { ...base, type: 'email', address: 'sage@example.com' },
        embedded('ethereum', EVM_EMBEDDED, 0),
        embedded('solana', SOL_EMBEDDED, 0),
        {
          ...base,
          type: 'wallet',
          chain_type: 'solana',
          address: PHANTOM,
          wallet_client: 'unknown',
          connector_type: 'solana_adapter',
        },
        {
          ...base,
          type: 'wallet',
          chain_type: 'ethereum',
          address: METAMASK,
          wallet_client: 'unknown',
          connector_type: 'injected',
        },
      ],
    } as never);
    expect(result).toEqual({
      email: 'sage@example.com',
      phone: null,
      solanaAddress: SOL_EMBEDDED,
      evmAddress: EVM_EMBEDDED.toLowerCase(), // EVM addresses are stored lowercase
      wallets: [
        { chainType: 'ethereum', address: EVM_EMBEDDED.toLowerCase(), embedded: true },
        { chainType: 'solana', address: SOL_EMBEDDED, embedded: true },
        { chainType: 'solana', address: PHANTOM, embedded: false }, // Solana keeps its case
        { chainType: 'ethereum', address: METAMASK.toLowerCase(), embedded: false },
      ],
    });
  });

  it('uses the Google email when there is no email login, and reads the phone', () => {
    const result = profileFromPrivyUser({
      linked_accounts: [
        { ...base, type: 'google_oauth', email: 'g@example.com', name: null, subject: 's' },
        { ...base, type: 'phone', phoneNumber: '+15555550100' },
      ],
    } as never);
    expect(result.email).toBe('g@example.com');
    expect(result.phone).toBe('+15555550100');
    expect(result.solanaAddress).toBeNull();
    expect(result.wallets).toEqual([]);
  });

  it('picks the first embedded wallet (lowest index) as the main one', () => {
    const second = '0x0000000000000000000000000000000000000002';
    const result = profileFromPrivyUser({
      linked_accounts: [embedded('ethereum', second, 1), embedded('ethereum', EVM_EMBEDDED, 0)],
    } as never);
    expect(result.evmAddress).toBe(EVM_EMBEDDED.toLowerCase());
    expect(result.wallets).toHaveLength(2);
  });
});

describe('bearerToken', () => {
  it('reads `Authorization: Bearer <token>` and nothing else', () => {
    expect(bearerToken(new Headers({ authorization: 'Bearer abc.def' }))).toBe('abc.def');
    expect(bearerToken(new Headers({ authorization: 'Basic abc' }))).toBeNull();
    expect(bearerToken(new Headers({ authorization: 'Bearer ' }))).toBeNull();
    expect(bearerToken(new Headers())).toBeNull();
  });
});

// ── Saving users ─────────────────────────────────────────────────────────────────────────────

describe('syncUser', () => {
  it('creates the user with their wallets and gives the sign-up grant once', async () => {
    const id = await syncUser(t.db, 'did:privy:a', profile());
    await syncUser(t.db, 'did:privy:a', profile()); // Again: same user, no second grant
    expect(await findUserIdByDid(t.db, 'did:privy:a')).toBe(id);
    const [user] = await t.db.select().from(users).where(eq(users.id, id));
    expect(user).toMatchObject({ email: 'sage@example.com', credits: SIGNUP_GRANT_CREDITS });
    const grants = await t.db.select().from(creditLedger).where(eq(creditLedger.userId, id));
    expect(grants).toHaveLength(1);
    expect(await t.db.select().from(wallets).where(eq(wallets.userId, id))).toHaveLength(2);
  });

  it('adds linked wallets, removes unlinked ones and updates the email', async () => {
    const withPhantom = profile({
      wallets: [...profile().wallets, { chainType: 'solana', address: PHANTOM, embedded: false }],
    });
    const id = await syncUser(t.db, 'did:privy:a', withPhantom);
    expect(await t.db.select().from(wallets).where(eq(wallets.userId, id))).toHaveLength(3);

    await syncUser(t.db, 'did:privy:a', profile({ email: 'new@example.com' }));
    const rows = await t.db.select().from(wallets).where(eq(wallets.userId, id));
    expect(rows.map((w) => w.address).sort()).toEqual(
      [SOL_EMBEDDED, EVM_EMBEDDED.toLowerCase()].sort(),
    );
    const [user] = await t.db.select().from(users).where(eq(users.id, id));
    expect(user?.email).toBe('new@example.com');
  });

  it('moves a wallet to the account Privy now links it to', async () => {
    const linked = {
      chainType: 'ethereum' as const,
      address: METAMASK.toLowerCase(),
      embedded: false,
    };
    const a = await syncUser(t.db, 'did:privy:a', profile({ wallets: [linked] }));
    const b = await syncUser(t.db, 'did:privy:b', profile({ wallets: [linked] }));
    const [row] = await t.db.select().from(wallets).where(eq(wallets.address, linked.address));
    expect(row?.userId).toBe(b);
    expect(row?.userId).not.toBe(a);
  });

  it('summarizes the account: linked wallets only, credits and the plan', async () => {
    const id = await syncUser(
      t.db,
      'did:privy:a',
      profile({
        wallets: [...profile().wallets, { chainType: 'solana', address: PHANTOM, embedded: false }],
      }),
    );
    const now = new Date('2027-01-15T12:00:00Z');
    await startPlanPeriod(t.db, {
      userId: id,
      stripeSubscriptionId: 'sub_1',
      plan: 'basic',
      status: 'active',
      periodStart: new Date('2027-01-01T00:00:00Z'),
      periodEnd: new Date('2027-02-01T00:00:00Z'),
    });
    const account = await getAccount(t.db, id, now);
    expect(account.user.linkedWallets).toEqual([{ chainType: 'solana', address: PHANTOM }]);
    expect(account.balance).toMatchObject({ credits: SIGNUP_GRANT_CREDITS, total: 93 });
    expect(account.balance.plan).toMatchObject({
      plan: 'basic',
      questionsLeft: 90,
      periodEnd: '2027-02-01T00:00:00.000Z',
      usable: true,
    });
  });
});

// ── GET /api/me ──────────────────────────────────────────────────────────────────────────────

function meRequest(token?: string, refresh = false) {
  return new Request(`http://localhost/api/me${refresh ? '?refresh=1' : ''}`, {
    headers: token ? { authorization: `Bearer ${token}` } : {},
  });
}

describe('GET /api/me', () => {
  it('needs a valid access token', async () => {
    expect((await GET(meRequest())).status).toBe(ME_ERROR_STATUS.unauthorized);
    const bad = await GET(meRequest('forged'));
    expect(bad.status).toBe(ME_ERROR_STATUS.unauthorized);
    expect(((await bad.json()) as MeErrorBody).error.code).toBe('unauthorized');
  });

  it('says accounts are not set up without Privy keys or a database', async () => {
    fake.privyConfigured = false;
    expect((await GET(meRequest('t'))).status).toBe(ME_ERROR_STATUS.not_configured);
    fake.privyConfigured = true;
    vi.stubEnv(DATABASE_ENV.url, '');
    expect((await GET(meRequest('t'))).status).toBe(ME_ERROR_STATUS.not_configured);
  });

  it('creates a new user on first call, then reads only the database', async () => {
    fake.didForToken.t = 'did:privy:a';
    fake.profiles['did:privy:a'] = profile();
    const first = await GET(meRequest('t'));
    expect(first.status).toBe(200);
    expect(first.headers.get('cache-control')).toContain('no-store');
    const body = (await first.json()) as MeResponse;
    expect(body.user).toMatchObject({ email: 'sage@example.com', solanaAddress: SOL_EMBEDDED });
    expect(body.balance.total).toBe(SIGNUP_GRANT_CREDITS);

    await GET(meRequest('t'));
    expect(fake.profileCalls).toBe(1); // No Privy call without ?refresh
    await GET(meRequest('t', true));
    expect(fake.profileCalls).toBe(2);
  });

  it('still answers for a known user when Privy is down, but not for a new one', async () => {
    fake.didForToken.t = 'did:privy:a';
    fake.profiles['did:privy:a'] = profile();
    await GET(meRequest('t'));
    delete fake.profiles['did:privy:a'];
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect((await GET(meRequest('t', true))).status).toBe(200);

    fake.didForToken.u = 'did:privy:new';
    expect((await GET(meRequest('u'))).status).toBe(ME_ERROR_STATUS.internal);
    vi.restoreAllMocks();
  });
});

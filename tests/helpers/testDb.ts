// An in-memory Postgres (PGlite) with the app's real migrations applied, for unit tests.
// Same SQL as Neon, so constraints, indexes and row locks behave as in production. (PGlite has a
// single connection, so concurrent transactions run one after another rather than truly at once.)
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { DB_MIGRATIONS_FOLDER } from '@config/database';
import type { Db } from '@/lib/db/client';
import * as schema from '@/lib/db/schema';

export interface TestDb {
  db: Db;
  client: PGlite;
  reset(): Promise<void>; // Empties every table
  close(): Promise<void>;
}

const TABLES = [
  'credit_ledger',
  'payments',
  'crypto_quotes',
  'questions',
  'subscriptions',
  'wallets',
  'users',
];

export async function createTestDb(): Promise<TestDb> {
  const client = new PGlite();
  const pglite = drizzle({ client, schema });
  await migrate(pglite, { migrationsFolder: DB_MIGRATIONS_FOLDER });
  return {
    db: pglite,
    client,
    reset: async () => {
      await client.exec(`TRUNCATE ${TABLES.join(', ')} CASCADE`);
    },
    close: () => client.close(),
  };
}

export async function createUser(db: Db, privyDid = `did:privy:${crypto.randomUUID()}`) {
  const [user] = await db.insert(schema.users).values({ privyDid }).returning();
  return user!;
}

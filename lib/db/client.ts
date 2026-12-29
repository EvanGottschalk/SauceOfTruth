// The database connection (Neon Postgres over its serverless driver, through Drizzle).
// Server-side only. One pool per server instance, created on first use.
import { Pool } from '@neondatabase/serverless';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import { drizzle } from 'drizzle-orm/neon-serverless';
import { DATABASE_ENV, DB_POOL } from '@config/database';
import * as schema from './schema';

// Any Drizzle Postgres database or transaction with our schema: Neon in the app, PGlite in tests.
// Code that touches the database takes a `Db`, so tests can pass their own.
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

let instance: Db | undefined;

export function getDb(env: NodeJS.ProcessEnv = process.env): Db {
  if (instance) return instance;
  const connectionString = env[DATABASE_ENV.url];
  if (!connectionString) {
    throw new Error(`${DATABASE_ENV.url} is not set. See .env.example.`);
  }
  const pool = new Pool({ connectionString, ...DB_POOL });
  instance = drizzle({ client: pool, schema });
  return instance;
}

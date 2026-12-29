// drizzle-kit settings: `yarn db:generate` writes SQL migrations from lib/db/schema.ts, and
// `yarn db:migrate` applies them to the database in DATABASE_URL.
import { defineConfig } from 'drizzle-kit';
import {
  DATABASE_ENV,
  DB_MIGRATIONS_FOLDER,
  DB_SCHEMA_PATH,
  LOCAL_ENV_FILE,
} from './config/database';

// Locally, the connection string lives in .env.local. On Vercel it's already in the environment.
try {
  process.loadEnvFile(LOCAL_ENV_FILE);
} catch {
  // No local env file: use the environment as it is
}

export default defineConfig({
  dialect: 'postgresql',
  schema: DB_SCHEMA_PATH,
  out: DB_MIGRATIONS_FOLDER,
  dbCredentials: { url: process.env[DATABASE_ENV.url] ?? '' },
  strict: true,
});

// GET /api/me: the logged-in user's account (contract in lib/accounts/contract.ts).
// The browser sends its Privy access token as `Authorization: Bearer <token>`. The first call
// for a new user creates their row and gives the sign-up grant. With ?refresh=1 the user's
// email, phone and wallets are reloaded from Privy; otherwise only the database is read.
import { JSON_HEADERS } from '@config/api';
import {
  ME_ERROR_STATUS,
  ME_LOG_EVENTS,
  ME_REFRESH_PARAM,
  type MeErrorCode,
} from '@config/accounts';
import { DATABASE_ENV } from '@config/database';
import { ME_ERROR_TEXT } from '@config/ui_text';
import { findUserIdByDid, getAccount, syncUser } from '@/lib/accounts';
import type { MeErrorBody } from '@/lib/accounts/contract';
import { bearerToken, fetchProfile, getPrivy, verifyAccessToken } from '@/lib/auth/privy';
import { getDb } from '@/lib/db/client';

// Account data is per user: never cached by the browser or a CDN.
const NO_STORE = { 'Cache-Control': 'private, no-store' } as const;

function jsonError(code: MeErrorCode): Response {
  const body: MeErrorBody = { error: { code, message: ME_ERROR_TEXT[code] } };
  return new Response(JSON.stringify(body), {
    status: ME_ERROR_STATUS[code],
    headers: { ...JSON_HEADERS, ...NO_STORE },
  });
}

export async function GET(request: Request): Promise<Response> {
  const token = bearerToken(request.headers);
  if (!token) return jsonError('unauthorized');
  const privy = getPrivy();
  if (!privy || !process.env[DATABASE_ENV.url]) return jsonError('not_configured');

  try {
    const did = await verifyAccessToken(privy, token);
    if (!did) return jsonError('unauthorized');

    const db = getDb();
    const refresh = new URL(request.url).searchParams.has(ME_REFRESH_PARAM);
    let userId = await findUserIdByDid(db, did);
    if (!userId || refresh) {
      try {
        userId = await syncUser(db, did, await fetchProfile(privy, did));
      } catch (error) {
        // A known user can still be shown from the database if Privy's API is down.
        if (!userId) throw error;
        console.error(JSON.stringify({ event: ME_LOG_EVENTS.refreshFailed, error: String(error) }));
      }
    }

    return new Response(JSON.stringify(await getAccount(db, userId)), {
      headers: { ...JSON_HEADERS, ...NO_STORE },
    });
  } catch (error) {
    console.error(JSON.stringify({ event: ME_LOG_EVENTS.failed, error: String(error) }));
    return jsonError('internal');
  }
}

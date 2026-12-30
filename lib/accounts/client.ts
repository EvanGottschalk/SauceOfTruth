// Calls GET /api/me from the browser with the user's Privy access token.
import { AUTH_HEADER, BEARER_PREFIX, ME_REFRESH_PARAM, ME_ROUTE } from '@config/accounts';
import type { MeResponse } from './contract';

// The account, or null if there's no token or the request failed.
export async function fetchMe(
  getAccessToken: () => Promise<string | null>,
  refresh: boolean,
): Promise<MeResponse | null> {
  try {
    const token = await getAccessToken();
    if (!token) return null;
    const url = refresh ? `${ME_ROUTE}?${ME_REFRESH_PARAM}=1` : ME_ROUTE;
    const response = await fetch(url, {
      headers: { [AUTH_HEADER]: `${BEARER_PREFIX}${token}` },
      cache: 'no-store',
    });
    if (!response.ok) return null;
    return (await response.json()) as MeResponse;
  } catch {
    return null;
  }
}

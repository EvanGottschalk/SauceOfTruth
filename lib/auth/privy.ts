// Privy on the server: verifying the access token a browser sends, and reading a user's email,
// phone and wallets from Privy's API. Server-side only (it uses PRIVY_APP_SECRET).
// The access token is a short-lived JWT signed by Privy; it's checked locally against the app's
// public keys (fetched once and cached by the SDK), so verifying costs no API call. Reading the
// profile is an API call, made only on GET /api/me?refresh=1.
import { InvalidAuthTokenError, PrivyClient, type User } from '@privy-io/node';
import { AUTH_HEADER, BEARER_PREFIX, PRIVY_ENV } from '@config/accounts';
import type { WalletChainType } from '@config/database';

export interface ProfileWallet {
  chainType: WalletChainType;
  address: string; // EVM lowercase; Solana as given
  embedded: boolean; // Made by Privy at sign-up (true) or linked by the user (false)
}

export interface PrivyProfile {
  email: string | null; // The email login, or the Google account's email
  phone: string | null;
  solanaAddress: string | null; // The embedded Solana wallet
  evmAddress: string | null; // The embedded EVM wallet (Ethereum and Base)
  wallets: ProfileWallet[]; // Every embedded and linked wallet
}

let instance: PrivyClient | undefined;

// The Privy client, or null when PRIVY_APP_ID or PRIVY_APP_SECRET isn't set.
export function getPrivy(env: NodeJS.ProcessEnv = process.env): PrivyClient | null {
  if (instance) return instance;
  const appId = env[PRIVY_ENV.appId];
  const appSecret = env[PRIVY_ENV.appSecret];
  if (!appId || !appSecret) return null;
  instance = new PrivyClient({ appId, appSecret });
  return instance;
}

// The token from `Authorization: Bearer <token>`, or null.
export function bearerToken(headers: Headers): string | null {
  const value = headers.get(AUTH_HEADER);
  if (!value?.startsWith(BEARER_PREFIX)) return null;
  const token = value.slice(BEARER_PREFIX.length).trim();
  return token.length > 0 ? token : null;
}

// The Privy user id (a DID, "did:privy:…") the token was issued to, or null if the token is
// invalid or expired. Other failures (such as Privy's key endpoint being unreachable) throw.
export async function verifyAccessToken(privy: PrivyClient, token: string): Promise<string | null> {
  try {
    const claims = await privy.utils().auth().verifyAccessToken(token);
    return claims.user_id;
  } catch (error) {
    if (error instanceof InvalidAuthTokenError) return null;
    throw error;
  }
}

export async function fetchProfile(privy: PrivyClient, did: string): Promise<PrivyProfile> {
  return profileFromPrivyUser(await privy.users()._get(did));
}

// Picks what we store out of a Privy user. Pure, so it's unit-tested.
export function profileFromPrivyUser(user: Pick<User, 'linked_accounts'>): PrivyProfile {
  let email: string | null = null;
  let googleEmail: string | null = null;
  let phone: string | null = null;
  const wallets: ProfileWallet[] = [];
  // Embedded wallets are numbered; the first one (lowest index) is the account's main wallet.
  const primary: Record<WalletChainType, { address: string; index: number } | null> = {
    solana: null,
    ethereum: null,
  };

  for (const account of user.linked_accounts) {
    if (account.type === 'email') email = account.address;
    else if (account.type === 'google_oauth') googleEmail = account.email;
    else if (account.type === 'phone') phone = account.phoneNumber ?? account.number ?? null;
    else if (account.type === 'wallet') {
      if (account.chain_type !== 'solana' && account.chain_type !== 'ethereum') continue;
      const chainType = account.chain_type;
      const address = normalizeAddress(chainType, account.address);
      const embedded = account.connector_type === 'embedded';
      if (wallets.some((w) => w.chainType === chainType && w.address === address)) continue;
      wallets.push({ chainType, address, embedded });
      if (embedded && 'wallet_index' in account) {
        const current = primary[chainType];
        if (!current || account.wallet_index < current.index) {
          primary[chainType] = { address, index: account.wallet_index };
        }
      }
    }
  }

  return {
    email: email ?? googleEmail,
    phone,
    solanaAddress: primary.solana?.address ?? null,
    evmAddress: primary.ethereum?.address ?? null,
    wallets,
  };
}

// EVM addresses are case-insensitive (mixed case is only a checksum), so they're compared and
// stored lowercase. Solana addresses are case-sensitive.
export function normalizeAddress(chainType: WalletChainType, address: string): string {
  return chainType === 'ethereum' ? address.toLowerCase() : address;
}

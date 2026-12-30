'use client';
// Accounts in the browser: Privy's provider (login modal, embedded wallets, wallet linking) and
// the account state every component reads through useAccount(). Wraps the whole app in
// app/layout.tsx. Without a Privy app ID (not set on the server), accounts are shown as
// unavailable and nothing from Privy loads.
import { PrivyProvider, usePrivy, type PrivyClientConfig } from '@privy-io/react-auth';
import { toSolanaWalletConnectors } from '@privy-io/react-auth/solana';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  EMBEDDED_WALLETS,
  LINKABLE_WALLET_CHAINS,
  LINKABLE_WALLETS,
  LOGIN_METHODS,
  PRIVY_APPEARANCE,
  SIGNUP_GRANT_CREDITS,
} from '@config/accounts';
import { ACCOUNT_TEXT } from '@config/ui_text';
import { THEME_COLORS } from '@config/ui_config';
import { AccountContext, LOGGED_OUT, UNAVAILABLE, type AccountState } from '@/hooks/useAccount';
import { fetchMe } from '@/lib/accounts/client';
import type { MeResponse } from '@/lib/accounts/contract';

interface AccountProviderProps {
  appId: string | null; // PRIVY_APP_ID, passed in by the server layout
  children: ReactNode;
}

export function AccountProvider({ appId, children }: AccountProviderProps) {
  if (!appId) {
    return <AccountContext.Provider value={UNAVAILABLE}>{children}</AccountContext.Provider>;
  }
  return (
    <PrivyAccountProvider appId={appId}>
      <AccountStateProvider>{children}</AccountStateProvider>
    </PrivyAccountProvider>
  );
}

function PrivyAccountProvider({ appId, children }: { appId: string; children: ReactNode }) {
  // Lets users link Solana wallets (Phantom, Solflare…) as well as EVM ones. Made once.
  const [solanaConnectors] = useState(() => toSolanaWalletConnectors());
  const config = useMemo<PrivyClientConfig>(
    () => ({
      loginMethods: [...LOGIN_METHODS],
      embeddedWallets: {
        ethereum: { createOnLogin: EMBEDDED_WALLETS.ethereum.createOnLogin },
        solana: { createOnLogin: EMBEDDED_WALLETS.solana.createOnLogin },
      },
      externalWallets: { solana: { connectors: solanaConnectors } },
      appearance: {
        theme: THEME_COLORS[PRIVY_APPEARANCE.theme],
        accentColor: THEME_COLORS[PRIVY_APPEARANCE.accentColor],
        landingHeader: ACCOUNT_TEXT.privyLandingHeader,
        loginMessage: ACCOUNT_TEXT.privyLoginMessage(SIGNUP_GRANT_CREDITS),
        walletList: [...LINKABLE_WALLETS],
        walletChainType: LINKABLE_WALLET_CHAINS,
      },
    }),
    [solanaConnectors],
  );
  return (
    <PrivyProvider appId={appId} config={config}>
      {children}
    </PrivyProvider>
  );
}

// A fingerprint of the Privy user's logins and wallets. When it changes (logging in, the
// embedded wallets being created just after sign-up, linking or unlinking a wallet), the
// account is reloaded with ?refresh=1 so our database matches Privy.
function linkedAccountsKey(user: ReturnType<typeof usePrivy>['user']): string | null {
  if (!user) return null;
  const parts = user.linkedAccounts.map((a) => `${a.type}:${'address' in a ? a.address : ''}`);
  return `${user.id}|${parts.sort().join(',')}`;
}

function AccountStateProvider({ children }: { children: ReactNode }) {
  const { ready, authenticated, user, login, logout, linkWallet, getAccessToken } = usePrivy();
  const key = ready && authenticated ? linkedAccountsKey(user) : null;
  // Each answer is saved with the login it was fetched for, so after logging out (or in as
  // someone else) an old answer is never shown.
  const [loaded, setLoaded] = useState<{ key: string; me: MeResponse | null } | null>(null);
  const requestId = useRef(0); // Only the newest request's answer is kept

  const load = useCallback(
    async (forKey: string, refresh: boolean) => {
      const id = ++requestId.current;
      const result = await fetchMe(getAccessToken, refresh);
      if (id !== requestId.current) return;
      setLoaded({ key: forKey, me: result });
    },
    [getAccessToken],
  );

  useEffect(() => {
    if (key) void load(key, true);
  }, [key, load]);

  const current = loaded && loaded.key === key ? loaded : null;
  const me = current?.me ?? null;
  const meError = current !== null && current.me === null;

  const value = useMemo<AccountState>(() => {
    if (!ready) return { ...LOGGED_OUT, ready: false };
    return {
      available: true,
      ready: true,
      loggedIn: authenticated,
      me: authenticated ? me : null,
      meError: authenticated && meError,
      logIn: () => login(),
      logOut: () => logout(),
      linkWallet: () => linkWallet({ walletChainType: LINKABLE_WALLET_CHAINS }),
      refresh: async () => {
        if (key) await load(key, false);
      },
    };
  }, [ready, authenticated, key, me, meError, login, logout, linkWallet, load]);

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

'use client';
// The visitor's account state, provided by components/account/AccountProvider.tsx (Privy login
// plus GET /api/me). Everything that shows only to logged-in users reads it from here.
import { createContext, useContext } from 'react';
import type { MeResponse } from '@/lib/accounts/contract';

export interface AccountState {
  available: boolean; // False when the server has no Privy app ID: Sign Up / Log In are disabled
  ready: boolean; // False until Privy has checked for an existing session
  loggedIn: boolean;
  me: MeResponse | null; // The account from GET /api/me; null while loading or logged out
  meError: boolean; // GET /api/me failed
  logIn: () => void; // Opens Privy's modal (it handles both sign-up and log-in)
  logOut: () => Promise<void>;
  linkWallet: () => void; // Opens Privy's link-wallet modal
  refresh: () => Promise<void>; // Reloads the account (e.g. after a question is asked)
}

const noop = () => {};
const noopAsync = async () => {};

export const LOGGED_OUT: AccountState = {
  available: true,
  ready: true,
  loggedIn: false,
  me: null,
  meError: false,
  logIn: noop,
  logOut: noopAsync,
  linkWallet: noop,
  refresh: noopAsync,
};

export const UNAVAILABLE: AccountState = { ...LOGGED_OUT, available: false };

export const AccountContext = createContext<AccountState>(UNAVAILABLE);

export function useAccount(): AccountState {
  return useContext(AccountContext);
}

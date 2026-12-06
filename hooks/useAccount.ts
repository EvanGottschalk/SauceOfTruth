// The visitor's account state. Accounts don't exist yet, so everyone is logged out. When
// sign-in is built, this hook is where the real session gets read; everything that shows
// only to logged-in users (such as the Past Prophecies button) already reads it from here.
export interface AccountState {
  loggedIn: boolean;
}

const LOGGED_OUT: AccountState = { loggedIn: false };

export function useAccount(): AccountState {
  return LOGGED_OUT;
}

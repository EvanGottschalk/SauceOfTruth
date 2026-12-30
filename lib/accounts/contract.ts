// What GET /api/me returns. Shared by the route (server) and useAccount (browser), so it holds
// types only: nothing here touches the database.
import type { WalletChainType } from '@config/database';
import type { MeErrorCode } from '@config/accounts';
import type { PlanId } from '@config/pricing';

export interface MeWallet {
  chainType: WalletChainType;
  address: string;
}

export interface MePlan {
  plan: PlanId;
  questionsLeft: number; // This billing period
  periodEnd: string; // ISO date: when the period ends (renewal, or the end of a cancelled plan)
  usable: boolean; // False while a renewal payment has failed
}

export interface MeResponse {
  user: {
    email: string | null;
    phone: string | null;
    solanaAddress: string | null; // Embedded Solana wallet
    evmAddress: string | null; // Embedded EVM wallet (Ethereum and Base)
    linkedWallets: MeWallet[]; // Wallets the user linked themselves
  };
  balance: {
    credits: number; // Sign-up grant + top-ups (never expire)
    plan: MePlan | null;
    total: number; // Questions the user can ask right now
  };
}

export interface MeErrorBody {
  error: { code: MeErrorCode; message: string };
}

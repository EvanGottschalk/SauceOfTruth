// Crypto payment settings. Consumed by lib/payments/ (server-side only), once Plan 3's Phase 5
// (crypto top-ups) is built. See docs/dev_notes/Plans/3 - User Accounts & Payments.md.

// Treasury addresses: where crypto top-up payments are sent, one per mainnet. These are PUBLIC
// addresses only. No private key is ever stored in the app.
// Ethereum and Base use the same EVM address; Solana uses its own address.
export const TREASURY_ADDRESSES = {
  ethereumMainnet: '0x249a45cbf2a362DbB1506e49a2DC194A8127aD3C',
  baseMainnet: '0x249a45cbf2a362DbB1506e49a2DC194A8127aD3C',
  solanaMainnet: 'A6H5LQd2c6DMbrbxJudBQKHC2WmTgJ13FUyFoBpmHfd3',
} as const;

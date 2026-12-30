// Security settings: text sanitizing, /api/ask request checks, and the HTTP security headers
// sent with every response (applied in next.config.ts).

// Removed from all untrusted text (questions, model answers, Zot's text): ASCII control
// characters (tab and newlines are kept) and Unicode direction overrides, which can make text
// display differently from what it actually says.
export const UNSAFE_TEXT_PATTERN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F‪-‮⁦-⁩]/g;

// /api/ask accepts only JSON bodies up to this size. A question is at most 300 characters, so
// this leaves plenty of room.
export const MAX_REQUEST_BODY_BYTES = 4_096;
export const REQUIRED_CONTENT_TYPE = 'application/json';

// Hosts Privy's login and wallets need (docs.privy.io → Security → Content Security Policy,
// checked 2026-12-29). Re-check after upgrading @privy-io/react-auth.
const PRIVY_CSP = {
  // Privy's API, WalletConnect and Coinbase Wallet relays, Privy's RPC provider (embedded
  // wallets), WalletConnect's wallet list
  connect: [
    'https://auth.privy.io',
    'wss://relay.walletconnect.com',
    'wss://relay.walletconnect.org',
    'wss://www.walletlink.org',
    'https://*.rpc.privy.systems',
    'https://explorer-api.walletconnect.com',
  ],
  // Privy's iframe (embedded wallets), WalletConnect's verify iframes, Cloudflare Turnstile
  // (Privy's bot check)
  frame: [
    'https://auth.privy.io',
    'https://verify.walletconnect.com',
    'https://verify.walletconnect.org',
    'https://challenges.cloudflare.com',
  ],
  script: ['https://challenges.cloudflare.com'],
  // Wallet and login-method icons in Privy's modal are loaded from other hosts
  img: ['https:'],
} as const;

// HTTP headers. Each value is a plain string, as Next.js `headers()` expects.
const CONTENT_SECURITY_POLICY = {
  production: [
    "default-src 'self'",
    // Next.js inlines small scripts and styles. 'unsafe-inline' keeps the pages static (a nonce
    // would force every page to render per request).
    `script-src 'self' 'unsafe-inline' ${PRIVY_CSP.script.join(' ')}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${PRIVY_CSP.img.join(' ')}`,
    "font-src 'self'",
    `connect-src 'self' ${PRIVY_CSP.connect.join(' ')}`,
    `frame-src ${PRIVY_CSP.frame.join(' ')}`,
    `child-src ${PRIVY_CSP.frame.join(' ')}`,
    "worker-src 'self'",
    "manifest-src 'self'",
    "media-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    'upgrade-insecure-requests',
  ],
  // `next dev` also needs eval (fast refresh) and websockets (hot reload)
  developmentExtras: { scriptSrc: "'unsafe-eval'", connectSrc: 'ws: wss:' },
} as const;

export function contentSecurityPolicy(nodeEnv: string | undefined): string {
  const isDev = nodeEnv === 'development';
  return CONTENT_SECURITY_POLICY.production
    .filter((d) => !(isDev && d === 'upgrade-insecure-requests'))
    .map((d) => {
      if (!isDev) return d;
      const { scriptSrc, connectSrc } = CONTENT_SECURITY_POLICY.developmentExtras;
      if (d.startsWith('script-src')) return `${d} ${scriptSrc}`;
      if (d.startsWith('connect-src')) return `${d} ${connectSrc}`;
      return d;
    })
    .join('; ');
}

export function securityHeaders(nodeEnv: string | undefined): { key: string; value: string }[] {
  return [
    { key: 'Content-Security-Policy', value: contentSecurityPolicy(nodeEnv) },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
    { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  ];
}

// Applied to every path.
export const SECURITY_HEADERS_SOURCE = '/:path*';

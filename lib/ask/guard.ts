// Checks on an /api/ask request before anything else runs. Pure functions of the request, so
// they're unit-tested.
import { MAX_REQUEST_BODY_BYTES, REQUIRED_CONTENT_TYPE } from '@config/security';

// Requiring JSON means a browser on another website can't send the request as a "simple"
// request: it must ask permission first (a CORS preflight), which this API never grants.
export function hasJsonContentType(headers: Headers): boolean {
  return (headers.get('content-type') ?? '').toLowerCase().startsWith(REQUIRED_CONTENT_TYPE);
}

// Browsers send `Origin` with every POST. When it's there, it must be this site, so other
// websites can't spend the council's budget through their visitors' browsers. Requests without
// it (curl, servers) are allowed; the rate limits still apply to them.
export function isSameOrigin(headers: Headers): boolean {
  const origin = headers.get('origin');
  if (!origin) return true;
  const host = headers.get('x-forwarded-host') ?? headers.get('host');
  try {
    return host !== null && new URL(origin).host === host;
  } catch {
    return false; // Unparseable origin (e.g. "null" from a sandboxed frame)
  }
}

export type BodyRead = { ok: true; body: unknown } | { ok: false; reason: 'too_large' | 'invalid' };

// Reads a JSON body of at most MAX_REQUEST_BODY_BYTES.
export async function readJsonBody(request: Request): Promise<BodyRead> {
  const declared = Number(request.headers.get('content-length'));
  if (declared > MAX_REQUEST_BODY_BYTES) return { ok: false, reason: 'too_large' };
  let text: string;
  try {
    text = await request.text();
  } catch {
    return { ok: false, reason: 'invalid' };
  }
  if (new TextEncoder().encode(text).length > MAX_REQUEST_BODY_BYTES) {
    return { ok: false, reason: 'too_large' };
  }
  try {
    return { ok: true, body: JSON.parse(text) as unknown };
  } catch {
    return { ok: false, reason: 'invalid' };
  }
}

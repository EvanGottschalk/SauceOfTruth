// POST /api/ask: { question } → a Server-Sent Events stream (contract in config/api.ts).
// Validation and rate-limit errors are plain JSON responses, returned before the stream starts.
import { ASK_ERROR_STATUS, JSON_HEADERS, RETRY_AFTER_HEADER, SSE_HEADERS } from '@config/api';
import { QUESTION_LIMITS } from '@config/limits';
import { ASK_ERROR_TEXT } from '@config/ui_text';
import { parseAskRequest, type AskErrorCode, type SendAskEvent } from '@/lib/ask/contract';
import { hasJsonContentType, isSameOrigin, readJsonBody } from '@/lib/ask/guard';
import { checkLimits, clientIp, hashIp } from '@/lib/ask/rateLimit';
import { runAsk } from '@/lib/ask/run';
import { encodeSSE } from '@/lib/ask/sse';

function jsonError(
  code: keyof typeof ASK_ERROR_STATUS & AskErrorCode,
  message: string,
  extraHeaders: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify({ error: { code, message } }), {
    status: ASK_ERROR_STATUS[code],
    headers: { ...JSON_HEADERS, ...extraHeaders },
  });
}

export async function POST(request: Request): Promise<Response> {
  if (!isSameOrigin(request.headers)) return jsonError('forbidden', ASK_ERROR_TEXT.forbidden);
  if (!hasJsonContentType(request.headers)) {
    return jsonError('invalid_input', ASK_ERROR_TEXT.invalidBody);
  }
  const read = await readJsonBody(request);
  if (!read.ok && read.reason === 'too_large') {
    return jsonError('too_large', ASK_ERROR_TEXT.tooLong(QUESTION_LIMITS.maxChars));
  }
  const parsed = parseAskRequest(read.ok ? read.body : undefined);
  if (!parsed.ok) return jsonError('invalid_input', parsed.message);

  const ipHash = hashIp(clientIp(request.headers));
  const limit = await checkLimits(ipHash);
  if (!limit.ok) {
    if (limit.code === 'daily_cap') return jsonError('daily_cap', ASK_ERROR_TEXT.dailyCap);
    return jsonError('rate_limited', ASK_ERROR_TEXT.rateLimited(limit.retryAfterSeconds), {
      [RETRY_AFTER_HEADER]: String(limit.retryAfterSeconds),
    });
  }

  const encoder = new TextEncoder();
  const abort = new AbortController();
  request.signal.addEventListener('abort', () => abort.abort());

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;
      const send: SendAskEvent = (event, data) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(encodeSSE(event, data)));
        } catch {
          closed = true; // The client went away
        }
      };
      void runAsk(parsed.question, send, {
        signal: abort.signal,
        ipHash,
        warnings: limit.warning ? [limit.warning] : undefined,
      }).finally(() => {
        if (closed) return;
        closed = true;
        controller.close();
      });
    },
    cancel() {
      abort.abort();
    },
  });

  return new Response(stream, { headers: SSE_HEADERS });
}

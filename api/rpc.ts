/**
 * Mainnet RPC proxy for reading a wallet's tokens (Vercel Edge Function).
 *
 * The browser posts the JSON-RPC call here instead of to a public RPC, which
 * would refuse it (see api/_lib/rpc.ts). Set SOLANA_RPC to a private
 * endpoint to keep its key off the client.
 */
import { forward, isAllowedCall, MAX_BODY, upstreams } from './_lib/rpc';

declare const process: { env: Record<string, string | undefined> };

export const config = { runtime: 'edge' };

const headers = { 'content-type': 'application/json', 'cache-control': 'no-store' };
const reject = (status: number, message: string) => new Response(JSON.stringify({ error: message }), { status, headers });

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') return reject(405, 'Method not allowed');

  const text = await req.text();
  if (text.length > MAX_BODY) return reject(413, 'Request too large');
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return reject(400, 'Invalid JSON');
  }
  if (!isAllowedCall(body)) return reject(403, 'Only token balance reads are proxied');

  const upstream = await forward(text, upstreams(process.env));
  const out: Record<string, string> = { ...headers };
  const retryAfter = upstream.headers.get('retry-after');
  if (retryAfter) out['retry-after'] = retryAfter;
  return new Response(upstream.body, { status: upstream.status, headers: out });
}

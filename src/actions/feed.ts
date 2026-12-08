import { shortAddr } from '../pet/engine';
import { seasonAt } from '../season/calendar';
import type { FanCounts } from '../season/score';
import { parseMemo, type ActionKind } from './memo';
import { fmtSol } from './tips';

/**
 * A pet's fan wall, read back from the tip jar's history on devnet.
 *
 * Only what the chain proves counts: a transaction must have succeeded,
 * carry the pet's memo and send to the jar. The fan is the wallet that
 * sent the transfer, which had to sign it, and a tip counts the lamports
 * that really moved, whatever a memo might claim.
 */
export interface FanEvent {
  signature: string;
  kind: ActionKind;
  fan: string;
  lamports: number;
  /** Milliseconds since the epoch. */
  at: number;
}

export interface FanWall {
  mint: string;
  cheers: number;
  tips: number;
  collects: number;
  tippedLamports: number;
  /** Different wallets that did anything. */
  fans: number;
  /** Actions in the last 24 hours. */
  today: number;
  /** Newest first. */
  latest: FanEvent[];
  /** The wallet that tipped the most, if anyone tipped. */
  topTipper: { fan: string; lamports: number } | null;
  /** Cheers, tips and collects during the current season, for its points. */
  season: FanCounts;
}

export const EMPTY_WALL = (mint: string): FanWall => ({
  mint,
  cheers: 0,
  tips: 0,
  collects: 0,
  tippedLamports: 0,
  fans: 0,
  today: 0,
  latest: [],
  topTipper: null,
  season: { cheers: 0, tips: 0, collects: 0 },
});

/** The slice of a jsonParsed transaction the wall needs. */
export interface ParsedLike {
  blockTime?: number | null;
  meta: { err: unknown } | null;
  transaction: { message: { instructions: ParsedIx[] } };
}
type ParsedIx = { program?: string; parsed?: unknown };
type TransferInfo = { source: string; destination: string; lamports: number };

function transferTo(ix: ParsedIx, jar: string): TransferInfo | null {
  if (ix.program !== 'system') return null;
  const p = ix.parsed as { type?: string; info?: TransferInfo } | undefined;
  return p?.type === 'transfer' && p.info?.destination === jar ? p.info : null;
}

/** A Petto action for any pet, with the pet it was for. */
export type PetAction = FanEvent & { mint: string };

/** The Petto action in one parsed transaction, whichever pet it was for, or null if it isn't one. */
export function actionFromParsed(signature: string, tx: ParsedLike | null, jar: string): PetAction | null {
  if (!tx || !tx.meta || tx.meta.err) return null;
  const ixs = tx.transaction.message.instructions;
  const memo = ixs.map((ix) => (ix.program === 'spl-memo' && typeof ix.parsed === 'string' ? parseMemo(ix.parsed) : null)).find(Boolean);
  if (!memo) return null;
  const transfer = ixs.map((ix) => transferTo(ix, jar)).find(Boolean);
  if (!transfer) return null;
  return {
    signature,
    kind: memo.kind,
    mint: memo.mint,
    fan: transfer.source,
    lamports: memo.kind === 'tip' ? transfer.lamports : 0,
    at: (tx.blockTime ?? 0) * 1000,
  };
}

/** A Petto action for `mint` from one parsed transaction, or null if it isn't one. */
export function eventFromParsed(signature: string, tx: ParsedLike | null, jar: string, mint: string): FanEvent | null {
  const action = actionFromParsed(signature, tx, jar);
  if (!action || action.mint !== mint) return null;
  const { mint: _, ...event } = action;
  return event;
}

const DAY = 24 * 3600 * 1000;

export function buildWall(mint: string, events: FanEvent[], now = Date.now(), keep = 8): FanWall {
  const wall = EMPTY_WALL(mint);
  const sorted = [...events].sort((a, b) => b.at - a.at);
  const fans = new Set<string>();
  const tipped = new Map<string, number>();
  const seasonStart = seasonAt(now).start * 1000;
  for (const e of sorted) {
    if (e.at >= seasonStart) wall.season[e.kind === 'cheer' ? 'cheers' : e.kind === 'tip' ? 'tips' : 'collects']++;
    fans.add(e.fan);
    if (now - e.at < DAY) wall.today++;
    if (e.kind === 'cheer') wall.cheers++;
    if (e.kind === 'collect') wall.collects++;
    if (e.kind === 'tip') {
      wall.tips++;
      wall.tippedLamports += e.lamports;
      tipped.set(e.fan, (tipped.get(e.fan) ?? 0) + e.lamports);
    }
  }
  wall.fans = fans.size;
  wall.latest = sorted.slice(0, keep);
  for (const [fan, lamports] of tipped) if (!wall.topTipper || lamports > wall.topTipper.lamports) wall.topTipper = { fan, lamports };
  return wall;
}

/** "9GrC…G6Js", as the rest of the app shortens addresses. */
export const shortAddress = shortAddr;

/** "just now", "5m ago", "3h ago", "2d ago" */
export function timeAgo(at: number, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - at) / 1000));
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

/** "9GrC…G6Js tipped 0.05 SOL" */
export function eventLine(e: FanEvent, ghost = false): string {
  const who = shortAddress(e.fan);
  if (e.kind === 'tip') return `${who} tipped ${fmtSol(e.lamports)}`;
  if (e.kind === 'collect') return `${who} collected it as an NFT`;
  return ghost ? `${who} left a flower` : `${who} cheered`;
}

/**
 * Time in a question: "yesterday", "this week", "last 3 days", "on Dec 3", "last Monday",
 * "4 days ago". Turned into a period the pet's 30-day history can answer.
 */
import { DAY } from '../history';
import { words } from './words';

export type Period =
  | { kind: 'today' }
  | { kind: 'yesterday' }
  /** The last `days` days, ending today. */
  | { kind: 'days'; days: number }
  /** One UTC day, by its start in unix seconds. */
  | { kind: 'date'; t: number };

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/** Spellings of each weekday, Sunday first. Exact words only, so "months" is never Monday. */
const WEEKDAYS = [
  ['sun', 'sunday', 'sundays'],
  ['mon', 'monday', 'mondays'],
  ['tue', 'tues', 'tuesday', 'tuesdays'],
  ['wed', 'weds', 'wednesday', 'wednesdays'],
  ['thu', 'thur', 'thurs', 'thursday', 'thursdays'],
  ['fri', 'friday', 'fridays'],
  ['sat', 'saturday', 'saturdays'],
];
const NUMBERS: Record<string, number> = { a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, ten: 10, fourteen: 14, thirty: 30 };

const startOfDay = (sec: number) => Math.floor(sec / DAY) * DAY;
const count = (w: string | undefined) => (w === undefined ? NaN : /^\d+$/.test(w) ? Number(w) : (NUMBERS[w] ?? NaN));

/** The period a question asks about, or null when it names none. `now` is in ms. */
export function parsePeriod(question: string, now = Date.now()): Period | null {
  const ws = words(question);
  const today = startOfDay(now / 1000);
  const has = (...xs: string[]) => xs.some((x) => ws.includes(x));

  for (let i = 0; i < ws.length; i++) {
    // "3 days ago", "a week ago"
    if (ws[i + 2] === 'ago') {
      const n = count(ws[i]);
      if (Number.isFinite(n) && /^days?$/.test(ws[i + 1])) return { kind: 'date', t: today - n * DAY };
      if (Number.isFinite(n) && /^weeks?$/.test(ws[i + 1])) return { kind: 'date', t: today - n * 7 * DAY };
    }
    // "last 3 days", "past 10 days", "last two weeks"
    if ((ws[i] === 'last' || ws[i] === 'past') && Number.isFinite(count(ws[i + 1]))) {
      const n = count(ws[i + 1]);
      if (/^days?$/.test(ws[i + 2] ?? '')) return { kind: 'days', days: Math.min(30, Math.max(1, n)) };
      if (/^weeks?$/.test(ws[i + 2] ?? '')) return { kind: 'days', days: Math.min(30, n * 7) };
    }
    // "dec 3", "december 3rd", "3 dec"
    const m = MONTHS.findIndex((mo) => ws[i].startsWith(mo) && ws[i].length <= 9);
    if (m >= 0) {
      const d = parseInt(ws[i + 1] ?? '', 10) || parseInt(ws[i - 1] ?? '', 10);
      if (d >= 1 && d <= 31) {
        const year = new Date(now).getUTCFullYear();
        let t = Date.UTC(year, m, d) / 1000;
        if (t > today) t = Date.UTC(year - 1, m, d) / 1000;
        return { kind: 'date', t };
      }
    }
    // "on monday", "last tuesday": the most recent one before today
    const wd = WEEKDAYS.findIndex((names) => names.includes(ws[i]));
    if (wd >= 0) {
      const todayWd = new Date(today * 1000).getUTCDay();
      const back = (todayWd - wd + 7) % 7 || 7;
      return { kind: 'date', t: today - back * DAY };
    }
  }

  if (has('yesterday')) return { kind: 'yesterday' };
  if (has('today', 'tonight') || ws.join(' ').includes('right now')) return { kind: 'today' };
  if (has('week', 'weeks', 'weekly', '7d')) return { kind: 'days', days: 7 };
  if (has('month', 'months', 'monthly', '30d', 'lately', 'recently')) return { kind: 'days', days: 30 };
  return null;
}

/** Human words for a period: "today", "yesterday", "the last 7 days", "Dec 3". */
export function periodLabel(p: Period): string {
  if (p.kind === 'today') return 'today';
  if (p.kind === 'yesterday') return 'yesterday';
  if (p.kind === 'days') return p.days === 7 ? 'this week' : p.days === 30 ? 'this month' : `the last ${p.days} days`;
  return new Date(p.t * 1000).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
}

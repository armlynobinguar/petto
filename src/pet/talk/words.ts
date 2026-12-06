/**
 * Word matching for the pet chat: questions are lowercased and split into words, and keywords
 * match with a little slack for typos ("liquidty", "holdrs"), because people type fast in a chat.
 */

/** Lowercase words, with apostrophes dropped ("what's" -> "whats") and everything else a separator. */
export function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/['’]/g, '')
    .split(/[^a-z0-9$%]+/)
    .filter(Boolean);
}

/** Edit distance between two short words, stopping early once it passes `max`. */
export function distance(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      const v = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      row.push(v);
      best = Math.min(best, v);
    }
    if (best > max) return max + 1;
    prev = row;
  }
  return prev[b.length];
}

/** Typos allowed for a keyword of this length: none under 5 letters, one under 8, two above. */
export function slack(keyword: string): number {
  return keyword.length < 5 ? 0 : keyword.length < 8 ? 1 : 2;
}

/**
 * Whether `word` matches `keyword`. A keyword ending in `*` matches any word starting with it
 * ("evolv*" matches "evolve", "evolved", "evolving"); others match exactly or within `slack`.
 */
export function matches(word: string, keyword: string): boolean {
  if (keyword.endsWith('*')) return word.startsWith(keyword.slice(0, -1));
  if (word === keyword) return true;
  const s = slack(keyword);
  return s > 0 && distance(word, keyword, s) <= s;
}

/**
 * How well a question matches a list of keywords and phrases: one point for each word of the
 * question that matches a keyword (so "holders" doesn't score twice against "holder" and
 * "holders"), and two for each multi-word phrase found in order.
 */
export function score(question: string, keywords: readonly string[]): number {
  const ws = words(question);
  const joined = ` ${ws.join(' ')} `;
  const single = keywords.filter((k) => !k.includes(' '));
  let total = ws.filter((w) => single.some((k) => matches(w, k))).length;
  for (const k of keywords) if (k.includes(' ') && joined.includes(` ${k} `)) total += 2;
  return total;
}

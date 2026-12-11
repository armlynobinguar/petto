/**
 * What a chat message is about. Every intent has keywords and phrases; a question scores against
 * each and the best ones win. Ties go to the intent listed first, so the order below is a
 * priority: refusing financial advice beats talking about price.
 *
 * Question words alone ("how much", "how many", "how long") are not keywords: they say a
 * question is coming, not what it is about.
 */
import type { PetStats } from '../engine';
import type { Mood } from '../species';
import { matches, score, words } from './words';

export type IntentId =
  | 'advice'
  | 'season'
  | 'stat'
  | 'whales'
  | 'trades'
  | 'holders'
  | 'best'
  | 'worst'
  | 'streak'
  | 'evolve'
  | 'price'
  | 'size'
  | 'liquidity'
  | 'volume'
  | 'fans'
  | 'cheer'
  | 'moods'
  | 'feeling'
  | 'age'
  | 'traits'
  | 'weather'
  | 'memories'
  | 'history'
  | 'identity'
  | 'greet'
  | 'thanks'
  | 'bye'
  | 'help'
  | 'more'
  | 'why';

export const INTENTS: { id: IntentId; keywords: string[] }[] = [
  {
    id: 'advice',
    keywords: [
      'should',
      'invest*',
      'moon',
      'price target',
      'financial advice',
      'nfa',
      'ape',
      'predict*',
      'go up',
      'go down',
      'buy more',
      'sell now',
      'worth buying',
      'good buy',
    ],
  },
  {
    id: 'season',
    keywords: ['season', 'seasons', 'leaderboard', 'leaderboards', 'rank', 'ranked', 'ranking', 'points', 'standings', 'winning', 'podium', 'season score'],
  },
  { id: 'stat', keywords: ['stat', 'stats', 'score', 'bar', 'meter', 'health', 'hunger', 'energy', 'mood stat', 'family stat'] },
  { id: 'whales', keywords: ['whale', 'whales', 'top holders', 'top 10', 'top10', 'concentrat*', 'rich', 'big wallets', 'big holders'] },
  {
    id: 'trades',
    keywords: ['sell', 'sells', 'selling', 'sold', 'sellers', 'buys', 'buyers', 'buying', 'dump*', 'trades', 'transactions', 'who is selling', 'who is buying'],
  },
  { id: 'holders', keywords: ['holders', 'holder', 'friends', 'family', 'community', 'owners', 'people'] },
  { id: 'best', keywords: ['best', 'highest', 'peak', 'ath', 'high', 'pump*', 'biggest gain', 'best day', 'all time high'] },
  { id: 'worst', keywords: ['worst', 'lowest', 'crash*', 'drop', 'dropped', 'dip', 'bottom', 'low', 'worst day', 'biggest drop'] },
  { id: 'streak', keywords: ['streak', 'in a row', 'straight', 'consecutive'] },
  { id: 'evolve', keywords: ['evolv*', 'grow', 'grown', 'stage', 'adult', 'legend', 'teen', 'baby', 'level', 'bigger', 'next form'] },
  { id: 'price', keywords: ['price', 'worth', 'cost', 'value', 'usd', 'dollar*', 'cents'] },
  { id: 'size', keywords: ['market cap', 'marketcap', 'mcap', 'mc', 'fdv', 'valuation', 'how big', 'size'] },
  { id: 'liquidity', keywords: ['liquidity', 'liq', 'pool', 'reserve', 'reserves', 'depth', 'medicine'] },
  { id: 'volume', keywords: ['volume', 'traded', 'trading', 'snack*', 'food', 'eat', 'eating', 'fed', 'feed'] },
  {
    id: 'fans',
    keywords: [
      'fans',
      'fan',
      'fan wall',
      'tip',
      'tips',
      'tip you',
      'tipped you',
      'tipped',
      'tipping',
      'tippers',
      'cheered',
      'who cheered',
      'how many cheers',
      'supporters',
      'blink',
      'blinks',
      'flowers',
      'donat*',
    ],
  },
  {
    id: 'cheer',
    keywords: ['cheer', 'better', 'need', 'heal', 'save', 'make you happy', 'what do you need', 'how can i help', 'help you', 'what would help', 'happier'],
  },
  {
    id: 'moods',
    keywords: [
      'would make you',
      'what if',
      'turn into',
      'become',
      'thrive',
      'thriving',
      'ghost',
      'critical',
      'moods',
      'every mood',
      'all moods',
      'other moods',
      'pose',
      'poses',
      'how close',
      'how far',
    ],
  },
  {
    id: 'feeling',
    keywords: [
      'feel',
      'feeling',
      'feelings',
      'sad',
      'sick',
      'ok',
      'okay',
      'wrong',
      'hurt',
      'happy',
      'mood',
      'how are you',
      'are you ok',
      'how you doing',
      'whats up',
      'doing',
    ],
  },
  { id: 'age', keywords: ['old', 'age', 'born', 'birthday', 'hatch*', 'young', 'since when', 'how old'] },
  {
    id: 'traits',
    keywords: [
      'trait*',
      'accessor*',
      'diamond paws',
      'whale magnet',
      'early adopter',
      'crowd pleaser',
      'big family',
      'crown',
      'shades',
      'cap',
      'hat',
      'wearing',
      'badge*',
    ],
  },
  { id: 'weather', keywords: ['weather', 'sol', 'solana', 'rain', 'raining', 'storm', 'sunny', 'outside', 'market'] },
  { id: 'memories', keywords: ['remember', 'memory', 'memories', 'diary', 'story', 'happened', 'recap', 'summary', 'summarise', 'summarize'] },
  { id: 'history', keywords: ['how was', 'how were', 'how did', 'how has', 'how have', 'go', 'went', 'been'] },
  { id: 'identity', keywords: ['who are you', 'what are you', 'name', 'species', 'breed', 'kind of', 'personality', 'yourself'] },
  { id: 'greet', keywords: ['hi', 'hello', 'hey', 'gm', 'yo', 'sup', 'howdy', 'good morning', 'hiya'] },
  { id: 'thanks', keywords: ['thanks', 'thank', 'thx', 'ty', 'love', 'cute', 'good boy', 'good girl', 'adorable', 'nice'] },
  { id: 'bye', keywords: ['bye', 'goodbye', 'cya', 'later', 'goodnight', 'gn', 'see you'] },
  { id: 'help', keywords: ['what can you', 'what can i ask', 'topics', 'commands', 'help', 'options'] },
  { id: 'more', keywords: ['more', 'tell me more', 'elaborate', 'details', 'go on', 'and then', 'continue'] },
  { id: 'why', keywords: ['why', 'how come', 'reason', 'explain'] },
];

export interface Scored {
  id: IntentId;
  score: number;
}

/** Every intent with a score above zero, best first; ties keep the order of INTENTS. */
export function classify(question: string): Scored[] {
  return INTENTS.map((i, order) => ({ id: i.id, score: score(question, i.keywords), order }))
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map(({ id, score: s }) => ({ id, score: s }));
}

/** Which of the five vital stats a question names, if any. */
export function statIn(question: string): keyof PetStats | null {
  const ws = words(question);
  if (ws.some((w) => w === 'health' || w === 'healthy')) return 'health';
  if (ws.some((w) => w === 'hunger' || w === 'hungry')) return 'hunger';
  if (ws.some((w) => w === 'energy' || w === 'energetic')) return 'energy';
  if (ws.includes('family') && (ws.includes('stat') || ws.includes('score') || ws.includes('bar'))) return 'family';
  if (ws.includes('mood') && (ws.includes('stat') || ws.includes('score') || ws.includes('bar'))) return 'mood';
  return null;
}

/** Which mood a question names ("what would make you thrive?"), if any. */
export function moodIn(question: string): Mood | null {
  const ws = words(question);
  if (ws.some((w) => w.startsWith('thriv'))) return 'thriving';
  if (ws.some((w) => w === 'ghost' || w === 'dead' || w === 'die')) return 'ghost';
  if (ws.some((w) => w === 'critical' || w === 'dying')) return 'critical';
  if (ws.some((w) => w === 'sick' || w === 'ill' || w === 'unwell')) return 'sick';
  if (ws.some((w) => w === 'hungry' || w === 'starving')) return 'hungry';
  if (ws.includes('happy')) return 'happy';
  return null;
}

/** Where a topic is first mentioned in a question, as a word index; Infinity when it isn't. */
export function firstMention(question: string, id: IntentId): number {
  const keywords = INTENTS.find((i) => i.id === id)?.keywords.filter((k) => !k.includes(' ')) ?? [];
  const i = words(question).findIndex((w) => keywords.some((k) => matches(w, k)));
  return i < 0 ? Infinity : i;
}

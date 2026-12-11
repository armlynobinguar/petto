/**
 * The pet's side of a conversation: works out what a message is about, keeps a little memory so
 * follow-ups like "why?", "tell me more" and "and yesterday?" make sense, answers one or two
 * topics, and suggests what to ask next. Everything is computed from data; nothing is made up.
 */
import * as A from './answers';
import type { Answer, TalkContext } from './answers';
import { classify, firstMention, statIn, type IntentId } from './intents';
import { parsePeriod, type Period } from './time';
import { inVoice } from './voice';

export interface Memory {
  /** The topic of the last answer. */
  last: IntentId | null;
  /** The period the last answer was about. */
  period: Period | null;
}

export const EMPTY_MEMORY: Memory = { last: null, period: null };

export interface Reply extends Answer {
  intent: IntentId | 'unknown';
  memory: Memory;
  /** Questions worth asking next. */
  suggestions: string[];
}

/** Topics where a period changes the answer ("price yesterday", "holders on Dec 3"). */
const TIMED = new Set<IntentId>(['price', 'volume', 'holders', 'history', 'feeling']);
/** Topics that can share a reply with another one ("price and holders?"). */
const COMBINABLE = new Set<IntentId>([
  'price',
  'size',
  'liquidity',
  'volume',
  'trades',
  'whales',
  'holders',
  'best',
  'worst',
  'streak',
  'evolve',
  'age',
  'weather',
]);

function answerFor(id: IntentId, ctx: TalkContext, question: string, period: Period | null): Answer {
  switch (id) {
    case 'advice':
      return A.advice(ctx);
    case 'season':
      return A.season(ctx);
    case 'moods':
      return A.moods(ctx, question);
    case 'stat':
      return A.stat(ctx, statIn(question));
    case 'whales':
      return A.whales(ctx);
    case 'trades':
      return A.trades(ctx);
    case 'holders':
      return A.holders(ctx, period);
    case 'best':
      return A.best(ctx);
    case 'worst':
      return A.worst(ctx);
    case 'streak':
      return A.streak(ctx);
    case 'evolve':
      return A.evolve(ctx);
    case 'price':
      return A.price(ctx, period);
    case 'size':
      return A.size(ctx);
    case 'liquidity':
      return A.liquidity(ctx);
    case 'volume':
      return A.volume(ctx, period);
    case 'fans':
      return A.fans(ctx);
    case 'cheer':
      return A.cheer(ctx);
    case 'feeling':
      return period && period.kind !== 'today' ? A.period(ctx, period) : A.feeling(ctx);
    case 'age':
      return A.age(ctx);
    case 'traits':
      return A.traits(ctx, question);
    case 'weather':
      return A.weather(ctx);
    case 'memories':
      return A.memories(ctx);
    case 'history':
      return period ? A.period(ctx, period) : A.memories(ctx);
    case 'identity':
      return A.identity(ctx);
    case 'greet':
      return A.greet(ctx);
    case 'thanks':
      return A.thanks(ctx);
    case 'bye':
      return A.bye(ctx);
    case 'help':
      return A.help(ctx);
    case 'why':
      return A.why(ctx);
    case 'more':
      return A.memories(ctx);
  }
}

/** "Tell me more" after each topic: the natural next step. */
function more(last: IntentId, ctx: TalkContext): { id: IntentId; answer: Answer } {
  switch (last) {
    case 'feeling':
    case 'stat':
      return { id: 'why', answer: A.why(ctx) };
    case 'price':
      return { id: 'price', answer: A.price(ctx, { kind: 'days', days: 7 }) };
    case 'volume':
      return { id: 'volume', answer: A.volume(ctx, { kind: 'days', days: 7 }) };
    case 'best':
      return { id: 'worst', answer: A.worst(ctx) };
    case 'worst':
      return { id: 'best', answer: A.best(ctx) };
    case 'holders':
      return { id: 'whales', answer: A.whales(ctx) };
    case 'trades':
      return { id: 'cheer', answer: A.cheer(ctx) };
    case 'evolve':
    case 'size':
      return { id: 'memories', answer: A.memories(ctx) };
    case 'memories':
    case 'history':
      return { id: 'history', answer: A.period(ctx, { kind: 'days', days: 30 }) };
    default:
      return { id: 'memories', answer: A.memories(ctx) };
  }
}

const SUGGEST: Partial<Record<IntentId | 'unknown', string[]>> = {
  feeling: ['Why?', 'What would cheer you up?', 'How was your week?'],
  why: ['What would cheer you up?', 'What does health mean?', 'Who is selling?'],
  moods: ['Why do you feel like this?', 'What would make you thrive?', 'What would make you sick?'],
  season: ['Who are your fans?', 'What was your best day?', 'When do you evolve?'],
  fans: ['What would cheer you up?', 'How are you feeling?', 'How was your week?'],
  cheer: ['How was your week?', 'When do you evolve?', 'Who is selling?'],
  price: ['And last week?', 'What was your best day?', 'What is your market cap?'],
  volume: ['And this week?', 'Who is selling?', 'Are you hungry?'],
  holders: ['Any whales?', 'How was your month?', 'When do you evolve?'],
  history: ['What was your best day?', 'And yesterday?', 'What do you remember?'],
  memories: ['How was your week?', 'What was your worst day?', 'When do you evolve?'],
  best: ['And your worst day?', 'How long is your streak?', 'How was your week?'],
  worst: ['And your best day?', 'What would cheer you up?', 'How was yesterday?'],
  evolve: ['What is your market cap?', 'What do you remember?', 'How old are you?'],
};

export function suggestionsFor(intent: IntentId | 'unknown', ctx: TalkContext): string[] {
  const s = SUGGEST[intent];
  if (s) return s;
  const unwell = ctx.pet.mood === 'sick' || ctx.pet.mood === 'critical' || ctx.pet.mood === 'hungry';
  return unwell
    ? ['Why do you feel like this?', 'What would cheer you up?', 'How was your week?']
    : ['How was your week?', 'What was your best day?', 'When do you evolve?'];
}

function merge(a: Answer, b: Answer): Answer {
  return { text: `${a.text} ${b.text}`, sources: [...new Set([...a.sources, ...b.sources])] };
}

export function respond(ctx: TalkContext, question: string, memory: Memory = EMPTY_MEMORY, now = Date.now()): Reply {
  const q = question.trim();
  const period = parsePeriod(q, now);
  const ranked = classify(q);
  const top = ranked[0]?.id ?? null;
  const done = (intent: IntentId | 'unknown', answer: Answer, p: Period | null = period): Reply => ({
    text: inVoice(ctx.pet, answer.text),
    sources: answer.sources,
    intent,
    memory: { last: intent === 'unknown' ? memory.last : intent, period: p },
    suggestions: suggestionsFor(intent, ctx),
  });

  // Follow-ups lean on the last answer.
  if (top === 'more' && memory.last) {
    const m = more(memory.last, ctx);
    return done(m.id, m.answer);
  }
  if (period && memory.last && TIMED.has(memory.last) && (!top || top === 'history' || top === 'more')) {
    // "And yesterday?" after a price answer is a price question.
    const id = memory.last === 'feeling' ? 'history' : memory.last;
    return done(id, answerFor(id, ctx, q, period));
  }

  // A named stat ("why is your health low", "are you hungry") is a stat question, unless it asks
  // what would bring a mood on ("what would make you hungry?").
  if (statIn(q) && top !== 'advice' && top !== 'moods') return done('stat', A.stat(ctx, statIn(q)));
  if (!top) return period ? done('history', A.period(ctx, period)) : done('unknown', A.unknown(ctx));

  const second = ranked[1];
  const first = answerFor(top, ctx, q, period);
  if (second && second.score === ranked[0].score && COMBINABLE.has(top) && COMBINABLE.has(second.id)) {
    // Answer in the order the question asked: "price and holders?" starts with the price.
    const other = answerFor(second.id, ctx, q, period);
    const secondFirst = firstMention(q, second.id) < firstMention(q, top);
    return done(top, secondFirst ? merge(other, first) : merge(first, other));
  }
  return done(top, first);
}

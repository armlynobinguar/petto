/**
 * What the pet says for each topic, built only from its live data and its 30-day history.
 * Every answer lists the data it used, so the chat can show where an answer came from.
 */
import type { FanWall } from '../../actions/feed';
import { fmtSol } from '../../actions/tips';
import { fmtNum, fmtPct, fmtPrice, fmtUsd, shortAddr, type Pet, type PetStats, type Stage } from '../engine';
import { dayLabel, type PetDay, type PetHistory } from '../history';
import { moodPlan, type MoodOption } from '../preview';
import { SPECIES } from '../species';
import { MOOD_ORDER } from '../tone';
import { moodIn } from './intents';
import { daysLeft, seasonAt } from '../../season/calendar';
import type { PetEntry } from '../../season/board';
import { NO_FANS, scoreSeason } from '../../season/score';
import type { Period } from './time';
import { periodLabel } from './time';

export type Source = 'market' | 'trades' | 'holders' | 'whales' | 'candles' | 'holder-chart' | 'sol' | 'fans' | 'rules';

export const SOURCE_LABEL: Record<Source, string> = {
  market: 'Live price, volume and liquidity',
  trades: 'Buys and sells, last 24h',
  holders: 'Holder count',
  whales: 'Top-10 holder share',
  candles: '30 daily candles',
  'holder-chart': 'Holder chart, 30 days',
  sol: 'SOL price, last 24h',
  fans: 'Fan wall, Solana devnet',
  rules: 'How Petto turns data into a pet',
};

export interface Answer {
  text: string;
  sources: Source[];
}

export interface TalkContext {
  pet: Pet;
  history: PetHistory | null;
  /** SOL's 24h change in %, for the weather. */
  solChange24h?: number | null;
  /** Cheers, tips and collects from the pet's Blink, read from devnet. */
  fans?: FanWall | null;
  /** The pet's row on this season's board, when it's on it. */
  seasonEntry?: Pick<PetEntry, 'rank' | 'points' | 'parts'> | null;
}

const say = (text: string, ...sources: Source[]): Answer => ({ text, sources });

/** Volume, liquidity or market cap where a log-scale stat reaches `score` out of 100. */
const logTarget = (score: number, lo: number, hi: number) => 10 ** (lo + (score / 100) * (hi - lo));

// ---- History helpers ----

function dayAt(h: PetHistory | null, t: number): PetDay | undefined {
  return h?.days.find((d) => d.t === t);
}

function lastDays(h: PetHistory, n: number): PetDay[] {
  return h.days.slice(-Math.min(n, h.days.length));
}

const MOOD_WORD: Record<PetDay['mood'], string> = { thriving: 'thriving', happy: 'happy', hungry: 'hungry', sick: 'sick' };

function moodCounts(days: readonly PetDay[]): string {
  const counts = new Map<string, number>();
  for (const d of days) counts.set(d.mood, (counts.get(d.mood) ?? 0) + 1);
  return [...counts]
    .sort((a, b) => b[1] - a[1])
    .map(([m, n]) => `${MOOD_WORD[m as PetDay['mood']]} ${n} ${n === 1 ? 'day' : 'days'}`)
    .join(', ');
}

// ---- Why the pet feels the way it does ----

/** The rules behind the pet's mood, in plain words, worst first. */
export function moodReasons(pet: Pet): string[] {
  const t = pet.token;
  const s = pet.stats;
  const out: string[] = [];
  if (t.liquidityUsd < 500) out.push(`my pool has under $500 left (${fmtUsd(t.liquidityUsd)})`);
  else if (s.health < 15) out.push(`my liquidity is almost gone (${fmtUsd(t.liquidityUsd)}, health ${Math.round(s.health)})`);
  else if (s.health < 35) out.push(`my liquidity is thin (${fmtUsd(t.liquidityUsd)}, health ${Math.round(s.health)})`);
  if (t.change24h < -30) out.push(`my price fell ${fmtPct(t.change24h)} today`);
  if (s.energy < 30 && t.buys24h + t.sells24h > 0)
    out.push(`only ${Math.round(s.energy)}% of today's trades were buys (${fmtNum(t.buys24h)} buys, ${fmtNum(t.sells24h)} sells)`);
  if (s.hunger < 30) out.push(`only ${fmtUsd(t.volume24h)} traded today (hunger ${Math.round(s.hunger)})`);
  if (!out.length && pet.mood === 'thriving') out.push(`price is ${fmtPct(t.change24h)}, ${Math.round(s.energy)}% of trades are buys and my pool is deep`);
  if (!out.length) out.push(`nothing is wrong: ${fmtUsd(t.liquidityUsd)} in my pool, ${fmtUsd(t.volume24h)} traded, ${fmtPct(t.change24h)} today`);
  return out;
}

export function feeling({ pet, history }: TalkContext): Answer {
  const t = pet.token;
  const reasons = moodReasons(pet);
  const lead: Record<Pet['mood'], string> = {
    ghost: "I'm a ghost now.",
    critical: "I'm in a bad way.",
    sick: "I'm not well.",
    hungry: "I'm hungry, not sad!",
    happy: "I'm good!",
    thriving: 'Best day ever!',
  };
  let text = `${lead[pet.mood]} ${capital(reasons[0])}.`;
  if (reasons.length > 1) text += ` Also, ${reasons.slice(1).join(' and ')}.`;
  if (history?.streak && history.streak.days >= 3) {
    text += ` That's ${history.streak.days} ${history.streak.direction} days in a row.`;
  } else if (history?.change7d != null && !history.sample) {
    text += ` This week I'm ${fmtPct(history.change7d)}.`;
  }
  return say(text, 'market', ...(t.buys24h + t.sells24h > 0 ? (['trades'] as Source[]) : []), ...(history?.days.length ? (['candles'] as Source[]) : []));
}

export function why(ctx: TalkContext): Answer {
  const { pet } = ctx;
  const reasons = moodReasons(pet);
  return say(
    `My mood comes from my numbers. Right now ${reasons.join('; ')}. Below 35 health I get sick, under 30 hunger I get hungry, and I thrive when price is up, most trades are buys and my pool is deep.`,
    'market',
    'trades',
    'rules',
  );
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** What would have to change for the pet to feel better. */
export function cheer({ pet }: TalkContext): Answer {
  const t = pet.token;
  const s = pet.stats;
  const needs: string[] = [];
  if (pet.mood === 'ghost') return say('My pool is gone. Someone would have to add liquidity to bring me back.', 'market', 'rules');
  if (s.health < 35) needs.push(`liquidity above ${fmtUsd(logTarget(35, 3, 6))} (now ${fmtUsd(t.liquidityUsd)})`);
  if (t.change24h < -30) needs.push('a day that falls less than 30%');
  if (s.energy < 30) needs.push(`at least 30% of trades to be buys (now ${Math.round(s.energy)}%)`);
  if (s.hunger < 30) needs.push(`more than ${fmtUsd(logTarget(30, 2, 6.2))} of volume a day (now ${fmtUsd(t.volume24h)})`);
  if (needs.length) return say(`To feel better I need ${needs.join(', and ')}. Every trade is a snack!`, 'market', 'trades', 'rules');
  if (pet.mood === 'thriving') return say("Nothing! I'm thriving. Just keep the trades coming.", 'market');
  const toThrive: string[] = [];
  if (s.mood <= 70) toThrive.push(`price up more than ${fmtPct(20 / 1.5)} on the day (now ${fmtPct(t.change24h)})`);
  if (s.energy <= 55) toThrive.push(`more than 55% of trades to be buys (now ${Math.round(s.energy)}%)`);
  if (s.health <= 60) toThrive.push(`liquidity above ${fmtUsd(logTarget(60, 3, 6))} (now ${fmtUsd(t.liquidityUsd)})`);
  return say(`I'm happy already. To thrive I'd need ${toThrive.join(', and ')}.`, 'market', 'trades', 'rules');
}

const needsOf = (o: MoodOption) => o.needs.map((n) => n.text).join(', and ');
const MOOD_SAY: Record<Pet['mood'], string> = {
  thriving: 'thrive',
  happy: 'be happy',
  hungry: 'get hungry',
  sick: 'get sick',
  critical: 'go critical',
  ghost: 'turn into a ghost',
};

/**
 * What it would take to feel some other way, from the mood plan: the mood the question names, or
 * the nearest mood either side of today's.
 */
export function moods({ pet }: TalkContext, question: string): Answer {
  const plan = moodPlan(pet);
  const want = moodIn(question);
  const tail = ' Tap any mood under me on my page to see how I would look.';
  const sources = (os: MoodOption[]): Source[] => [
    'market',
    ...(os.some((o) => o.needs.some((n) => n.field === 'buys')) ? (['trades'] as Source[]) : []),
    'rules',
  ];

  if (want) {
    const o = plan.find((x) => x.mood === want)!;
    if (o.current) return say(`I'm ${want === 'ghost' ? 'a ghost' : want} right now!${tail}`, 'market', 'rules');
    const or = o.orElse.length ? ` (or ${o.orElse.join(', or ')})` : '';
    return say(`To ${MOOD_SAY[want]} I'd need ${needsOf(o)}${or}.${tail}`, ...sources([o]));
  }

  const i = MOOD_ORDER.indexOf(pet.mood);
  const better = i > 0 ? plan[i - 1] : null;
  const worse = i < plan.length - 1 ? plan[i + 1] : null;
  let text = `I'm ${pet.mood === 'ghost' ? 'a ghost' : pet.mood} right now.`;
  if (better) text += ` To ${MOOD_SAY[better.mood]} I'd need ${needsOf(better)}.`;
  if (worse) text += ` I'd ${MOOD_SAY[worse.mood]} with ${needsOf(worse)}${worse.orElse.length ? `, or ${worse.orElse.join(', or ')}` : ''}.`;
  return say(text + tail, ...sources([better, worse].filter((o): o is MoodOption => Boolean(o))));
}

const plural = (n: number, one: string, many = `${one}s`) => `${fmtNum(n)} ${n === 1 ? one : many}`;

/** Who cheered and tipped the pet, from its fan wall. */
export function fans({ pet, fans: wall }: TalkContext): Answer {
  const ghost = pet.mood === 'ghost';
  if (!wall) return say(`I can't see my fan wall right now. It's on my profile: you can cheer me or tip me from there, or from my Blink on X.`);
  const total = wall.cheers + wall.tips + wall.collects;
  if (!total)
    return say(
      ghost
        ? 'Nobody has left me a flower yet. You could be the first, from my fan wall.'
        : 'No fans yet! You could be my first: press CHEER on my fan wall, or share my Blink so people can cheer me from X.',
      'fans',
    );
  const parts = [`${plural(wall.fans, 'fan')} ${ghost ? 'left me' : 'gave me'} ${plural(wall.cheers, ghost ? 'flower' : 'cheer')}`];
  if (wall.tips) parts.push(`${plural(wall.tips, 'tip')} worth ${fmtSol(wall.tippedLamports)}`);
  if (wall.collects) parts.push(`${wall.collects === 1 ? 'one collected me' : `${wall.collects} collected me`} as an NFT`);
  let text = `${parts.join(', ')}.`;
  if (wall.today) text += wall.today === total ? ' All of it today!' : ` ${wall.today} of those today!`;
  if (wall.topTipper) text += ` My biggest tipper is ${shortAddr(wall.topTipper.fan)} with ${fmtSol(wall.topTipper.lamports)}.`;
  if (!ghost) text += ' Every one is a real devnet transaction, and I love them all.';
  return say(text, 'fans');
}

/** The pet's season so far: its points, where they came from and its rank. */
export function season({ pet, history, fans: wall, seasonEntry: entry }: TalkContext, now = Date.now()): Answer {
  const s = seasonAt(now);
  // On the board, say the board's numbers so the chat, the card and the board agree.
  const score = entry ? { total: entry.points, parts: entry.parts } : scoreSeason(history, s, wall?.season ?? NO_FANS);
  const left = daysLeft(s, now);
  const title = (w: string) => w[0] + w.slice(1).toLowerCase();
  const head = `Season ${s.number} (${title(s.month.slice(0, 3))}${s.month.slice(3)}), ${plural(left, 'day')} left`;
  if (!history && !entry) return say(`${head}. I can't remember this month yet, so I can't add up my points. Ask me again in a moment!`, 'rules');
  const earned = score.parts
    .filter((p) => p.points !== 0)
    .map((p) => `${p.label.toLowerCase()} ${p.points > 0 ? '+' : '−'}${fmtNum(Math.abs(p.points))} (${p.detail})`);
  let text = `${head}: I have ${plural(score.total, 'point')}${earned.length ? `: ${earned.join(', ')}` : ''}.`;
  if (entry?.rank === 1) text += " I'm number one on the board! Wearing the crown this month.";
  else if (entry) text += ` I'm #${entry.rank} on the board.`;
  else if (pet.mood !== 'ghost') text += ' I am not on the board yet: one cheer from my fan wall puts me there.';
  const sources: Source[] = ['candles', 'rules'];
  if (wall) sources.splice(1, 0, 'fans');
  return say(text, ...sources);
}

const STAT_TEXT: Record<keyof PetStats, (p: Pet) => string> = {
  health: (p) =>
    `Health is my liquidity: ${fmtUsd(p.token.liquidityUsd)} in my pools gives ${Math.round(p.stats.health)}/100. It runs from $1K (0) to $1M (100) on a log scale, and under 35 I get sick.`,
  hunger: (p) =>
    `Hunger is how well fed I am by trading: ${fmtUsd(p.token.volume24h)} in 24h gives ${Math.round(p.stats.hunger)}/100. $100 a day is starving, about $1.6M is full, and under 30 I'm hungry.`,
  mood: (p) =>
    `My mood stat is my 24h price move: ${fmtPct(p.token.change24h)} gives ${Math.round(p.stats.mood)}/100. Flat is 50, and every 1% moves it 1.5 points.`,
  family: (p) =>
    p.token.holdersChange24h != null
      ? `Family is how fast my holders grow: ${fmtPct(p.token.holdersChange24h)} in 24h gives ${Math.round(p.stats.family)}/100.`
      : `Family is my holder count: ${p.token.holders ? fmtNum(p.token.holders) : 'unknown'} holders gives ${Math.round(p.stats.family)}/100, from 10 (0) to 100,000 (100).`,
  energy: (p) =>
    `Energy is the share of buys: ${fmtNum(p.token.buys24h)} buys and ${fmtNum(p.token.sells24h)} sells in 24h gives ${Math.round(p.stats.energy)}/100. Under 30 I get sick.`,
};

export function stat({ pet }: TalkContext, which: keyof PetStats | null): Answer {
  if (which) return say(STAT_TEXT[which](pet), which === 'energy' ? 'trades' : which === 'family' ? 'holders' : 'market', 'rules');
  const s = pet.stats;
  return say(
    `My vitals: health ${Math.round(s.health)}, hunger ${Math.round(s.hunger)}, mood ${Math.round(s.mood)}, family ${Math.round(s.family)}, energy ${Math.round(s.energy)}. Ask about any one to see where it comes from.`,
    'market',
    'trades',
    'rules',
  );
}

// ---- Numbers, now or in the past ----

export function price({ pet, history }: TalkContext, period: Period | null): Answer {
  const t = pet.token;
  if (period && history?.days.length) {
    const p = pastPrice(history, period);
    if (p) return say(p, 'candles');
  }
  return say(`I'm ${fmtPrice(t.priceUsd)} right now: ${fmtPct(t.change1h)} in the last hour, ${fmtPct(t.change24h)} in 24 hours.`, 'market');
}

function pastPrice(h: PetHistory, period: Period): string | null {
  if (period.kind === 'days') {
    const days = lastDays(h, period.days + 1);
    const from = days[0];
    const to = days[days.length - 1];
    return `${capital(periodLabel(period))} I went from ${fmtPrice(from.close)} to ${fmtPrice(to.close)}, ${fmtPct(((to.close - from.close) / from.close) * 100)}.`;
  }
  const d = periodDay(h, period);
  return d ? `On ${dayLabel(d.t)} I closed at ${fmtPrice(d.close)}, ${fmtPct(d.changePct)} on the day.` : null;
}

function periodDay(h: PetHistory, period: Period): PetDay | undefined {
  const last = h.days[h.days.length - 1];
  if (!last) return undefined;
  if (period.kind === 'today') return last;
  if (period.kind === 'yesterday') return h.days[h.days.length - 2];
  if (period.kind === 'date') return dayAt(h, period.t);
  return undefined;
}

export function size({ pet }: TalkContext): Answer {
  const t = pet.token;
  const next = nextStage(pet.stage);
  return say(
    `My market cap is ${fmtUsd(t.marketCapUsd)}, which makes me a ${pet.stage}.${next ? ` I become a ${next.stage} at ${fmtUsd(next.at)}.` : ' That is as big as pets get.'}`,
    'market',
    'rules',
  );
}

const NEXT: Partial<Record<Stage, { stage: Stage; at: number }>> = {
  Egg: { stage: 'Baby', at: 0 },
  Baby: { stage: 'Teen', at: 250_000 },
  Teen: { stage: 'Adult', at: 1_000_000 },
  Adult: { stage: 'Legend', at: 10_000_000 },
};
const nextStage = (s: Stage) => NEXT[s] ?? null;

export function liquidity({ pet }: TalkContext): Answer {
  const t = pet.token;
  return say(
    `${fmtUsd(t.liquidityUsd)} sits in my pools. That's my health: ${Math.round(pet.stats.health)}/100. ${pet.stats.health < 35 ? 'It is thin, so big trades move me a lot.' : 'Deep enough that a normal trade barely moves me.'}`,
    'market',
  );
}

export function volume({ pet, history }: TalkContext, period: Period | null): Answer {
  const t = pet.token;
  if (period && history?.days.length) {
    if (period.kind === 'days') {
      const days = lastDays(history, period.days);
      const total = days.reduce((s, d) => s + d.volume, 0);
      return say(`${capital(periodLabel(period))} ${fmtUsd(total)} traded, about ${fmtUsd(total / days.length)} a day.`, 'candles');
    }
    const d = periodDay(history, period);
    if (d)
      return say(
        `${fmtUsd(d.volume)} traded on ${dayLabel(d.t)}${history.avgVolume ? `, against ${fmtUsd(history.avgVolume)} on an average day` : ''}.`,
        'candles',
      );
  }
  const avg = history?.avgVolume;
  return say(
    `${fmtUsd(t.volume24h)} traded in the last 24 hours${avg && !history?.sample ? `. My daily average this month is ${fmtUsd(avg)}, so today is ${t.volume24h >= avg ? 'a feast' : 'on the light side'}` : ''}.`,
    'market',
    ...(avg ? (['candles'] as Source[]) : []),
  );
}

export function trades({ pet }: TalkContext): Answer {
  const t = pet.token;
  const n = t.buys24h + t.sells24h;
  if (!n) return say('Nobody traded me in the last 24 hours.', 'trades');
  const sellPct = Math.round((t.sells24h / n) * 100);
  return say(
    `In the last 24 hours: ${fmtNum(t.sells24h)} sells and ${fmtNum(t.buys24h)} buys, so ${sellPct}% of trades were sells. ${sellPct > 55 ? 'More people are leaving than arriving.' : sellPct < 45 ? 'More people are arriving than leaving!' : 'Pretty balanced.'} I see the trades, not who made them.`,
    'trades',
  );
}

export function whales({ pet }: TalkContext): Answer {
  const pct = pet.token.top10HolderPct;
  if (pct == null) return say("I can't see my top holders right now.", 'whales');
  return say(
    `My top 10 holders own ${pct.toFixed(1)}% of me. ${pct >= 30 ? 'That is a lot of whales: if they sell, I feel it.' : 'Nicely spread out, no single whale can sink me.'}`,
    'whales',
  );
}

export function holders({ pet, history }: TalkContext, period: Period | null): Answer {
  const t = pet.token;
  const chart = history && !history.sample && history.days.some((d) => d.holders !== null);
  if (period && chart && period.kind !== 'days') {
    const d = periodDay(history, period);
    if (d?.holders) return say(`On ${dayLabel(d.t)} I had ${fmtNum(d.holders)} holders.`, 'holder-chart');
  }
  if (!t.holders) return say("I can't count my holders right now.", 'holders');
  const parts = [`I have ${fmtNum(t.holders)} holders`];
  if (t.holdersChange24h != null) parts.push(`${fmtPct(t.holdersChange24h)} today`);
  if (chart && history.holdersChange7d != null) parts.push(`${fmtPct(history.holdersChange7d)} this week`);
  if (chart && history.holdersChange30d != null) parts.push(`${fmtPct(history.holdersChange30d)} this month`);
  return say(`${parts.join(', ')}.`, 'holders', ...(chart ? (['holder-chart'] as Source[]) : []));
}

// ---- Memories ----

const noHistory = (): Answer => say("I can't remember that far back right now. Ask me how I'm doing today!", 'market');

export function best({ history }: TalkContext): Answer {
  if (!history?.bestDay || !history.high) return noHistory();
  return say(
    `My best day this month was ${dayLabel(history.bestDay.t)}: ${fmtPct(history.bestDay.changePct)}. My highest close was ${fmtPrice(history.high.close)} on ${dayLabel(history.high.t)}.`,
    'candles',
  );
}

export function worst({ history }: TalkContext): Answer {
  if (!history?.worstDay || !history.low) return noHistory();
  return say(
    `My worst day this month was ${dayLabel(history.worstDay.t)}: ${fmtPct(history.worstDay.changePct)}. My lowest close was ${fmtPrice(history.low.close)} on ${dayLabel(history.low.t)}.`,
    'candles',
  );
}

export function streak({ history }: TalkContext): Answer {
  if (!history?.streak) return noHistory();
  const s = history.streak;
  return say(
    s.days === 1
      ? `Today broke my streak: I closed ${s.direction} after a day the other way.`
      : `${s.days} ${s.direction} days in a row! ${s.direction === 'up' ? 'Zoomies.' : 'I need a better day soon.'}`,
    'candles',
  );
}

export function evolve(ctx: TalkContext): Answer {
  const { pet, history } = ctx;
  const next = nextStage(pet.stage);
  const grew = history?.events.find((e) => e.kind === 'evolved');
  const head = next
    ? `I'm a ${pet.stage}. I evolve into a ${next.stage} when my market cap reaches ${fmtUsd(next.at)} (now ${fmtUsd(pet.token.marketCapUsd)}, ${Math.round((pet.token.marketCapUsd / next.at) * 100)}% of the way).`
    : "I'm already a Legend!";
  return say(grew ? `${head} I last grew on ${dayLabel(grew.t)}.` : head, 'market', 'rules', ...(grew ? (['candles'] as Source[]) : []));
}

export function age({ pet }: TalkContext): Answer {
  const created = pet.token.poolCreatedAt ? Date.parse(pet.token.poolCreatedAt) : NaN;
  return say(
    Number.isFinite(created)
      ? `I'm ${pet.ageDays} ${pet.ageDays === 1 ? 'day' : 'days'} old. I hatched on ${new Date(created).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })}, when my pool opened.`
      : "I don't know exactly when I hatched: CoinGecko doesn't have my pool's birthday.",
    'market',
  );
}

const TRAIT_TEXT: Record<string, string> = {
  'Diamond Paws': 'under 30 days old, healthy, and not down more than 50% today',
  'Early Adopter': 'my pool is under 3 days old',
  'Crowd Pleaser': 'my family stat is above 80',
  'Whale Magnet': 'my top 10 holders own 30% or more of me',
  'Big Family': 'more than 10,000 holders',
};

export function traits({ pet }: TalkContext, question: string): Answer {
  const q = question.toLowerCase();
  const asked = Object.keys(TRAIT_TEXT).find((k) => q.includes(k.toLowerCase()));
  if (asked) return say(`${asked} means ${TRAIT_TEXT[asked]}. ${pet.traits.includes(asked) ? 'I have it!' : "I don't have it yet."}`, 'rules');
  if (!pet.traits.length) return say('No traits yet. They come from being young and healthy, having lots of holders, or attracting whales.', 'rules');
  return say(`My traits: ${pet.traits.map((t) => `${t} (${TRAIT_TEXT[t] ?? 'earned'})`).join('; ')}.`, 'market', 'rules');
}

export function weather({ solChange24h }: TalkContext): Answer {
  if (solChange24h == null) return say("I can't see outside right now.", 'sol');
  const w = solChange24h <= -8 ? 'Stormy' : solChange24h < -1 ? 'Rainy' : 'Sunny';
  return say(`${w} today: SOL is ${fmtPct(solChange24h)} in 24 hours. The weather is the whole Solana market; my mood is my own token.`, 'sol');
}

export function memories({ history }: TalkContext): Answer {
  if (!history?.events.length) return history?.days.length ? say("A quiet month. Nothing big happened, and that's fine by me.", 'candles') : noHistory();
  const top = history.events.slice(0, 3).map((e) => `${dayLabel(e.t)}: ${e.text}`);
  return say(
    `What I remember most${history.sample ? ' (sample memories)' : ''}: ${top.join(' ')}`,
    'candles',
    ...(history.events.some((e) => e.kind === 'holders-milestone') ? (['holder-chart'] as Source[]) : []),
  );
}

/** "How was your week / yesterday / Dec 3?" */
export function period(ctx: TalkContext, p: Period): Answer {
  const { pet, history } = ctx;
  const t = pet.token;
  if (p.kind === 'today') {
    return say(
      `Today I'm ${fmtPct(t.change24h)}, with ${fmtUsd(t.volume24h)} traded and ${fmtNum(t.buys24h + t.sells24h)} trades. I feel ${pet.mood}.`,
      'market',
      'trades',
    );
  }
  if (!history?.days.length) return noHistory();
  if (p.kind === 'days') {
    const days = lastDays(history, p.days);
    const from = history.days[Math.max(0, history.days.length - 1 - p.days)];
    const to = days[days.length - 1];
    const bestIn = days.reduce((b, d) => (d.changePct > b.changePct ? d : b));
    const events = history.events.filter((e) => e.t >= days[0].t);
    return say(
      `${capital(periodLabel(p))}: ${fmtPct(((to.close - from.close) / from.close) * 100)} overall. I was ${moodCounts(days)}. Best day ${dayLabel(bestIn.t)} (${fmtPct(bestIn.changePct)}).${events[0] ? ` ${events[0].text}` : ''}`,
      'candles',
    );
  }
  const d = periodDay(history, p);
  if (!d) return say(`I don't remember ${periodLabel(p)}: my memory only goes back ${history.days.length} days.`, 'candles');
  const ev = history.events.find((e) => e.t >= d.t && e.t < d.t + 86_400);
  return say(
    `On ${dayLabel(d.t)} I felt ${d.mood}: ${fmtPct(d.changePct)}, closing at ${fmtPrice(d.close)} with ${fmtUsd(d.volume)} traded.${ev ? ` ${ev.text}` : ''}`,
    'candles',
  );
}

// ---- Small talk ----

export function identity({ pet }: TalkContext): Answer {
  const sp = SPECIES[pet.species];
  return say(`I'm ${pet.name}, a ${pet.stage} ${sp.name} made from $${pet.token.symbol}. ${sp.personality} My move: ${sp.move}.`, 'rules');
}

export function greet({ pet }: TalkContext): Answer {
  return say(`Hi! I'm ${pet.name}. I feel ${pet.mood} today. Ask me how my week went, or why I feel this way.`, 'market');
}

export const thanks = ({ pet }: TalkContext): Answer => say(`Aww. ${pet.name} loves you too.`);
export const bye = ({ pet }: TalkContext): Answer =>
  say(`Bye! Come back tomorrow and I'll tell you how ${pet.mood === 'thriving' || pet.mood === 'happy' ? 'the party went' : 'I recovered'}.`);

export function help({ pet }: TalkContext): Answer {
  return say(
    `Ask me how I feel and why, what would cheer me up, what would make me thrive (or sick), who my fans are, how my season is going, my price, volume, liquidity or holders, any day this month ("how was Dec 3?"), my best and worst days, when I evolve, or what my traits mean. I only know what ${pet.token.symbol}'s data says.`,
  );
}

export function advice({ pet }: TalkContext): Answer {
  return say(
    `I'm a pet, not a financial advisor! I can't tell you what to buy or sell. I can tell you how I'm doing: ${fmtPct(pet.token.change24h)} today, ${fmtUsd(pet.token.liquidityUsd)} in my pool.`,
    'market',
  );
}

export function unknown({ pet }: TalkContext): Answer {
  return say(`Hmm, I didn't get that. Ask me why I feel ${pet.mood}, how my week went, who's selling, or when I evolve.`);
}

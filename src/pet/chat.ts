import { fmtNum, fmtPct, fmtUsd, type Pet } from './engine';

/**
 * Rule-based replies in the pet's voice, grounded only in the token's real data.
 * Swap `reply` for an LLM call later; keep the same data facts as context.
 */
export function reply(pet: Pet, question: string): string {
  const t = pet.token;
  const q = question.toLowerCase();
  const sellRatio = t.buys24h + t.sells24h > 0 ? t.sells24h / (t.buys24h + t.sells24h) : 0;

  if (/\b(why|sad|sick|ok|okay|wrong|feel|feeling|hurt)\b/.test(q)) {
    if (pet.mood === 'ghost') return `My pool is basically empty (${fmtUsd(t.liquidityUsd)} left). I'm a ghost now. Visit me in the Graveyard?`;
    if (pet.mood === 'critical') return `Most of my liquidity is gone, only ${fmtUsd(t.liquidityUsd)} left. If it keeps draining I won't make it.`;
    if (pet.mood === 'sick') {
      return sellRatio > 0.55
        ? `${Math.round(sellRatio * 100)}% of today's trades were sells (${fmtNum(t.sells24h)} vs ${fmtNum(t.buys24h)} buys). That's what's making me weak.`
        : `My liquidity is thin at ${fmtUsd(t.liquidityUsd)} and price is ${fmtPct(t.change24h)} today. I need people to come back.`;
    }
    if (pet.mood === 'hungry') return `Only ${fmtUsd(t.volume24h)} traded in the last day. I'm not sad, just hungry!`;
    return `I'm good! Price ${fmtPct(t.change24h)} today, ${fmtUsd(t.volume24h)} traded and ${fmtUsd(t.liquidityUsd)} in my pool.`;
  }
  if (/\b(whales?|top holders?|concentrat\w*)\b/.test(q) && t.top10HolderPct != null) {
    return `My top 10 holders own ${t.top10HolderPct.toFixed(1)}% of me. ${t.top10HolderPct >= 30 ? 'That’s a lot of whales — big sells from them would hurt.' : 'Nicely spread out, no single whale can sink me.'}`;
  }
  if (/\b(sold|sell|selling|sells|whales?|dump)\b/.test(q)) {
    return `In the last 24h there were ${fmtNum(t.sells24h)} sells and ${fmtNum(t.buys24h)} buys. I can't see wallet names, just the trades.`;
  }
  if (/\b(week|lately|history|day|today)\b/.test(q)) {
    return `Last hour ${fmtPct(t.change1h)}, last day ${fmtPct(t.change24h)}. I'm ${pet.ageDays} days old and a ${pet.stage} now.`;
  }
  if (/\b(holders?|friends?|family)\b/.test(q)) {
    return t.holders
      ? `I have ${fmtNum(t.holders)} holders${t.holdersChange24h != null ? ` (${fmtPct(t.holdersChange24h)} today)` : ''}.`
      : "I can't count my holders right now.";
  }
  if (/\b(evolve|grow|next|adult|legend)\b/.test(q)) {
    const next = pet.stage === 'Baby' ? '$250K' : pet.stage === 'Teen' ? '$1M' : pet.stage === 'Adult' ? '$10M' : null;
    return next ? `I'm a ${pet.stage}. I evolve when my market cap reaches ${next} (now ${fmtUsd(t.marketCapUsd)}).` : "I'm already a Legend!";
  }
  if (/\b(buy|invest|should|moon|price target)\b/.test(q)) {
    return "I'm a pet, not a financial advisor! I can only tell you how I'm feeling from the data.";
  }
  return `Ask me why I feel ${pet.mood}, who's selling, how my week went, or when I evolve.`;
}

export const SUGGESTIONS = ['Why do you feel like this?', 'Who is selling?', 'How was your week?', 'When do you evolve?'];

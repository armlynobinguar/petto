import { fmtPct, fmtUsd, petSays, type Pet } from '../pet/engine';
import { MOOD_LABEL } from '../pet/species';
import { inVoice } from '../pet/talk/voice';
import { ticker } from '../nft/metadata';
import { shareUrls } from '../share/links';
import { petTitle } from '../share/text';
import type { ActionKind } from './memo';
import type { ActionGetResponse, LinkedAction } from './spec';
import { fmtSol, MAX_TIP_SOL, MIN_TIP_SOL, TIP_PRESETS } from './tips';

/**
 * A pet as a Blink: its live share card, what it would say right now and
 * three things a fan can do from the post itself: cheer it, tip it or
 * collect it as an NFT. Everything happens on devnet.
 */

/** Where a pet's Action lives; `do` picks the button. */
export function actionUrl(origin: string, mint: string, query: Record<string, string> = {}): string {
  const qs = new URLSearchParams(query).toString();
  return `${new URL(origin).origin}/api/actions/pet/${mint}${qs ? `?${qs}` : ''}`;
}

/** The pet's buttons. A ghost can't eat, so it only takes flowers and keepsakes. */
export function petActions(pet: Pet, origin: string): LinkedAction[] {
  const mint = pet.token.address;
  const href = (query: Record<string, string>) => actionUrl(origin, mint, query);

  if (pet.mood === 'ghost') {
    return [
      { type: 'transaction', label: 'Leave a flower', href: href({ do: 'cheer' }) },
      { type: 'transaction', label: 'Keep it as an NFT', href: href({ do: 'collect' }) },
    ];
  }

  return [
    { type: 'transaction', label: 'Cheer (free)', href: href({ do: 'cheer' }) },
    ...TIP_PRESETS.map((sol): LinkedAction => ({ type: 'transaction', label: `Tip ${sol} SOL`, href: href({ do: 'tip', amount: sol }) })),
    {
      type: 'transaction',
      label: 'Tip',
      // Placeholders must survive URL encoding, so this href is put together by hand.
      href: `${actionUrl(origin, mint, { do: 'tip' })}&amount={amount}`,
      parameters: [{ type: 'number', name: 'amount', label: 'Any amount in SOL', required: true, min: MIN_TIP_SOL, max: MAX_TIP_SOL }],
    },
    { type: 'transaction', label: 'Collect as NFT', href: href({ do: 'collect' }) },
  ];
}

/** One line of the numbers behind the mood. */
function vitals(pet: Pet): string {
  const t = pet.token;
  return `${fmtPct(t.change24h)} today · ${fmtUsd(t.volume24h)} traded · ${fmtUsd(t.liquidityUsd)} liquidity`;
}

export function describePet(pet: Pet, origin: string): ActionGetResponse {
  const title = `${petTitle(pet)} is ${MOOD_LABEL[pet.mood]}`;
  const ending =
    pet.mood === 'ghost'
      ? 'Leave it a flower or keep it as an NFT, on Solana devnet.'
      : 'Cheer it, tip it or collect it as an NFT, right from this post (Solana devnet).';
  return {
    type: 'action',
    icon: shareUrls(origin, pet.token.address).image,
    title,
    description: `“${petSays(pet)}” ${vitals(pet)}. ${ending} Data by CoinGecko API.`,
    label: pet.mood === 'ghost' ? 'Leave a flower' : 'Cheer',
    links: { actions: petActions(pet, origin) },
  };
}

/** What the pet says once the fan's transaction has landed. */
export function thanksLine(pet: Pet, kind: ActionKind, lamports = 0): string {
  if (pet.mood === 'ghost') return kind === 'collect' ? `${pet.name} will live on in your wallet.` : `A flower for ${pet.name}. It would have liked that.`;
  switch (kind) {
    case 'cheer':
      return inVoice(pet, `I felt that! Thanks for cheering me on.`);
    case 'tip':
      return inVoice(pet, `${fmtSol(lamports)}? For me? Thank you!`);
    case 'collect':
      return inVoice(pet, `I'm in your wallet now. I'll change as ${ticker(pet.token.symbol)} changes.`);
  }
}

/** The card a Blink shows after the transaction: the pet, thanking the fan, with the buttons gone. */
export function thanked(pet: Pet, origin: string, kind: ActionKind, lamports = 0): ActionGetResponse {
  return {
    type: 'completed',
    icon: shareUrls(origin, pet.token.address).image,
    title: `${pet.name} says thanks`,
    description: `“${thanksLine(pet, kind, lamports)}” See it on ${pet.name}'s fan wall: ${shareUrls(origin, pet.token.address).profile}#fans`,
    label: 'Done',
  };
}

/** Shown when the pet can't be loaded: the card stays, with its buttons off and the reason. */
export function unavailable(origin: string, message: string): ActionGetResponse {
  return {
    type: 'action',
    icon: new URL('/og.png', origin).href,
    title: 'Petto — Your token, alive.',
    description: 'Any Solana token becomes a pet that lives off its live market data.',
    label: 'Unavailable',
    disabled: true,
    error: { message },
  };
}

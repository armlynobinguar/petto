import { isSolanaAddress } from '../nft/address';

/**
 * The tip jar: the devnet wallet every pet action sends to. Tips land in it,
 * and cheers and collects send it a zero-lamport transfer, so one address's
 * history holds every action for every pet, ready for the fan wall.
 *
 * It's a Petto-held devnet wallet, so tips are play money while pets live on
 * devnet. PETTO_TIP_JAR on the server points actions at another wallet.
 */
export const DEFAULT_TIP_JAR = 'E4dEkD8hzfuNUwn1FshTRhjYp7ZVkAhR8D6Nfz5XwFop';

export function tipJar(env: Record<string, string | undefined> = {}): string {
  const configured = env.PETTO_TIP_JAR?.trim();
  return configured && isSolanaAddress(configured) ? configured : DEFAULT_TIP_JAR;
}

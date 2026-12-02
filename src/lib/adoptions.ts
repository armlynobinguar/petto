/** Locally adopted pets (until on-chain minting lands). */
export interface Adoption {
  address: string;
  name: string;
  at: number;
}

const KEY = 'petto.adoptions.v1';

export function getAdoptions(): Adoption[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]') as Adoption[];
  } catch {
    return [];
  }
}

export function saveAdoption(a: Adoption) {
  const rest = getAdoptions().filter((x) => x.address !== a.address);
  localStorage.setItem(KEY, JSON.stringify([a, ...rest]));
}

export function adoptedName(address: string): string | undefined {
  return getAdoptions().find((a) => a.address === address)?.name;
}

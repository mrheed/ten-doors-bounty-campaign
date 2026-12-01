// Splits one bounty's reward pool into placement prizes, in whole cents, so the places add up to the pool exactly.
// More places on a bigger pool: a bounty where tenth place still pays looks winnable to more people.

export type Prize = { place: number; amount_usd: number; title: string | null };

export const MIN_POOL_USD = 2; // make.fun's limits.min_prize_usd

const WEIGHTS: Record<number, number[]> = {
  1: [1],
  2: [2, 1],
  3: [5, 3, 2],
  5: [8, 5, 3, 2, 2],
  10: [20, 14, 10, 8, 6, 5, 4, 3, 2, 2],
};

export function placesFor(poolUsd: number): number {
  if (poolUsd >= 40) return 10;
  if (poolUsd >= 15) return 5;
  if (poolUsd >= 6) return 3;
  if (poolUsd >= 3) return 2;
  return 1;
}

export function splitPool(poolUsd: number): Prize[] {
  if (!Number.isFinite(poolUsd) || poolUsd < MIN_POOL_USD) {
    throw new Error(`a bounty's pool must be at least $${MIN_POOL_USD}`);
  }
  const cents = Math.round(poolUsd * 100);
  const weights = WEIGHTS[placesFor(poolUsd)];
  const total = weights.reduce((a, b) => a + b, 0);
  const shares = weights.map((w) => Math.floor((cents * w) / total));
  shares[0] += cents - shares.reduce((a, b) => a + b, 0);
  return shares.map((c, i) => ({ place: i + 1, amount_usd: c / 100, title: i === 0 ? 'Winner' : null }));
}

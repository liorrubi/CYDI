/*
 * © 2026 Lior Rubinovich. All rights reserved.
 * Unauthorized copying, modification, distribution, or commercial use is prohibited.
 */
// Classic Run's approved rule NUMBERS (R4, Phase 2/3) - dependency-free, so the Worker's crawlable copy
// (worker/contentPages.ts) and the game engine (runEngine.ts, which re-exports them) read the very same values.
// No imports, no browser APIs, no Vite globals.

export const HIT_THRESHOLD = 60;
export const HEAL_EVERY = 5;
export const START_HEARTS = 3;
export const MAX_HEARTS = 5;
export const DAILY_MILESTONE_CAP = 600;

/** 5:+15 10:+30 15:+45 20:+60 25:+75 30:+90 (= 315), then +90 every 5 hits until the daily cap. */
export const MILESTONE_TABLE: readonly { hits: number; coins: number }[] = [
  { hits: 5, coins: 15 }, { hits: 10, coins: 30 }, { hits: 15, coins: 45 }, { hits: 20, coins: 60 }, { hits: 25, coins: 75 }, { hits: 30, coins: 90 },
];
export const MILESTONE_AFTER_30 = { every: 5, coins: 90 };
export function milestoneCoinsAt(hits: number): number {
  const t = MILESTONE_TABLE.find((m) => m.hits === hits);
  if (t) return t.coins;
  return hits > 30 && hits % MILESTONE_AFTER_30.every === 0 ? MILESTONE_AFTER_30.coins : 0;
}

/** Up to 3 Continues per run, each +2 hearts: a rewarded ad, or 150 / 300 / 500 coins. */
export const CONTINUE = { hearts: 2, prices: [150, 300, 500] as const };
export const MAX_CONTINUES = CONTINUE.prices.length;
/** End-of-run ×3 on milestone coins only: +2× the run's milestone coins, at most +150, at most 5 a day. */
export const MULTIPLIER = { minHits: 5, factor: 3, maxBonus: 150, dailyCap: 5 };

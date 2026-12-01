/*
 * © 2026 Lior Rubinovich. All rights reserved.
 * Unauthorized copying, modification, distribution, or commercial use is prohibited.
 */
// Classic Runs (0.61.0) - the save block's shape and its normalizer. Dependency-light on purpose: app/achievements.ts
// and services/saveData.ts read it, so it must not pull in ads, analytics or the stores.
import type { RunState } from "./runEngine";

export type RunLifetime = {
  runsFinished: number;
  totalHits: number;
  bestRun: number;
  /** most hits reached in a run before its first Continue */
  bestCleanRun: number;
  bestInARow: number;
  reachedFiveHearts: boolean;
  tier5Hits: number;
  bestAfterContinue: number;
};
export type RunTutorialStep = "memorize" | "draw" | "hit" | "heal" | "harder" | "coins" | "milestone" | "continue" | "best";
export type ClassicRunsSave = {
  run: RunState | null;
  best: number;
  /** best hits in a run that used no Continue */
  cleanBest: number;
  /** shape ids of the last ~80 rounds (variety between runs) */
  recent: string[];
  /** per LOCAL day: milestone coins paid (cap 600) and ×3 ads granted (cap 5) */
  today: { date: string; milestoneCoins: number; multipliers: number };
  lifetime: RunLifetime;
  tutorial: { introSeen: boolean; skipped: boolean; seen: RunTutorialStep[] };
  /** achievements unlocked (and already paid) during runs whose "tap to collect" banner was not shown yet */
  bannerQueue: string[];
  /**
   * Coins a committed round earned but not credited yet. Written in the SAME save write as the round's commit marker,
   * then each one is credited and removed in ONE write (coinsStore.creditAtomically) - so a kill at any moment can
   * neither lose a reward (it is credited on the next open) nor pay it twice.
   */
  pendingCredits: RunPendingCredit[];
};
export type RunPendingCredit = { id: string; source: "shape_stars" | "run_milestone"; amount: number };

const emptyLifetime = (): RunLifetime => ({ runsFinished: 0, totalHits: 0, bestRun: 0, bestCleanRun: 0, bestInARow: 0, reachedFiveHearts: false, tier5Hits: 0, bestAfterContinue: 0 });

export function localDateKey(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

const num = (v: unknown, d = 0) => (typeof v === "number" && Number.isFinite(v) ? v : d);

/** Normalizes the stored block (absent, partial or from an older shape) - never throws, never loses a valid field. */
export function normalizeRunsSave(raw: unknown): ClassicRunsSave {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<ClassicRunsSave>;
  const lt = { ...emptyLifetime(), ...(r.lifetime ?? {}) };
  const date = localDateKey();
  const today = r.today && r.today.date === date ? { date, milestoneCoins: num(r.today.milestoneCoins), multipliers: num(r.today.multipliers) } : { date, milestoneCoins: 0, multipliers: 0 };
  const run = r.run && typeof r.run === "object" && typeof r.run.runId === "string" ? (r.run as RunState) : null;
  return {
    run,
    best: num(r.best),
    cleanBest: num(r.cleanBest),
    recent: Array.isArray(r.recent) ? r.recent.filter((x) => typeof x === "string").slice(-80) : [],
    today,
    lifetime: lt,
    tutorial: { introSeen: r.tutorial?.introSeen === true, skipped: r.tutorial?.skipped === true, seen: Array.isArray(r.tutorial?.seen) ? r.tutorial!.seen : [] },
    bannerQueue: Array.isArray(r.bannerQueue) ? r.bannerQueue.filter((x) => typeof x === "string") : [],
    pendingCredits: Array.isArray(r.pendingCredits)
      ? r.pendingCredits.filter((c) => c && typeof c.id === "string" && (c.source === "shape_stars" || c.source === "run_milestone") && typeof c.amount === "number" && c.amount > 0)
      : [],
  };
}


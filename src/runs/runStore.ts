/*
 * © 2026 Lior Rubinovich. All rights reserved.
 * Unauthorized copying, modification, distribution, or commercial use is prohibited.
 */
// Classic Runs (0.61.0) - storage and side effects around the pure engine (runEngine.ts).
//
// Persistence: one optional save block, progress.classicRuns, normalized on every read (older saves have none).
// Reward safety, the codebase's established rule (achievementRewards.ts, drawingStreakStore.ts): STATE FIRST, COINS
// SECOND. A round's commit marker (run.lastCommittedRound), the Collection change and the run/lifetime/day counters
// land in ONE updateSaveData write; only then are coins credited. A kill in between can at worst lose that round's
// coins - it can never pay twice, and a resumed or re-rendered round is never committed again.
import { getAllShapes, getCategories, getShapesForCategory } from "../content/contentRepository";
import { trackEvent } from "../services/analytics";
import { withGameCoins } from "../services/economyAnalytics";
import { creditAtomically, spendAtomically } from "../services/coinsStore";
import type { SaveData } from "../services/saveData";
import { getSaveData, updateSaveData } from "../services/saveStore";
import { getCategoryCompletedCount, getCompletedShapeIds, getFrontierIndex, getProgress, markShapeCompleted, normalizeProgress } from "../services/shapeChallengeProgress";
import { getUnlockedCategoryIds, nextCategoryUnlockPrice } from "../services/categoryUnlockStore";
import { bankNewAchievements } from "../services/achievementRewards";
import { recordStreakActivity } from "../services/drawingStreakStore";
import { recordSuccessfulDrawing } from "../services/successfulDrawingsStore";
// 0.61.0 (Phase 3, owner decision): Run rounds NEVER touch the Classic interstitial controller. Run has its own,
// independent lane (runInterstitials.ts), OFF by default.
import { recordRunRoundCompleted } from "../services/ads/runInterstitials";
import { MAX_RUN_ROUND, runsBucket } from "../services/analyticsSchema";
import type { CategoryId } from "../engine/shapeLibrary";
import { normalizeRunsSave, type ClassicRunsSave, type RunLifetime, type RunPendingCredit, type RunTutorialStep } from "./runSaveModel";
export type { ClassicRunsSave, RunLifetime, RunTutorialStep } from "./runSaveModel";
import {
  CLASSIC_COMPLETE_SCORE, MAX_HEARTS, MULTIPLIER, advance, applyContinue, canContinue, commitRound, continuePrice, multiplierBonus, newRun, pickRound, retryRound,
  type ClassicView, type LastResult, type RunState,
} from "./runEngine";

export function getRunsSave(): ClassicRunsSave {
  const s = normalizeRunsSave(getSaveData().progress.classicRuns);
  // A pending round whose shape no longer exists (catalog change) is dropped, never rendered.
  if (s.run?.pending && !getAllShapes().some((x) => x.id === s.run!.pending!.shapeId)) return { ...s, run: { ...s.run, pending: null, status: "ended", ui: "summary" } };
  return s;
}
function writeRuns(mutator: (s: ClassicRunsSave) => ClassicRunsSave): ClassicRunsSave {
  let out: ClassicRunsSave | null = null;
  updateSaveData((data) => {
    out = mutator(normalizeRunsSave(data.progress.classicRuns));
    data.progress.classicRuns = out;
  });
  return out!;
}

export const hasActiveRun = (s: ClassicRunsSave = getRunsSave()) => !!s.run && s.run.status !== "ended";

/** The player's real Classic state, as the engine needs it. */
export function classicView(): ClassicView {
  const progress = getProgress();
  const unlocked = getUnlockedCategoryIds();
  const cats = getCategories();
  const accessible = cats.filter((c) => unlocked.includes(c.id) || getCategoryCompletedCount(progress, c.id) > 0).map((c) => c.id);
  const frontier: Record<string, string | undefined> = {};
  const completed: Record<string, string[]> = {};
  for (const c of cats) {
    const shapes = getShapesForCategory(c.id);
    frontier[c.id] = shapes[getFrontierIndex(progress, c.id, shapes)]?.id;
    completed[c.id] = getCompletedShapeIds(progress, c.id);
  }
  return {
    shapes: getAllShapes(), accessible, frontier, completed, bestScores: progress.bestScores, nextUnlockPrice: nextCategoryUnlockPrice(),
    categoryName: (id) => cats.find((c) => c.id === id)?.name ?? id,
  };
}

// ---------------- run lifecycle ----------------
function withNextRound(s: ClassicRunsSave, run: RunState): ClassicRunsSave {
  const firstEverRun = s.lifetime.runsFinished === 0 && Object.values(getProgress().bestScores).length === 0;
  return { ...s, run: { ...run, ui: "round", pending: pickRound(run, classicView(), s.recent, firstEverRun) } };
}
/** After a Continue (coins or ad, Android or web): retry the shape just missed; a shape gone from the catalog falls back to a new round. */
function withRetryRound(s: ClassicRunsSave, run: RunState): ClassicRunsSave {
  const retry = retryRound(run);
  return retry && getAllShapes().some((x) => x.id === retry.shapeId) ? { ...s, run: { ...run, ui: "round", pending: retry } } : withNextRound(s, run);
}

/** Ends the active run (if any) and counts it once. Returns the achievements it unlocked (paid, pending reveal). */
export function endActiveRun(): string[] {
  let ended = false;
  writeRuns((s) => {
    const r = s.run;
    if (!r || r.status === "ended") return s;
    ended = true;
    reportRunEnded(s, r);
    return {
      ...s,
      run: { ...r, pending: null, status: "ended", ui: "summary" },
      best: Math.max(s.best, r.hits),
      cleanBest: r.continuesUsed > 0 ? s.cleanBest : Math.max(s.cleanBest, r.hits),
      lifetime: { ...s.lifetime, runsFinished: s.lifetime.runsFinished + 1 },
    };
  });
  if (!ended) return [];
  const ids = bankNewAchievements(getProgress(), { pending: true }).map((a) => a.id);
  if (ids.length) writeRuns((s) => ({ ...s, bannerQueue: [...s.bannerQueue, ...ids] }));
  return ids;
}

/** run_ended (telemetry, AE only): bounded counts of the run that is ending. Never throws into the end of a run. */
function reportRunEnded(s: ClassicRunsSave, r: RunState): void {
  try {
    const cap = (n: number, max: number) => Math.max(0, Math.min(max, Math.floor(n)));
    const continuesUsed = cap(r.continuesUsed, 3);
    const continueAds = Math.min(cap(r.continueAds ?? 0, 3), continuesUsed);
    const roundCount = cap(r.history.length, MAX_RUN_ROUND);
    trackEvent("run_ended", {
      endReason: r.status === "out" ? "out" : "quit",
      hits: Math.min(cap(r.hits, MAX_RUN_ROUND), roundCount),
      roundCount,
      continuesUsed,
      continueAds,
      continueOffers: Math.max(cap(r.continueOffers ?? 0, 3), continuesUsed),
      x3Eligible: multiplierBonus(r) > 0 && s.today.multipliers < MULTIPLIER.dailyCap,
      coinsEarned: cap(r.milestoneCoins + r.classicCoins, 1_000_000),
      newBest: r.hits > 0 && r.hits > s.best,
      runsBucket: runsBucket(s.lifetime.runsFinished + 1),
    });
  } catch {
    /* analytics never breaks a run */
  }
}

/** The summary showed (and the player collected) this achievement's banner. */
export function popAchievementBanner(id: string): void {
  writeRuns((s) => ({ ...s, bannerQueue: s.bannerQueue.filter((x) => x !== id) }));
}

export function startNewRun(): ClassicRunsSave {
  endActiveRun();
  return writeRuns((s) => withNextRound({ ...s, tutorial: { ...s.tutorial, introSeen: true } }, newRun(`r${Date.now().toString(36)}`)));
}

/** "Next round" from a playing result (only when this round was committed and no round is pending). */
export function startNextRound(): ClassicRunsSave {
  return writeRuns((s) => (s.run && s.run.status === "playing" && !s.run.pending ? withNextRound(s, advance(s.run)) : s));
}

/** Persists peek/drawing progress of the CURRENT pending round (ignored if the round changed meanwhile). */
export function patchPending(runId: string, round: number, patch: Partial<NonNullable<RunState["pending"]>>): void {
  writeRuns((s) => (s.run?.pending && s.run.runId === runId && s.run.round === round ? { ...s, run: { ...s.run, pending: { ...s.run.pending, ...patch } } } : s));
}

export function setRunUi(ui: RunState["ui"]): ClassicRunsSave {
  return writeRuns((s) => (s.run ? { ...s, run: { ...s.run, ui } } : s));
}

/** game_started for the pending round (at the end of its peek), with the round's number in its run. */
export function reportRoundStarted(shapeId: string): void {
  const def = getAllShapes().find((s) => s.id === shapeId);
  if (!def) return;
  const round = getRunsSave().run?.round ?? 1;
  trackEvent("game_started", { gameType: "classicRun", category: def.category as CategoryId, contentKey: shapeId, roundIndex: Math.max(1, Math.min(round, MAX_RUN_ROUND)) });
}

/**
 * Scores the pending round once and applies everything it earned. Order: one save write (commit marker + Collection
 * + run/lifetime/day counters) -> coins -> streak/achievements -> analytics -> interstitial cadence.
 */
export function commitScoredRound(score: number, attempt: LastResult["attempt"]): ClassicRunsSave {
  const before = getRunsSave();
  if (!before.run?.pending) return before;
  const view = classicView();
  const res = commitRound(before.run, view, score, before.today.milestoneCoins);
  if (!res) return setRunUi("result"); // already committed: no second reward
  const r = res.run;
  const pendTier = before.run.pending.tier;
  const newBest = !before.run.pbCelebrated && before.best >= 3 && r.hits === before.best + 1;

  const credits: RunPendingCredit[] = [];
  if (res.classic && res.classic.coins > 0) credits.push({ id: `${r.runId}:${r.round}:stars`, source: "shape_stars", amount: res.classic.coins });
  if (res.milestoneCoins > 0) credits.push({ id: `${r.runId}:${r.round}:milestone`, source: "run_milestone", amount: res.milestoneCoins });
  const mutate = (s: ClassicRunsSave): ClassicRunsSave => {
    const lt = s.lifetime;
    return {
      ...s,
      pendingCredits: [...s.pendingCredits, ...credits],
      recent: [...s.recent, res.record.shapeId].slice(-80),
      today: { ...s.today, milestoneCoins: s.today.milestoneCoins + res.milestoneCoins },
      lifetime: {
        ...lt,
        totalHits: lt.totalHits + (res.record.hit ? 1 : 0),
        bestRun: Math.max(lt.bestRun, r.hits),
        bestCleanRun: r.continuesUsed === 0 ? Math.max(lt.bestCleanRun, r.hits) : lt.bestCleanRun,
        bestInARow: Math.max(lt.bestInARow, r.maxInARow),
        reachedFiveHearts: lt.reachedFiveHearts || r.hearts >= MAX_HEARTS,
        tier5Hits: lt.tier5Hits + (res.record.hit && pendTier === 5 ? 1 : 0),
        bestAfterContinue: r.continuesUsed > 0 ? Math.max(lt.bestAfterContinue, r.hits - r.hitsAtContinue) : lt.bestAfterContinue,
      },
      run: {
        ...r, pbCelebrated: r.pbCelebrated || newBest, ui: "result",
        lastResult: {
          record: res.record, attempt, classicCoins: res.classic?.coins ?? 0, classicLine: res.classicLine,
          milestoneCoins: res.milestoneHits !== null ? res.milestoneCoins : null, milestoneHits: res.milestoneHits, capped: res.capped,
          heartDelta: res.heartDelta, celebrate: res.celebrate, newBest, achievements: [],
        },
      },
    };
  };
  // ONE write: the commit marker, the run/lifetime/day counters, the coins owed (pendingCredits) AND the Collection change.
  let saved = before;
  updateSaveData((data) => {
    const cur = normalizeRunsSave(data.progress.classicRuns);
    if (!cur.run || cur.run.runId !== before.run!.runId || cur.run.lastCommittedRound >= before.run!.round) return; // raced: already committed
    saved = mutate(cur);
    data.progress.classicRuns = saved;
    const c = res.classic;
    if (c) {
      let p = data.progress.shapeChallenge;
      if (c.completes) p = markShapeCompleted(p, c.category, c.shapeId);
      if (c.newBest !== null) p = { ...p, bestScores: { ...p.bestScores, [c.shapeId]: c.newBest } };
      data.progress.shapeChallenge = normalizeProgress(p);
    }
  });
  if (saved === before) return setRunUi("result");

  // Each owed amount is credited and cleared in one write (a kill before this line is recovered by settleRunCredits).
  settleRunCredits();
  if (score >= CLASSIC_COMPLETE_SCORE) recordSuccessfulDrawing();
  // Every scored Run round is one of today's Drawing Streak drawings; the key makes a resumed round count once.
  recordStreakActivity("classic", { key: `run:${r.runId}:${r.round}` });
  const unlocked = bankNewAchievements(getProgress(), { pending: true }).map((a) => a.id);

  const def = getAllShapes().find((s) => s.id === res.record.shapeId);
  if (def) {
    const base = { gameType: "classicRun" as const, category: def.category as CategoryId, contentKey: def.id };
    trackEvent("game_completed", { ...withGameCoins(base, res.record.coins), roundIndex: Math.max(1, Math.min(r.round, MAX_RUN_ROUND)) });
  }
  // Run's own interstitial lane only (OFF by default; never Classic's counters, caps or cells).
  recordRunRoundCompleted();

  return unlocked.length
    ? writeRuns((s) => (s.run?.lastResult ? { ...s, bannerQueue: [...s.bannerQueue, ...unlocked], run: { ...s.run, lastResult: { ...s.run.lastResult, achievements: unlocked } } } : s))
    : saved;
}

/** Removes one owed credit inside the write and returns its coins (0 when it was already credited). */
function claimRunCredit(id: string): (data: SaveData) => number {
  return (data) => {
    const s = normalizeRunsSave(data.progress.classicRuns);
    const c = s.pendingCredits.find((x) => x.id === id);
    if (!c) return 0;
    data.progress.classicRuns = { ...s, pendingCredits: s.pendingCredits.filter((x) => x.id !== id) };
    return c.amount;
  };
}

/** Credits every coin a committed round still owes - after each commit, and on every open (crash recovery). */
export function settleRunCredits(): number {
  let total = 0;
  for (const c of getRunsSave().pendingCredits) {
    total += c.source === "shape_stars" ? creditAtomically(claimRunCredit(c.id), "shape_stars") : creditAtomically(claimRunCredit(c.id), "run_milestone");
  }
  return total;
}

export function markResultFxPlayed(round: number): void {
  writeRuns((s) => (s.run?.lastResult && s.run.lastCommittedRound === round ? { ...s, run: { ...s.run, lastResult: { ...s.run.lastResult, fxPlayed: true } } } : s));
}

/** From a result: to the Continue screen, the summary, or nothing (the caller then starts the next round). */
export function resolveOutOfHearts(): { ended: string[] | null; save: ClassicRunsSave } {
  const s = getRunsSave();
  if (!s.run || s.run.status !== "out") return { ended: null, save: s };
  if (canContinue(s.run)) {
    // Counted once per out-of-hearts (a refresh of the Continue screen is not a new offer).
    const counted = s.run.ui === "over" ? setRunUi("over") : writeRuns((cur) => (cur.run ? { ...cur, run: { ...cur.run, ui: "over", continueOffers: (cur.run.continueOffers ?? 0) + 1 } } : cur));
    return { ended: null, save: counted };
  }
  const ended = endActiveRun();
  return { ended, save: getRunsSave() };
}

/** Continue granted (ad watched, or coins). `expectedUsed` guards double taps: each Continue is granted once. */
export function grantContinue(expectedUsed: number, viaCoins: boolean): boolean {
  const s = getRunsSave();
  if (!s.run || !canContinue(s.run) || s.run.continuesUsed !== expectedUsed) return false;
  // Coins: the Continue and its price are ONE write (spendAtomically) - never a free or a double-charged Continue.
  if (viaCoins) return spendAtomically(claimContinue(expectedUsed), "run_continue") > 0;
  writeRuns((cur) =>
    cur.run && canContinue(cur.run) && cur.run.continuesUsed === expectedUsed
      ? withRetryRound(cur, { ...applyContinue(cur.run), continueAds: (cur.run.continueAds ?? 0) + 1 })
      : cur,
  );
  return true;
}

/** Applies the Continue inside the write and returns its price (0 = not allowed any more: double tap, already used). */
function claimContinue(expectedUsed: number): (data: SaveData) => number {
  return (data) => {
    const cur = normalizeRunsSave(data.progress.classicRuns);
    if (!cur.run || !canContinue(cur.run) || cur.run.continuesUsed !== expectedUsed) return 0;
    data.progress.classicRuns = withRetryRound(cur, applyContinue(cur.run));
    return continuePrice(cur.run);
  };
}

/** ×3 granted (ad watched). Marks the run first, then credits the capped bonus once. Returns the coins credited. */
export function grantMultiplier(): number {
  // 0.61.0: its own coin source (run_multiplier, reported by coin_earned) - Classic's ad_multiplier series stays Classic.
  return creditAtomically(claimMultiplier, "run_multiplier");
}

/** Marks the ×3 as claimed (run + today's count) inside the write and returns the capped bonus (0 = not eligible). */
function claimMultiplier(data: SaveData): number {
  const cur = normalizeRunsSave(data.progress.classicRuns);
  if (!cur.run) return 0;
  const bonus = multiplierBonus(cur.run);
  if (bonus <= 0 || cur.today.multipliers >= MULTIPLIER.dailyCap) return 0;
  data.progress.classicRuns = { ...cur, run: { ...cur.run, multiplierClaimed: true, multiplierBonus: bonus }, today: { ...cur.today, multipliers: cur.today.multipliers + 1 } };
  return bonus;
}

export function canOfferMultiplier(s: ClassicRunsSave = getRunsSave()): boolean {
  return !!s.run && multiplierBonus(s.run) > 0 && s.today.multipliers < MULTIPLIER.dailyCap;
}

// ---------------- tutorial ----------------
export function markTutorialSeen(step: RunTutorialStep): void {
  writeRuns((s) => ({ ...s, tutorial: { ...s.tutorial, seen: [...new Set([...s.tutorial.seen, step])] } }));
}
export function skipTutorial(): void {
  writeRuns((s) => ({ ...s, tutorial: { ...s.tutorial, skipped: true, introSeen: true } }));
}
/** The first-use tutorial (shown once, before the first run) was played to the end. */
export function completeTutorial(): void {
  writeRuns((s) => ({ ...s, tutorial: { ...s.tutorial, introSeen: true } }));
}
export function replayTutorial(): void {
  writeRuns((s) => ({ ...s, tutorial: { introSeen: false, skipped: false, seen: [] } }));
}

/** Tests only: replace the whole Runs block as-is. */
export function _writeRunsSaveForTests(s: ClassicRunsSave): void {
  writeRuns(() => s);
}

/** Tests only: replace the active run as-is. */
export function _writeRunForTests(run: RunState): void {
  writeRuns((s) => ({ ...s, run }));
}

/** Achievement progress for app/achievements.ts (computeAchievementStats). */
export function getRunLifetime(): RunLifetime {
  return getRunsSave().lifetime;
}

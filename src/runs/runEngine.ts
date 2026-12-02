/*
 * © 2026 Lior Rubinovich. All rights reserved.
 * Unauthorized copying, modification, distribution, or commercial use is prohibited.
 */
// Classic Runs (0.61.0) - the pure engine: no React, no I/O, no storage. It decides the next round, what a scored
// round earns, and how a run moves (hearts, milestones, Continues). runStore.ts applies its decisions to the real
// save (Collection, wallet, achievements) - always state first, coins second, so nothing is ever paid twice.
//
// Approved economy (owner, Phase 1 R4): no per-shape Run coins and no full-hearts bonus; the only Run reward is the
// cumulative-hit milestone table below (daily cap 600). Classic shapes inside a run pay the real Classic star delta
// ONLY for genuine Collection progress (completing the frontier at >= 70, or improving a completed shape's stars).
import type { ShapeDefinition } from "../engine/shapeLibrary";
import type { DrawingPath } from "../types/Challenge";
/** A drawing as persisted: its points (with timestamps) and stroke breaks. */
export type StoredDrawing = { points: DrawingPath["points"]; breaks: number[] };
import { coinsForStars, starRatingForScore, SHAPE_CHALLENGE_PASS_SCORE } from "../app/constants";
import { SHAPE_TIER } from "./shapeDifficulty";

// ---------- approved rules (numbers live in runRules.ts, shared with the Worker's crawlable copy) ----------
import { DAILY_MILESTONE_CAP, milestoneCoinsAt } from "./runRules";
export { CONTINUE, DAILY_MILESTONE_CAP, HEAL_EVERY, HIT_THRESHOLD, MAX_CONTINUES, MAX_HEARTS, MILESTONE_AFTER_30, MILESTONE_TABLE, MULTIPLIER, START_HEARTS, milestoneCoinsAt } from "./runRules";
export const CLASSIC_COMPLETE_SCORE = SHAPE_CHALLENGE_PASS_SCORE; // 70, unchanged Classic rule

export function nextMilestone(hits: number): { hits: number; coins: number; prev: number } {
  const prev = Math.floor(hits / 5) * 5;
  return { hits: prev + 5, coins: milestoneCoinsAt(prev + 5), prev };
}

import { CONTINUE, HEAL_EVERY, HIT_THRESHOLD, MAX_CONTINUES, MAX_HEARTS, MULTIPLIER, START_HEARTS } from "./runRules";

// ---------- celebrations (cumulative run hits; separate from the 5-in-a-row heart streak) ----------
const CELEBRATION_HITS = [5, 10, 20, 30, 50, 75, 100];
export function isCelebration(hits: number): boolean {
  return CELEBRATION_HITS.includes(hits) || (hits > 100 && hits % 50 === 0);
}
const CHEERS: Record<number, [string, string]> = {
  5: ["Warming up!", "5 hits in this run"], 10: ["On a roll!", "10 hits - your memory is sharp"], 20: ["Sharp eye!", "20 hits - shapes are getting tougher"],
  30: ["Unstoppable!", "30 hits in one run"], 50: ["Half-century!", "50 hits - a serious run"], 75: ["Elite artist!", "75 hits - rare territory"],
  100: ["LEGENDARY!", "100 hits in a single run"],
};
export function celebrationFor(hits: number): { title: string; sub: string; big: boolean } {
  const [title, sub] = CHEERS[hits] ?? (hits < 30 ? ["Coin milestone!", `${hits} hits in this run`] : ["Incredible!", `${hits} hits - keep going`]);
  return { title, sub, big: hits >= 50 };
}

// ---------- difficulty ----------
/** Level grows with HITS only: hits 0-2 -> T1, then +1 tier every 6 hits (8 -> T2, 14 -> T3, 20 -> T4, 26 -> T5), blended. */
export function difficultyFor(hits: number): number {
  return Math.min(5, 1 + Math.max(0, hits - 2) / 6);
}
export function peekMsFor(hits: number, isFirstRound: boolean): number {
  if (isFirstRound) return 3000;
  if (hits < 8) return 2500;
  if (hits < 25) return 2000;
  if (hits < 40) return 1600;
  return 1500;
}
/** The tier for the next round. After a miss: a breather one tier below the current level. */
export function tierFor(hits: number, afterMiss: boolean, rand: () => number): number {
  const d = difficultyFor(hits);
  const base = Math.floor(d);
  if (afterMiss) return Math.max(1, base - 1);
  const frac = d - base;
  return Math.min(5, frac > 0 && rand() < frac ? base + 1 : base);
}
export const tierOf = (shapeId: string): number => SHAPE_TIER[shapeId] ?? 3;

// ---------- the player's real Classic state, as the engine needs it ----------
export type ClassicView = {
  shapes: ShapeDefinition[];
  /** categories the player can play in Classic (bought, free, or played under the pre-paywall rules) */
  accessible: string[];
  /** first not-yet-completed shape per category (absent = category finished) */
  frontier: Record<string, string | undefined>;
  completed: Record<string, string[]>;
  bestScores: Record<string, number>;
  /** price of the next category in Classic (purchase order), for the Discovery line */
  nextUnlockPrice: number;
  categoryName: (id: string) => string;
};

export type RoundType = "classic" | "bonus" | "discovery";
function classify(v: ClassicView, s: ShapeDefinition): RoundType {
  if (!v.accessible.includes(s.category)) return "discovery";
  if (v.frontier[s.category] === s.id) return "classic";
  const done = (v.completed[s.category] ?? []).includes(s.id);
  if (done && starRatingForScore(v.bestScores[s.id] ?? 0) < 5) return "classic";
  return "bonus";
}
/** Share of Classic rounds by experience (completed shapes): new players mostly progress their map. */
function classicShare(v: ClassicView): number {
  const total = Object.values(v.completed).reduce((a, l) => a + l.length, 0);
  return total < 15 ? 0.7 : total < 80 ? 0.55 : 0.45;
}

// ---------- run state (persisted whole in progress.classicRuns.run) ----------
export type RoundRecord = { shapeId: string; type: RoundType; score: number; hit: boolean; coins: number };
export type Pending = {
  shapeId: string;
  type: RoundType;
  tier: number;
  peekMs: number;
  /** ms of the peek already shown; a peek interrupted WITHOUT a clean pause counts as fully shown */
  peekShownMs: number;
  peekRunningSince: number | null;
  peekDone: boolean;
  /** strokes drawn so far (points + breaks), so a pause restores the exact drawing */
  drawing: StoredDrawing | null;
};
export type LastResult = {
  record: RoundRecord;
  attempt: StoredDrawing;
  classicCoins: number;
  classicLine: string;
  milestoneCoins: number | null;
  milestoneHits: number | null;
  capped: boolean;
  heartDelta: -1 | 0 | 1;
  celebrate: boolean;
  newBest: boolean;
  achievements: string[];
  fxPlayed?: boolean;
};
export type RunUi = "round" | "result" | "over" | "summary";
export type RunState = {
  runId: string;
  round: number;
  hits: number;
  hearts: number;
  healStreak: number;
  afterMiss: boolean;
  seen: string[];
  history: RoundRecord[];
  lastCommittedRound: number;
  milestonesPaid: number[];
  milestoneCoins: number;
  classicCoins: number;
  continuesUsed: number;
  hitsAtContinue: number;
  inARow: number;
  maxInARow: number;
  maxHearts: number;
  tier5Hits: number;
  pbCelebrated: boolean;
  justContinued: boolean;
  multiplierClaimed: boolean;
  multiplierBonus: number;
  /** 0.61.0 telemetry (optional: runs saved by earlier test builds have none): Continue screens shown, Continues via an ad. */
  continueOffers?: number;
  continueAds?: number;
  status: "playing" | "out" | "ended";
  ui: RunUi;
  lastResult: LastResult | null;
  pending: Pending | null;
  startedAt: number;
};

export function newRun(runId: string, now = Date.now()): RunState {
  return {
    runId, round: 1, hits: 0, hearts: START_HEARTS, healStreak: 0, afterMiss: false, seen: [], history: [],
    lastCommittedRound: 0, milestonesPaid: [], milestoneCoins: 0, classicCoins: 0,
    continuesUsed: 0, hitsAtContinue: 0, inARow: 0, maxInARow: 0, maxHearts: START_HEARTS, tier5Hits: 0, pbCelebrated: false,
    justContinued: false, multiplierClaimed: false, multiplierBonus: 0, status: "playing", ui: "round", lastResult: null, pending: null, startedAt: now,
  };
}

/** Picks the next round (only when no round is pending). `rand` is injectable for tests. */
export function pickRound(run: RunState, v: ClassicView, recent: string[], firstEverRun: boolean, rand: () => number = Math.random): Pending {
  const tier = tierFor(run.hits, run.afterMiss, rand);
  const maxTier = Math.max(tier, Math.ceil(difficultyFor(run.hits)));
  const lastCat = run.history.length ? v.shapes.find((s) => s.id === run.history[run.history.length - 1].shapeId)?.category ?? null : null;
  const unseen = v.shapes.filter((s) => !run.seen.includes(s.id));
  const pool = unseen.length ? unseen : v.shapes; // every shape used -> repeats
  const cands = pool.map((def) => ({ def, tier: tierOf(def.id), type: classify(v, def) }));
  type C = (typeof cands)[number];

  const share = classicShare(v);
  const r = rand();
  let want: RoundType = r < share ? "classic" : r < share + (1 - share) / 2 ? "bonus" : "discovery";
  if (run.hits < 3 && want === "discovery") want = "bonus";
  const firstEver = firstEverRun && run.round === 1;
  if (firstEver) want = "classic"; // a brand-new player's very first round is their Classic frontier

  // Bonus / Discovery must match the chosen tier exactly (then +-1); Classic rounds may be EASIER (real frontier
  // shapes) but never harder than the current level.
  const tierOk = (c: C, type: RoundType, relax: number) =>
    type === "classic" ? c.tier <= maxTier && c.tier >= Math.max(1, tier - 1 - relax) : Math.abs(c.tier - tier) <= relax;
  const fits = (c: C, type: RoundType, relax: number) => c.type === type && tierOk(c, type, relax) && (run.hits < 3 || c.def.category !== lastCat);
  const order: [RoundType, number][] = [[want, 0], ["bonus", 0], ["discovery", 0], ["classic", 0], [want, 1], ["bonus", 1], ["classic", 1], ["discovery", 1], ["bonus", 4], ["classic", 4], ["discovery", 4]];
  let picked: C | undefined;
  for (const [type, relax] of order) {
    if (type === "discovery" && run.hits < 3 && !firstEver && relax < 4) continue;
    let list = cands.filter((c) => fits(c, type, relax));
    const fresh = list.filter((c) => !recent.includes(c.def.id)); // variety between runs
    if (fresh.length) list = fresh;
    if (type === "classic") {
      const frontier = list.filter((c) => v.frontier[c.def.category] === c.def.id);
      if (firstEver) list = frontier.length ? frontier : list;
      else if (frontier.length && rand() < 0.6) list = frontier;
    }
    if (list.length) { picked = list[Math.floor(rand() * list.length)]; break; }
  }
  if (!picked) picked = cands[Math.floor(rand() * cands.length)];
  return {
    shapeId: picked.def.id, type: picked.type, tier: picked.tier,
    peekMs: peekMsFor(run.hits, run.round === 1), peekShownMs: 0, peekRunningSince: null, peekDone: false, drawing: null,
  };
}

/** What a scored round changes in the player's Classic Collection (null = nothing). */
export type ClassicUpdate = { category: string; shapeId: string; completes: boolean; newBest: number | null; coins: number };
export type CommitResult = {
  run: RunState;
  classic: ClassicUpdate | null;
  classicLine: string;
  record: RoundRecord;
  milestoneHits: number | null;
  milestoneCoins: number;
  capped: boolean;
  heartDelta: -1 | 0 | 1;
  celebrate: boolean;
};

/**
 * Scores the pending round ONCE (null when already committed: `round <= lastCommittedRound`).
 * `milestoneCoinsToday` = milestone coins already paid today (the daily cap).
 */
export function commitRound(run: RunState, v: ClassicView, score: number, milestoneCoinsToday: number): CommitResult | null {
  const pend = run.pending;
  if (!pend || run.round <= run.lastCommittedRound) return null;
  const def = v.shapes.find((s) => s.id === pend.shapeId);
  const cat = def?.category ?? "";
  const name = def?.name ?? pend.shapeId;
  const hit = score >= HIT_THRESHOLD;

  let classic: ClassicUpdate | null = null;
  let classicLine: string;
  if (pend.type === "classic") {
    const prevBest = v.bestScores[pend.shapeId];
    const stars = starRatingForScore(score);
    const isFrontier = v.frontier[cat] === pend.shapeId;
    const completes = isFrontier && score >= CLASSIC_COMPLETE_SCORE;
    const alreadyCompleted = (v.completed[cat] ?? []).includes(pend.shapeId);
    let coins = 0;
    if (completes || alreadyCompleted) {
      // Same star-delta rule as Classic (shapeRoundOutcome.ts), measured from the shape's previous best.
      const prevStars = prevBest !== undefined ? starRatingForScore(prevBest) : -1;
      coins = Math.max(0, coinsForStars(stars) - coinsForStars(prevStars));
      const newBest = prevBest === undefined || score > prevBest ? score : null;
      classic = { category: cat, shapeId: pend.shapeId, completes, newBest, coins };
    }
    const starTxt = "★".repeat(stars) + "☆".repeat(5 - stars);
    classicLine = completes
      ? `Classic · ${name} completed ${starTxt}${coins ? ` · +${coins} 🪙` : ""}`
      : isFrontier
        ? `Classic · ${name}: ${CLASSIC_COMPLETE_SCORE}% completes it on your map`
        : `Classic · ${name} ${starTxt}${coins ? ` · improved +${coins} 🪙` : " · no improvement"}`;
  } else {
    classicLine = pend.type === "discovery"
      ? `🔒 ${v.categoryName(cat)} · ${name} · unlock ${v.categoryName(cat)} in Classic for ${v.nextUnlockPrice.toLocaleString("en-US")} 🪙`
      : `Run shape · ${name}`;
  }

  let { hearts, hits, healStreak, inARow } = run;
  let heartDelta: -1 | 0 | 1 = 0;
  if (hit) {
    hits++; healStreak++; inARow++;
    if (healStreak >= HEAL_EVERY) {
      healStreak = 0; // the streak restarts after every completed 5-in-a-row (at 5 hearts it pays nothing)
      if (hearts < MAX_HEARTS) { hearts++; heartDelta = 1; }
    }
  } else {
    hearts--; healStreak = 0; inARow = 0; heartDelta = -1;
  }

  let milestoneHits: number | null = null;
  let milestoneCoins = 0;
  const msValue = hit ? milestoneCoinsAt(hits) : 0;
  if (msValue > 0 && !run.milestonesPaid.includes(hits)) {
    milestoneCoins = Math.min(msValue, Math.max(0, DAILY_MILESTONE_CAP - milestoneCoinsToday));
    milestoneHits = hits;
  }
  const capped = milestoneHits !== null && milestoneCoins < msValue;
  const classicCoins = classic?.coins ?? 0;
  const record: RoundRecord = { shapeId: pend.shapeId, type: pend.type, score, hit, coins: classicCoins + milestoneCoins };
  const next: RunState = {
    ...run, hits, hearts, healStreak, inARow, maxInARow: Math.max(run.maxInARow, inARow), maxHearts: Math.max(run.maxHearts, hearts),
    tier5Hits: run.tier5Hits + (hit && pend.tier === 5 ? 1 : 0),
    afterMiss: !hit, justContinued: false,
    seen: [...run.seen, pend.shapeId], history: [...run.history, record],
    lastCommittedRound: run.round,
    milestonesPaid: milestoneHits !== null ? [...run.milestonesPaid, milestoneHits] : run.milestonesPaid,
    milestoneCoins: run.milestoneCoins + milestoneCoins, classicCoins: run.classicCoins + classicCoins,
    status: hearts <= 0 ? "out" : "playing",
    pending: null,
  };
  return { run: next, classic, classicLine, record, milestoneHits, milestoneCoins, capped, heartDelta, celebrate: hit && (isCelebration(hits) || msValue > 0) };
}

/** Advances to the next round number after a committed round (no-op if already advanced). */
export function advance(run: RunState): RunState {
  return run.lastCommittedRound === run.round ? { ...run, round: run.round + 1 } : run;
}

export const continuePrice = (run: RunState) => CONTINUE.prices[Math.min(run.continuesUsed, MAX_CONTINUES - 1)];
export const continuesLeft = (run: RunState) => Math.max(0, MAX_CONTINUES - run.continuesUsed);
/** Continue is available every time hearts run out, up to 3 times per run - no minimum hits. */
export const canContinue = (run: RunState) => run.status === "out" && run.continuesUsed < MAX_CONTINUES;
export function applyContinue(run: RunState): RunState {
  return canContinue(run)
    ? { ...run, hearts: CONTINUE.hearts, continuesUsed: run.continuesUsed + 1, hitsAtContinue: run.hits, justContinued: true, status: "playing", afterMiss: true, inARow: 0, healStreak: 0, round: run.round + 1, ui: "round" }
    : run;
}
/**
 * The round right after a Continue: the SAME shape the player just missed (the miss that emptied their hearts), with a
 * fresh, normal-length peek and a clean canvas. Same type and tier as that round, so difficulty does not move; the miss
 * stays in `history` and `seen`. Its new round number keeps the commit-once guard (`round > lastCommittedRound`).
 * Call it on the state RETURNED by applyContinue. null = nothing to retry (no recorded miss) - the caller picks a round.
 */
export function retryRound(run: RunState): Pending | null {
  const last = run.history[run.history.length - 1];
  if (!run.justContinued || !last || last.hit) return null;
  return {
    shapeId: last.shapeId, type: last.type, tier: tierOf(last.shapeId),
    peekMs: peekMsFor(run.hits, run.lastCommittedRound === 1), peekShownMs: 0, peekRunningSince: null, peekDone: false, drawing: null,
  };
}
export const hitsToNextMilestone = (run: RunState) => nextMilestone(run.hits).hits - run.hits;

/** The ×3 bonus (the ADDITIONAL coins): 2 × the run's milestone coins, at most +150. 0 when not eligible. */
export function multiplierBonus(run: RunState): number {
  if (run.hits < MULTIPLIER.minHits || run.multiplierClaimed || run.milestoneCoins <= 0) return 0;
  return Math.min(run.milestoneCoins * (MULTIPLIER.factor - 1), MULTIPLIER.maxBonus);
}

/** Spoiler-free emoji strip: green = great (>= 90 or threshold+15), yellow = hit, red = miss. */
export function emojiStrip(run: RunState): string {
  return run.history.map((r) => (!r.hit ? "🟥" : r.score >= 90 || r.score >= HIT_THRESHOLD + 15 ? "🟩" : "🟨")).join("");
}

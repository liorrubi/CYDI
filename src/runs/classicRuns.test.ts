// 0.61.0 Classic Runs - the approved rules (engine) and the REAL store against an in-memory localStorage:
// one commit per round (idempotent), Collection progress only on genuine progress, milestone coins within the daily
// cap, Continue (3 max, 150/300/500, double-tap safe), x3 capped at +150 on milestone coins only, Run achievements
// (no Mega cards), the Drawing Streak once per round, and the analytics the Worker will accept.
import test from "node:test";
import assert from "node:assert/strict";

const store = new Map<string, string>();
(globalThis as Record<string, unknown>).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
  clear: () => store.clear(),
};
(globalThis as Record<string, unknown>).window = { addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => true, setTimeout, clearTimeout };
store.set("cydi.analyticsDebug.v1", "1");

const { registerAnalyticsProvider } = await import("../services/analytics.ts");
const { validateEventParams } = await import("../services/analyticsSchema.ts");
const { replaceSaveData, getSaveData } = await import("../services/saveStore.ts");
const { createDefaultSaveData } = await import("../services/saveData.ts");
const { getCoins, addCoins } = await import("../services/coinsStore.ts");
const { getProgress } = await import("../services/shapeChallengeProgress.ts");
const { getUnlockedAchievementIds } = await import("../services/achievementsStore.ts");
const { MEGA_CARDS } = await import("../engine/megaShapeLibrary.ts");
const { recordStreakActivity } = await import("../services/drawingStreakStore.ts");
const { ACHIEVEMENTS } = await import("../app/achievements.ts");
const E = await import("./runEngine.ts");
const S = await import("./runStore.ts");

type Sent = { name: string; params: Record<string, unknown> };
const sent: Sent[] = [];
registerAnalyticsProvider({ name: "test-capture", trackEvent: (name: string, params: unknown) => void sent.push({ name, params: params as Record<string, unknown> }) } as never);

let base = 0;
function reset() {
  replaceSaveData(createDefaultSaveData());
  // Today's Drawing Streak day is completed up front, so its one-time day reward does not blur the Run coin checks.
  for (let k = 1; k <= 5; k++) recordStreakActivity("other", { key: `pre${k}` });
  base = getCoins();
  sent.length = 0;
}
const attempt = { points: [{ x: 1, y: 1, t: 0 }], breaks: [] };
/** Sets the pending round to a given shape/type/tier (as pickRound would) and scores it. */
function play(score: number, shapeId?: string, type?: "classic" | "bonus" | "discovery", tier = 1) {
  const s = S.getRunsSave();
  const pend = { ...s.run!.pending!, ...(shapeId ? { shapeId } : {}), ...(type ? { type } : {}), tier, peekDone: true };
  S._writeRunForTests({ ...s.run!, pending: pend });
  return S.commitScoredRound(score, attempt);
}
/** Coins paid by achievements so far (they are legitimately paid alongside Run rewards). */
function achievementCoins(): number {
  return getUnlockedAchievementIds().reduce((a, id) => a + (ACHIEVEMENTS.find((x) => x.id === id)?.coinReward ?? 0), 0);
}
/** Coins from Run rewards and Classic stars only (not the pre-completed streak day, not achievements). */
const runCoins = () => getCoins() - base - achievementCoins();
function nextRound() {
  if (S.getRunsSave().run!.status === "playing") S.startNextRound();
}

test("engine: approved R4 table - 15/30/45/60/75/90, then +90 every 5; nothing in between", () => {
  assert.deepEqual([5, 10, 15, 20, 25, 30, 35, 40, 45].map(E.milestoneCoinsAt), [15, 30, 45, 60, 75, 90, 90, 90, 90]);
  assert.deepEqual([1, 4, 7, 12, 33].map(E.milestoneCoinsAt), [0, 0, 0, 0, 0]);
  assert.equal(E.START_HEARTS, 3);
  assert.equal(E.MAX_HEARTS, 5);
  assert.equal(E.HIT_THRESHOLD, 60);
  assert.equal(E.CLASSIC_COMPLETE_SCORE, 70);
  assert.deepEqual([...E.CONTINUE.prices], [150, 300, 500]);
  assert.equal(E.DAILY_MILESTONE_CAP, 600);
  assert.deepEqual({ ...E.MULTIPLIER }, { minHits: 5, factor: 3, maxBonus: 150, dailyCap: 5 });
});

test("store: a run plays, hearts 3 -> 5 by 5-in-a-row, milestone coins once, a miss keeps milestone progress", () => {
  reset();
  S.startNewRun();
  let s = S.getRunsSave();
  assert.equal(s.run!.hearts, 3);
  for (let i = 1; i <= 10; i++) { play(95, undefined, "bonus"); nextRound(); }
  s = S.getRunsSave();
  assert.equal(s.run!.hits, 10);
  assert.equal(s.run!.hearts, 5, "+1 at 5 and at 10 in a row");
  assert.equal(s.run!.milestoneCoins, 45);
  assert.equal(runCoins(), 45, "15 + 30, no per-shape coins, no full-hearts bonus");
  play(20, undefined, "bonus");
  s = S.getRunsSave();
  assert.equal(s.run!.hits, 10, "a miss never takes hits away");
  assert.equal(E.hitsToNextMilestone(s.run!), 5);
  assert.equal(s.run!.hearts, 4);
});

test("store: committing the same round twice (re-render / resume) never pays twice", () => {
  reset();
  S.startNewRun();
  for (let i = 1; i <= 4; i++) { play(95, undefined, "bonus"); nextRound(); }
  play(95, undefined, "bonus"); // 5th hit: +15
  const coins = getCoins();
  const events = sent.length;
  S.commitScoredRound(95, attempt); // the same round again
  assert.equal(getCoins(), coins);
  assert.equal(S.getRunsSave().run!.hits, 5);
  assert.equal(sent.length, events, "nothing is reported again");
});

test("store: Classic rounds change the Collection only on genuine progress; star delta like Classic", () => {
  reset();
  S.startNewRun();
  const frontier = "circle"; // first Geometric shape: the new player's frontier
  play(65, frontier, "classic"); // a Hit for the run, but not a completion
  assert.equal(getProgress().bestScores[frontier], undefined, "a failed frontier attempt records nothing");
  assert.equal(runCoins(), 0);
  nextRound();
  play(92, frontier, "classic"); // completes it: 5 stars = 80
  assert.equal(getProgress().bestScores[frontier], 92);
  assert.ok((getProgress().completedShapeIdsByCategory?.geometric ?? []).includes(frontier));
  assert.equal(runCoins(), 80, "the Classic star coins (achievements such as First Steps pay on top, as in Classic)");
  nextRound();
  play(95, frontier, "classic"); // already 5 stars: nothing more
  assert.equal(runCoins(), 80);
});

test("store: daily milestone cap 600 - a long run stops paying at the cap", () => {
  reset();
  S.startNewRun();
  for (let i = 1; i <= 60; i++) { play(95, undefined, "bonus"); nextRound(); }
  assert.equal(S.getRunsSave().today.milestoneCoins, 600);
  assert.equal(S.getRunsSave().run!.milestoneCoins, 600);
  assert.equal(runCoins(), 600);
});

test("store: Continue - offered at 0 hearts, max 3, prices 150/300/500, double-tap safe, then the run ends", () => {
  reset();
  addCoins(1000, "achievement");
  const start = getCoins();
  S.startNewRun();
  const loseAll = () => { while (S.getRunsSave().run!.hearts > 0) { play(10, undefined, "bonus"); nextRound(); } };
  loseAll();
  assert.equal(S.resolveOutOfHearts().save.run!.ui, "over");
  assert.equal(S.grantContinue(0, true), true);
  assert.equal(S.grantContinue(0, true), false, "the same Continue twice = one Continue");
  assert.equal(getCoins(), start - 150);
  assert.equal(S.getRunsSave().run!.hearts, 2);
  loseAll();
  assert.equal(S.grantContinue(1, false), true, "an ad-paid Continue costs no coins");
  assert.equal(getCoins(), start - 150);
  loseAll();
  assert.equal(S.grantContinue(2, true), true);
  assert.equal(getCoins(), start - 650, "third Continue = 500");
  loseAll();
  const out = S.resolveOutOfHearts();
  assert.equal(out.save.run!.status, "ended", "after the 3rd Continue the next 0 hearts ends the run");
  assert.ok(sent.some((e) => e.name === "coin_spent" && e.params.coinSink === "run_continue"));
});

test("store: after a Continue (coins or ad) the SAME missed shape returns with a fresh peek; the miss stays recorded, nothing pays twice", () => {
  reset();
  addCoins(1000, "achievement");
  S.startNewRun();
  for (let i = 1; i <= 5; i++) { play(95, undefined, "bonus"); nextRound(); } // 5 hits: +15 milestone paid
  const missAll = (shapeId: string) => {
    for (let g = 0; g < 10 && S.getRunsSave().run!.hearts > 0; g++) { play(10, shapeId, "bonus", E.tierOf(shapeId)); nextRound(); }
    assert.equal(S.getRunsSave().run!.hearts, 0);
  };
  const checkRetry = (shapeId: string, historyLen: number) => {
    const r = S.getRunsSave().run!;
    assert.equal(r.ui, "round");
    assert.equal(r.pending!.shapeId, shapeId, "the shape that emptied the hearts");
    assert.equal(r.pending!.type, "bonus");
    assert.equal(r.pending!.tier, E.tierOf(shapeId), "same difficulty");
    assert.deepEqual(
      { peekMs: r.pending!.peekMs, peekShownMs: r.pending!.peekShownMs, peekRunningSince: r.pending!.peekRunningSince, peekDone: r.pending!.peekDone, drawing: r.pending!.drawing },
      { peekMs: E.peekMsFor(5, false), peekShownMs: 0, peekRunningSince: null, peekDone: false, drawing: null },
      "a fresh, normal peek and a clean canvas",
    );
    assert.equal(r.history.length, historyLen, "the miss stays recorded; nothing added by the Continue");
    assert.equal(r.history[historyLen - 1].shapeId, shapeId);
    assert.equal(r.history[historyLen - 1].hit, false);
    assert.equal(r.round, r.lastCommittedRound + 1, "a new attempt number (commit-once guard)");
    assert.deepEqual({ hits: r.hits, hearts: r.hearts, inARow: r.inARow, milestonesPaid: r.milestonesPaid, milestoneCoins: r.milestoneCoins }, { hits: 5, hearts: 2, inARow: 0, milestonesPaid: [5], milestoneCoins: 15 });
  };

  // Coins
  missAll("star-5");
  const len1 = S.getRunsSave().run!.history.length;
  S.resolveOutOfHearts();
  const coins0 = getCoins();
  assert.equal(S.grantContinue(0, true), true);
  assert.equal(getCoins(), coins0 - 150);
  checkRetry("star-5", len1);
  // The peek runs, then a duplicate grant (double tap / late callback) changes nothing: no second peek.
  const r1 = S.getRunsSave().run!;
  S.patchPending(r1.runId, r1.round, { peekDone: true, peekShownMs: r1.pending!.peekMs });
  assert.equal(S.grantContinue(0, true), false);
  assert.equal(S.getRunsSave().run!.pending!.peekDone, true);
  // The retry can succeed: a hit on the same shape, no milestone paid again, the next round is a normal pick.
  const before = getCoins();
  play(95);
  const after = S.getRunsSave().run!;
  assert.equal(after.hits, 6);
  assert.equal(after.history.length, len1 + 1);
  assert.equal(after.history[len1].shapeId, "star-5");
  assert.equal(after.history[len1].hit, true);
  assert.equal(after.justContinued, false);
  assert.deepEqual(after.milestonesPaid, [5]);
  assert.equal(getCoins(), before, "a bonus-shape hit between flags pays nothing");
  S.commitScoredRound(95, attempt);
  assert.equal(S.getRunsSave().run!.hits, 6, "the retry commits once");
  nextRound();
  assert.equal(S.getRunsSave().run!.pending!.peekDone, false);

  // Ad: identical
  missAll("crescent-moon");
  const len2 = S.getRunsSave().run!.history.length;
  S.resolveOutOfHearts();
  const coins1 = getCoins();
  assert.equal(S.grantContinue(1, false), true);
  assert.equal(getCoins(), coins1, "an ad Continue costs no coins");
  const r2 = S.getRunsSave().run!;
  assert.equal(r2.pending!.shapeId, "crescent-moon");
  assert.equal(r2.pending!.peekDone, false);
  assert.equal(r2.history.length, len2);
  assert.equal(r2.hits, 6);
  assert.equal(r2.continuesUsed, 2);
  assert.equal(r2.continueAds, 1);
});

test("engine: retryRound only right after a Continue on a recorded miss", () => {
  const run = E.newRun("t");
  assert.equal(E.retryRound(run), null, "no history");
  const missed = { ...run, history: [{ shapeId: "star", type: "bonus" as const, score: 10, hit: false, coins: 0 }], lastCommittedRound: 1 };
  assert.equal(E.retryRound(missed), null, "not continued");
  const p = E.retryRound({ ...missed, justContinued: true })!;
  assert.equal(p.shapeId, "star");
  assert.equal(p.peekMs, E.peekMsFor(0, true), "the missed round was round 1: its first-round peek length again");
  assert.equal(E.retryRound({ ...missed, justContinued: true, history: [{ ...missed.history[0], hit: true }] }), null);
});

test("store: x3 = +2x milestone coins, capped at +150, once per run; not achievements or Classic coins", () => {
  reset();
  S.startNewRun();
  for (let i = 1; i <= 10; i++) { play(95, undefined, "bonus"); nextRound(); }
  S.endActiveRun();
  const before = getCoins(); // 45 milestone + achievements already paid (pending)
  assert.equal(S.grantMultiplier(), 90, "45 milestone coins x3 = +90");
  assert.equal(getCoins(), before + 90);
  assert.equal(S.grantMultiplier(), 0, "once per run");
  reset();
  S.startNewRun();
  for (let i = 1; i <= 20; i++) { play(95, undefined, "bonus"); nextRound(); }
  S.endActiveRun();
  assert.equal(S.grantMultiplier(), 150, "150 milestone coins x3 would be +300: capped at +150");
});

test("achievements: 13 Run achievements, 5,500 coins, none unlocks a Mega card; First Run pays at the first finished run", () => {
  const runs = ACHIEVEMENTS.filter((a) => a.id.startsWith("run-"));
  assert.equal(runs.length, 13);
  assert.equal(runs.reduce((a, x) => a + x.coinReward, 0), 5500);
  const megaIds = new Set(MEGA_CARDS.map((c: { unlockAchievementId?: string }) => c.unlockAchievementId));
  assert.ok(runs.every((a) => !megaIds.has(a.id)));
  reset();
  S.startNewRun();
  play(10, undefined, "bonus");
  S.endActiveRun();
  assert.ok(getUnlockedAchievementIds().includes("run-first"));
  assert.ok(S.getRunsSave().bannerQueue.includes("run-first"), "its banner waits for the summary");
});

test("analytics: every Run event the store sends is valid for the shared schema (classicRun, run_milestone, run_continue)", () => {
  reset();
  addCoins(200, "achievement");
  S.startNewRun();
  for (let i = 1; i <= 5; i++) { play(95, undefined, "bonus"); nextRound(); }
  while (S.getRunsSave().run!.hearts > 0) { play(10, undefined, "bonus"); nextRound(); }
  S.resolveOutOfHearts();
  S.grantContinue(0, true);
  const names = new Set(sent.map((e) => e.name));
  assert.ok(names.has("game_completed"));
  for (const e of sent) assert.equal(validateEventParams(e.name as never, e.params).valid, true, `${e.name} ${JSON.stringify(e.params)}`);
  const gc = sent.find((e) => e.name === "game_completed" && (e.params.coinsEarned as number) > 0)!;
  assert.equal(gc.params.gameType, "classicRun");
});

test("analytics (Phase 3): run_ended once per run with its counts; x3 is coin_earned run_multiplier; rounds carry roundIndex", async () => {
  // Earlier tests send identical rows: wait out the analytics 2 s duplicate guard (and let their pending coin_earned
  // batches flush) so this test sees exactly its own events.
  await new Promise((r) => setTimeout(r, 2100));
  reset();
  addCoins(1000, "achievement");
  store.delete("cydi.interstitial.v1");
  S.startNewRun();
  for (let i = 1; i <= 5; i++) { play(95, undefined, "bonus"); nextRound(); }
  while (S.getRunsSave().run!.hearts > 0) { play(10, undefined, "bonus"); nextRound(); }
  S.resolveOutOfHearts();
  S.resolveOutOfHearts(); // a refreshed Continue screen is not a second offer
  S.grantContinue(0, false); // via ad
  while (S.getRunsSave().run!.hearts > 0) { play(10, undefined, "bonus"); nextRound(); }
  S.resolveOutOfHearts();
  S.grantContinue(1, true); // via coins
  while (S.getRunsSave().run!.hearts > 0) { play(10, undefined, "bonus"); nextRound(); }
  S.resolveOutOfHearts();
  const rounds = S.getRunsSave().run!.history.length;
  S.endActiveRun(); // declined the 3rd Continue
  S.endActiveRun(); // idempotent: no second row
  const ended = sent.filter((e) => e.name === "run_ended");
  assert.equal(ended.length, 1);
  assert.deepEqual(
    { ...ended[0].params },
    { endReason: "out", hits: 5, roundCount: rounds, continuesUsed: 2, continueAds: 1, continueOffers: 3, x3Eligible: true, coinsEarned: 15, newBest: true, runsBucket: "1" },
  );
  assert.equal(S.grantMultiplier(), 30);
  // coin_earned is batched and flushed on a later tick
  for (let i = 0; i < 40 && !sent.some((e) => e.name === "coin_earned" && e.params.coinSource === "run_multiplier"); i++) await new Promise((r) => setTimeout(r, 5));
  assert.ok(sent.some((e) => e.name === "coin_earned" && e.params.coinSource === "run_multiplier" && e.params.amount === 30), "x3 reported apart from Classic's ad_multiplier");
  const idx = sent.filter((e) => e.name === "game_completed").map((e) => e.params.roundIndex);
  assert.deepEqual(idx, Array.from({ length: rounds }, (_, i) => i + 1), "each round's number in its run");
  for (const e of sent) assert.equal(validateEventParams(e.name as never, e.params).valid, true, `${e.name} ${JSON.stringify(e.params)}`);
  assert.equal(store.get("cydi.interstitial.v1"), undefined, "a Run never writes Classic's interstitial state");
});

test("Drawing Streak (Phase 3 fix): the completed day and its coins land in ONE save write - no lost day reward", () => {
  replaceSaveData(createDefaultSaveData());
  const coins0 = getCoins();
  const writes: { coins: number; drawingsToday: number; completedDay: boolean }[] = [];
  const ls = (globalThis as { localStorage: { setItem: (k: string, v: string) => void } }).localStorage;
  const orig = ls.setItem;
  ls.setItem = (k: string, v: string) => {
    if (k === "cydi.save.v1") {
      const p = JSON.parse(v).progress;
      const st = p.drawingStreak ?? {};
      writes.push({ coins: p.coins, drawingsToday: st.drawingsToday ?? st.todayDrawings ?? 0, completedDay: (st.current ?? 0) >= 1 });
    }
    orig(k, v);
  };
  try {
    for (let k = 1; k <= 5; k++) recordStreakActivity("classic", { key: `atomic${k}` });
  } finally {
    ls.setItem = orig;
  }
  assert.equal(getCoins(), coins0 + 20, "day 1 pays 20 once");
  // The first write that records the completed day already carries its coins: a kill can't separate them.
  const first = writes.find((w) => w.completedDay);
  assert.ok(first, JSON.stringify(writes));
  assert.equal(first!.coins, coins0 + 20, "state and coins are the same write");
  // and a 6th drawing the same day pays nothing more
  recordStreakActivity("classic", { key: "atomic6" });
  assert.equal(getCoins(), coins0 + 20);
});

test("save: the classicRuns block is optional and normalizes (older saves, partial blocks)", () => {
  reset();
  const data = getSaveData();
  assert.equal(data.progress.classicRuns, undefined);
  const s = S.getRunsSave();
  assert.equal(s.run, null);
  assert.equal(s.best, 0);
  assert.deepEqual(s.bannerQueue, []);
});

test("crash safety: coins a committed round owes survive a kill before crediting, and are credited exactly once", () => {
  reset();
  S.startNewRun();
  for (let i = 1; i <= 4; i++) { play(95, undefined, "bonus"); nextRound(); }
  const coins = getCoins();
  // A kill right after the round's commit write: the owed credit is in the save, the coins are not.
  const s = S.getRunsSave();
  S._writeRunsSaveForTests({ ...s, pendingCredits: [{ id: "crash:5:milestone", source: "run_milestone", amount: 15 }] });
  assert.equal(getCoins(), coins, "not credited yet");
  assert.equal(S.settleRunCredits(), 15, "recovered on the next open");
  assert.equal(getCoins(), coins + 15);
  assert.equal(S.settleRunCredits(), 0, "and never again");
  assert.deepEqual(S.getRunsSave().pendingCredits, []);
});

test("crash safety: the coin Continue and the x3 are single writes (state and coins together)", () => {
  reset();
  addCoins(500, "achievement");
  S.startNewRun();
  while (S.getRunsSave().run!.hearts > 0) { play(10, undefined, "bonus"); nextRound(); }
  S.resolveOutOfHearts();
  const before = getCoins();
  const save = getSaveData();
  assert.equal(S.grantContinue(0, true), true);
  const after = getSaveData();
  assert.equal(after.progress.coins, before - 150);
  assert.equal(after.progress.classicRuns!.run!.continuesUsed, 1, "the Continue is in the same saved object as the coins");
  assert.notEqual(save, after);
  addCoins(0, "achievement");
  // not enough coins: nothing is applied
  replaceSaveData({ ...getSaveData(), progress: { ...getSaveData().progress, coins: 10 } });
  while (S.getRunsSave().run!.hearts > 0) { play(10, undefined, "bonus"); nextRound(); }
  S.resolveOutOfHearts();
  assert.equal(S.grantContinue(1, true), false);
  assert.equal(S.getRunsSave().run!.continuesUsed, 1);
  assert.equal(getCoins(), 10);
});

test("achievements: the id and its coins are one write - re-banking pays nothing", async () => {
  reset();
  const { bankNewAchievements } = await import("../services/achievementRewards.ts");
  S.startNewRun();
  play(10, undefined, "bonus");
  S.endActiveRun(); // pays First Run
  const coins = getCoins();
  assert.deepEqual(bankNewAchievements().map((a) => a.id), [], "already recorded with its coins");
  assert.equal(getCoins(), coins);
});

test("Backup & Transfer: an active run, its bests, owed credits, balance and achievements survive export -> import", async () => {
  reset();
  const { exportSaveCode, importSaveCode } = await import("../services/saveTransfer.ts");
  S.startNewRun();
  for (let i = 1; i <= 6; i++) { play(95, undefined, "bonus"); nextRound(); }
  const code = exportSaveCode();
  const snapshot = JSON.stringify(getSaveData().progress);
  replaceSaveData(createDefaultSaveData());
  assert.equal(S.getRunsSave().run, null);
  assert.deepEqual(importSaveCode(code), { ok: true });
  assert.equal(JSON.stringify(getSaveData().progress), snapshot);
  const s = S.getRunsSave();
  assert.equal(s.run!.hits, 6);
  assert.ok(s.run!.pending, "the pending round resumes after a transfer");
  // and a pre-0.61 backup (no classicRuns block) still imports
  const old = createDefaultSaveData();
  const legacyCode = Buffer.from(JSON.stringify(old), "utf8").toString("base64");
  assert.deepEqual(importSaveCode(legacyCode), { ok: true });
  assert.equal(S.getRunsSave().run, null);
});

test("caps: x3 at most 5 a day (each capped at +150), separate from the 600 milestone cap", () => {
  reset();
  const granted: number[] = [];
  for (let k = 0; k < 6; k++) {
    S.startNewRun();
    for (let i = 1; i <= 5; i++) { play(95, undefined, "bonus"); nextRound(); }
    S.endActiveRun();
    assert.equal(S.canOfferMultiplier(), k < 5, `run ${k + 1}: offer shown only while under the daily cap`);
    granted.push(S.grantMultiplier());
  }
  assert.deepEqual(granted, [30, 30, 30, 30, 30, 0], "15 milestone coins x3 = +30, five times, then nothing");
  assert.equal(S.getRunsSave().today.multipliers, 5);
  assert.equal(S.getRunsSave().today.milestoneCoins, 90, "x3 bonuses never count toward the 600 milestone cap");
});

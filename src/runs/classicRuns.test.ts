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

test("save: the classicRuns block is optional and normalizes (older saves, partial blocks)", () => {
  reset();
  const data = getSaveData();
  assert.equal(data.progress.classicRuns, undefined);
  const s = S.getRunsSave();
  assert.equal(s.run, null);
  assert.equal(s.best, 0);
  assert.deepEqual(s.bannerQueue, []);
});

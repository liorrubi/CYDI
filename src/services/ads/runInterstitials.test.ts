// Classic Run's own interstitial lane (0.61.0 Phase 3, owner decision): OFF at launch, fail-closed, remotely
// switchable later, and completely isolated from Classic's counters, caps, arms and cells.

import { strict as assert } from "node:assert";
import { beforeEach, test } from "node:test";

import { _resetRunInterstitialsForTests, recordRunRoundCompleted, runArmFor, runParticipation, runRunInterstitialCheckpoint } from "./runInterstitials";
import { _resetInterstitialControllerForTests, recordInterstitialGameCompleted, recordInterstitialGameStarted } from "./interstitialController";
import { assignArm } from "./interstitialExperiment";
import { RUN_INTERSTITIAL_DORMANT, isValidStoredRunsConfig, parseClientRunsConfig, type RunInterstitialConfig } from "./runsConfigSchema";
import { validateEventParams, type AnalyticsEventName } from "../analyticsSchema";

type Ev = { name: AnalyticsEventName; params: unknown };
let events: Ev[] = [];
let mem: string | null = null;
let config: RunInterstitialConfig | null = null;
let rails = true;
let session = "s1";

const store = { read: () => mem, write: (v: string) => ((mem = v), true) };

function reset(over: { installationId?: string | null } = {}) {
  events = [];
  mem = null;
  rails = true;
  session = "s1";
  _resetRunInterstitialsForTests({
    track: (name, params) => events.push({ name, params }),
    store,
    config: () => config,
    sessionId: () => session,
    installationId: () => ("installationId" in over ? over.installationId! : "install-a"),
    globalRails: () => rails,
  });
}

/** An installation id that lands in the Run treatment arm at rollout 50 (searched deterministically). */
function idInArm(arm: "treatment" | "control", rollout = 50): string {
  for (let i = 0; i < 10_000; i++) if (runArmFor(`id-${i}`, rollout) === arm) return `id-${i}`;
  throw new Error("no id found");
}

beforeEach(() => {
  config = null;
  reset();
});

test("RI1: default = OFF - no config, the dormant block, rollout 0 or enabled:false never count, record or show", () => {
  for (const c of [null, RUN_INTERSTITIAL_DORMANT, { ...RUN_INTERSTITIAL_DORMANT, enabled: true }, { ...RUN_INTERSTITIAL_DORMANT, rolloutPercent: 100 }]) {
    config = c;
    reset();
    for (let i = 0; i < 20; i++) {
      assert.equal(recordRunRoundCompleted(), false);
      assert.equal(runRunInterstitialCheckpoint(), null);
    }
    assert.equal(runParticipation(), null);
    assert.equal(mem, null, "nothing persisted");
    assert.deepEqual(events, [], "no checkpoint rows at all");
  }
  // The dormant settings the owner approved: OFF, 0%, cadence 7, cap 2.
  assert.deepEqual(RUN_INTERSTITIAL_DORMANT, { enabled: false, rolloutPercent: 0, cadence: 7, sessionCap: 2 });
});

test("RI2: fail closed on the global rails (emergency switch / blocked country) and without an installation id", () => {
  config = { enabled: true, rolloutPercent: 100, cadence: 3, sessionCap: 2 };
  reset();
  rails = false;
  for (let i = 0; i < 5; i++) recordRunRoundCompleted();
  assert.equal(runRunInterstitialCheckpoint(), null);
  reset({ installationId: null });
  for (let i = 0; i < 5; i++) recordRunRoundCompleted();
  assert.deepEqual(events, []);
});

test("RI3: activated (QA-style 100%): due every `cadence` rounds, capped per session, checkpoint rows marked lane run", () => {
  config = { enabled: true, rolloutPercent: 100, cadence: 3, sessionCap: 2 };
  reset({ installationId: idInArm("treatment", 100) });
  const due: boolean[] = [];
  for (let i = 0; i < 9; i++) {
    due.push(recordRunRoundCompleted());
    if (due[i]) assert.equal(runRunInterstitialCheckpoint(), null, "no ad loaded in tests -> not_ready, continue at once");
  }
  assert.deepEqual(due, [false, false, true, false, false, true, false, false, false], "3rd and 6th round; the cap (2) closes the session");
  assert.equal(events.length, 2);
  for (const e of events) {
    assert.equal(e.name, "interstitial_checkpoint");
    const p = e.params as Record<string, unknown>;
    assert.equal(p.lane, "run");
    assert.equal(p.arm, "treatment");
    assert.equal(p.outcome, "not_ready");
    assert.equal(p.gamesBetweenAds, 3);
    assert.equal(validateEventParams("interstitial_checkpoint", p).valid, true, "the shared schema (Worker) accepts it");
  }
  // A new analytics session reopens the cap; the round counter carries on.
  session = "s2";
  recordRunRoundCompleted();
  recordRunRoundCompleted();
  assert.equal(recordRunRoundCompleted(), true);
});

test("RI4: a control installation records 'control' and never shows; the Run arm is independent of Classic's", () => {
  config = { enabled: true, rolloutPercent: 50, cadence: 3, sessionCap: 1 };
  reset({ installationId: idInArm("control") });
  for (let i = 0; i < 3; i++) recordRunRoundCompleted();
  assert.equal(runRunInterstitialCheckpoint(), null);
  assert.equal((events[0].params as { outcome: string }).outcome, "control");
  // Independent hashing: over many ids, Run and Classic arms at the same rollout disagree often.
  let differ = 0;
  for (let i = 0; i < 2000; i++) if (runArmFor(`x-${i}`, 50) !== assignArm(`x-${i}`, 50)) differ++;
  assert.ok(differ > 600, `Run assignment is not a copy of Classic's (${differ} of 2000 differ)`);
});

test("RI5: an experiment gives each participant one cell (by weight); rows carry the Run cell", () => {
  config = {
    enabled: true, rolloutPercent: 100, cadence: 7, sessionCap: 2,
    experiment: { version: 3, cells: [{ id: "A", cadence: 3, cap: 1, weight: 50 }, { id: "B", cadence: 5, cap: 2, weight: 50 }] },
  };
  const seen = { A: 0, B: 0 } as Record<string, number>;
  for (let i = 0; i < 400; i++) {
    reset({ installationId: `cell-${i}` });
    const who = runParticipation();
    if (who?.cell) seen[who.cell.id]++;
  }
  assert.ok(seen.A > 140 && seen.B > 140, JSON.stringify(seen));
  reset({ installationId: "cell-1" });
  const who = runParticipation()!;
  for (let i = 0; i < who.cadence; i++) recordRunRoundCompleted();
  runRunInterstitialCheckpoint();
  const p = events[0].params as Record<string, unknown>;
  assert.equal(p.ifxCell, who.cell!.id);
  assert.equal(p.ifxVersion, 3);
  assert.equal(validateEventParams("interstitial_checkpoint", p).valid, true);
});

test("RI6: Classic is untouched - Run rounds are not eligible in the Classic controller", () => {
  const writes: string[] = [];
  const classicStore = { read: () => null, write: (v: string) => (writes.push(v), true) };
  _resetInterstitialControllerForTests({ storage: classicStore, ifxStorage: classicStore, installationId: () => "install-a", track: () => assert.fail("no Classic event") });
  for (let i = 0; i < 20; i++) {
    recordInterstitialGameStarted("classicRun");
    recordInterstitialGameCompleted("classicRun");
  }
  assert.deepEqual(writes, [], "no Classic counter, cap, marker or cell write from a Run round");
  _resetInterstitialControllerForTests();
});

test("RI7: config schema - the interstitial block is optional, strict, and judged on its own on the client", () => {
  const rewarded = { version: 4, continueAd: true, multiplierAd: false };
  assert.equal(isValidStoredRunsConfig(rewarded), true, "the 0.61 Phase 2 shape stays valid");
  assert.equal(isValidStoredRunsConfig({ ...rewarded, interstitial: RUN_INTERSTITIAL_DORMANT }), true);
  for (const bad of [
    { ...RUN_INTERSTITIAL_DORMANT, cadence: 2 },
    { ...RUN_INTERSTITIAL_DORMANT, sessionCap: 6 },
    { ...RUN_INTERSTITIAL_DORMANT, rolloutPercent: 101 },
    { ...RUN_INTERSTITIAL_DORMANT, enabled: "yes" },
    { ...RUN_INTERSTITIAL_DORMANT, typo: 1 },
    { ...RUN_INTERSTITIAL_DORMANT, experiment: { version: 1, cells: [{ id: "A", cadence: 5, cap: 2, weight: 100 }] } },
    { ...RUN_INTERSTITIAL_DORMANT, experiment: { version: 1, cells: [{ id: "A", cadence: 5, cap: 2, weight: 60 }, { id: "A", cadence: 7, cap: 2, weight: 40 }] } },
  ]) {
    assert.equal(isValidStoredRunsConfig({ ...rewarded, interstitial: bad }), false, JSON.stringify(bad));
    // Client: an invalid block only switches Run interstitials off; the rewarded switches survive.
    assert.deepEqual(parseClientRunsConfig({ ...rewarded, interstitial: bad }), rewarded);
  }
});

test("RI8: run_ended and the new bounded fields pass the shared schema; anything else does not", () => {
  const ok = { endReason: "out", hits: 14, roundCount: 19, continuesUsed: 2, continueAds: 1, continueOffers: 3, x3Eligible: true, coinsEarned: 85, newBest: false, runsBucket: "3_5" };
  assert.equal(validateEventParams("run_ended", ok).valid, true);
  assert.equal(validateEventParams("run_ended", { ...ok, endReason: "quit", roundCount: 0, hits: 0, continuesUsed: 0, continueAds: 0, continueOffers: 0 }).valid, true);
  for (const bad of [{ ...ok, continueAds: 3 }, { ...ok, continuesUsed: 3, continueOffers: 2 }, { ...ok, hits: 20 }, { ...ok, runsBucket: "12" }, { ...ok, extra: 1 }, { ...ok, endReason: "x" }]) {
    assert.equal(validateEventParams("run_ended", bad).valid, false, JSON.stringify(bad));
  }
  assert.equal(validateEventParams("coin_earned", { coinSource: "run_multiplier", amount: 90, balanceBucket: "500_799" }).valid, true);
  const d1 = { milestone: "returned_d1", categoryOrdinal: 0, balanceBucket: "0_99", gamesBucket: "0_9", playerAgeBucket: "d1", interstitialArm: "none", reminderOn: false };
  assert.equal(validateEventParams("progression_milestone", { ...d1, runsPlayed: true }).valid, true);
  assert.equal(validateEventParams("progression_milestone", { ...d1, runsPlayed: "yes" }).valid, false);
  assert.equal(validateEventParams("interstitial_checkpoint", { arm: "control", outcome: "control", gamesBetweenAds: 7, lane: "classic" }).valid, false, "lane is 'run' or absent");
});

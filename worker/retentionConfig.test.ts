// 0.60.0 retention switches + measurement fields - Worker / shared-schema compatibility, with the real shipped code:
//   R1  the config route: `retention` rides ONLY the v3 body, from its own KV key; legacy (0.55) and ?v=2 (0.56) bodies
//       are byte-for-byte what they were; an absent / invalid key omits `retention` (= reminders OFF, no grace).
//   R2  the admin PUT: auth, strict validation, whole-object write.
//   R3  analytics: the new optional fields on EXISTING events (no new event), their strict negatives, every pre-0.60
//       shape still valid; AE slots: no new column, and each field lands where the shadow schema says.
import assert from "node:assert/strict";
import test from "node:test";

const worker = (await import("./index.ts")).default;
const { validateEventParams } = await import("../src/services/analyticsSchema.ts");
const { buildShadowDataPoints } = await import("./analyticsShadow.ts");
const interstitial = await import("../src/services/ads/interstitialConfigSchema.ts");
const { RETENTION_KV_KEY, parseClientRetentionConfig, parseStoredRetentionConfig } = await import("../src/services/ads/retentionConfigSchema.ts");
const { parseInterstitialV3Body } = interstitial;

class FakeKv {
  store = new Map<string, string>();
  gets: string[] = [];
  async get(key: string) {
    this.gets.push(key);
    return this.store.get(key) ?? null;
  }
  async put(key: string, value: string) {
    this.store.set(key, value);
  }
}
const req = (path: string, init: RequestInit = {}, country = "DE") => {
  const r = new Request(`https://playcydi.com${path}`, init);
  Object.defineProperty(r, "cf", { value: { country }, configurable: true });
  return r;
};
const STORED = { enabled: true, rolloutPercent: 80, gamesBetweenAds: 7, maxOpportunitiesPerSession: 2, blockedCountries: ["IR"] };
const RETENTION = { version: 1, reminders: true, interstitialMinGames: 10 };

function setup() {
  const kv = new FakeKv();
  kv.store.set(interstitial.INTERSTITIAL_CONFIG_KV_KEY, JSON.stringify(STORED));
  const env = { CONTENT_KV: kv, CONTENT_ADMIN_TOKEN: "t" } as never;
  const get = async (q: string) => {
    kv.gets.length = 0;
    const res = await worker.fetch(req(`/api/config/ads/interstitial${q}`), env);
    assert.equal(res.status, 200);
    return { text: await res.text(), reads: kv.gets.length };
  };
  const put = async (body: unknown, token = "t") =>
    worker.fetch(req("/api/config/ads/retention", { method: "PUT", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify(body) }), env);
  return { kv, env, get, put };
}

// ================================================================ R1: config route ====

test("R1: `retention` rides the v3 body only; legacy and ?v=2 bodies are unchanged by its presence; no extra request", async () => {
  const { kv, get } = setup();
  const before = { legacy: (await get("")).text, v2: (await get("?v=2")).text, v3: (await get("?v=3")).text };
  kv.store.set(RETENTION_KV_KEY, JSON.stringify(RETENTION));
  const legacy = await get("");
  const v2 = await get("?v=2");
  const v3 = await get("?v=3");
  assert.equal(legacy.text, before.legacy, "0.55 body byte-identical");
  assert.equal(v2.text, before.v2, "0.56 body byte-identical");
  assert.equal(legacy.reads, 1);
  assert.equal(v2.reads, 1, "the retention key is never read for legacy / v2");
  assert.equal(v3.reads, 5, "v3: base + experiments + ink + coin + retention");
  const body = JSON.parse(v3.text);
  assert.deepEqual(body.retention, RETENTION);
  const { retention: _r, ...rest } = body;
  assert.deepEqual(rest, JSON.parse(before.v3), "v3 = the previous v3 body + retention, nothing else changes");
  // A 0.57-0.59 client's v3 parser ignores the new top-level key: same base config, same experiment.
  assert.deepEqual(parseInterstitialV3Body(body), parseInterstitialV3Body(JSON.parse(before.v3)));
});

test("R1: an absent or invalid retention value omits the key (= reminders OFF, no grace) and never breaks the base", async () => {
  const { kv, get } = setup();
  for (const bad of ["not json", JSON.stringify({ ...RETENTION, extra: 1 }), JSON.stringify({ ...RETENTION, interstitialMinGames: 101 }), JSON.stringify({ ...RETENTION, interstitialMinGames: 2.5 }), JSON.stringify({ ...RETENTION, reminders: "yes" }), JSON.stringify({ ...RETENTION, version: 0 })]) {
    kv.store.set(RETENTION_KV_KEY, bad);
    const body = JSON.parse((await get("?v=3")).text);
    assert.equal(body.retention, undefined, bad);
    assert.equal(body.rolloutPercent, 80);
  }
  assert.equal(parseStoredRetentionConfig(JSON.stringify(RETENTION))?.interstitialMinGames, 10);
  assert.equal(parseClientRetentionConfig(undefined), null);
  assert.equal(parseClientRetentionConfig({ version: 1, reminders: false, interstitialMinGames: 0 })?.reminders, false);
});

// ================================================================ R2: admin PUT ====

test("R2: PUT /api/config/ads/retention - admin only, strict, whole object", async () => {
  const { kv, put } = setup();
  assert.equal((await put(RETENTION, "wrong")).status, 401);
  assert.equal((await put({ version: 1, reminders: true })).status, 400);
  assert.equal(kv.store.has(RETENTION_KV_KEY), false, "nothing written on a rejected PUT");
  const ok = await put(RETENTION);
  assert.equal(ok.status, 200);
  assert.deepEqual(JSON.parse(kv.store.get(RETENTION_KV_KEY)!), RETENTION);
});

// ================================================================ R3: analytics ====

const MILESTONE_BASE = { categoryOrdinal: 0, balanceBucket: "100_499", gamesBucket: "10_24", playerAgeBucket: "d1" };

test("R3: returned_d1 / returned_d7 - context only on the return milestones; cell only with a real arm", () => {
  const ok = (p: object) => validateEventParams("progression_milestone", p).valid;
  assert.ok(ok({ milestone: "returned_d1", ...MILESTONE_BASE }), "context is optional");
  assert.ok(ok({ milestone: "returned_d1", ...MILESTONE_BASE, interstitialArm: "treatment", ifxCell: "B", reminderOn: true }));
  assert.ok(ok({ milestone: "returned_d7", ...MILESTONE_BASE, interstitialArm: "none", reminderOn: false }));
  assert.ok(!ok({ milestone: "returned_d7", ...MILESTONE_BASE, interstitialArm: "none", ifxCell: "A", reminderOn: false }), "no cell without an arm");
  assert.ok(!ok({ milestone: "returned_d1", ...MILESTONE_BASE, interstitialArm: "treatment" }), "arm and reminderOn travel together");
  assert.ok(!ok({ milestone: "category_unlocked", ...MILESTONE_BASE, categoryOrdinal: 1, interstitialArm: "control", reminderOn: false }), "only the return milestones carry context");
  for (const m of ["reminder_on", "reminder_declined", "reminder_denied"]) assert.ok(ok({ milestone: m, ...MILESTONE_BASE }), m);
  // Every pre-0.60 milestone shape is still valid.
  assert.ok(ok({ milestone: "streak_3", ...MILESTONE_BASE }));
  assert.ok(ok({ milestone: "category_unlocked", ...MILESTONE_BASE, categoryOrdinal: 2 }));
});

test("R3: streakDay on a Streak Save purchase only; savesUsed on a streak day's row only", () => {
  const spend = { coinSink: "streak_save", price: 300, balanceBucket: "500_799", gamesBucket: "25_49", playerAgeBucket: "d4_7", spendOrdinal: "first" };
  assert.ok(validateEventParams("coin_spent", spend).valid, "pre-0.60 shape");
  assert.ok(validateEventParams("coin_spent", { ...spend, streakDay: "4_6" }).valid);
  assert.ok(!validateEventParams("coin_spent", { ...spend, coinSink: "pen_color", streakDay: "4_6" }).valid);
  assert.ok(!validateEventParams("coin_spent", { ...spend, streakDay: "5" }).valid);
  const day = { coinSource: "daily_streak", amount: 20, balanceBucket: "0_99", streakDay: "2", streakRoute: "classic" };
  assert.ok(validateEventParams("coin_earned", day).valid, "pre-0.60 shape");
  assert.ok(validateEventParams("coin_earned", { ...day, savesUsed: 1 }).valid);
  assert.ok(!validateEventParams("coin_earned", { ...day, savesUsed: 3 }).valid);
  assert.ok(!validateEventParams("coin_earned", { coinSource: "achievement", amount: 100, balanceBucket: "0_99", savesUsed: 0 }).valid);
});

test("R3: AE slots - every new field lands in its documented, previously unused slot; no new column", () => {
  const point = (event: string, params: Record<string, unknown>) => {
    const env = { eventName: event, params, platform: "android", appVersion: "0.60.0", appVersionCode: 83, installationId: "i", sessionId: "s", isInternal: false };
    const pts = buildShadowDataPoints("/events", JSON.stringify({ events: [env] }), "DE", () => 0.5);
    assert.equal(pts.length, 1, `${event} accepted`);
    const p = pts[0];
    assert.equal(p.blobs.length, 20);
    assert.equal(p.doubles.length, 20);
    return p;
  };
  const ret = point("progression_milestone", { milestone: "returned_d1", ...MILESTONE_BASE, interstitialArm: "treatment", ifxCell: "B", reminderOn: true });
  assert.equal(ret.blobs[18], "treatment", "blob19 = interstitialArm");
  assert.equal(ret.doubles[11], 2, "double12 = ifxCell position (B = 2)");
  assert.equal(ret.doubles[2], 1, "double3 = reminderOn");
  const save = point("coin_spent", { coinSink: "streak_save", price: 300, balanceBucket: "500_799", gamesBucket: "25_49", playerAgeBucket: "d4_7", spendOrdinal: "first", streakDay: "4_6" });
  assert.equal(save.blobs[18], "4_6", "blob19 = streakDay");
  const day = point("coin_earned", { coinSource: "daily_streak", amount: 20, balanceBucket: "0_99", streakDay: "2", streakRoute: "classic", savesUsed: 1 });
  assert.equal(day.doubles[2], 1, "double3 = savesUsed");
  const cp = point("interstitial_checkpoint", { arm: "control", outcome: "control", gamesBetweenAds: 7, gamesBucket: "100_249" });
  assert.equal(cp.doubles[18], 5, "double19 = gamesBucket position (100_249 = 5)");
});

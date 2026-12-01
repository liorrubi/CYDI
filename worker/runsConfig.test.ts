// 0.61.0 Classic Runs ad switches - Worker / shared-schema compatibility, with the real shipped code:
//   RN1  `runs` rides ONLY the v3 body, from its own KV key; legacy (0.55) and ?v=2 (0.56) bodies are unchanged; an
//        absent / invalid key omits `runs` (= both Run ad placements OFF in every Play build).
//   RN2  the admin PUT: auth, strict validation, whole-object write.
//   RN3  analytics: the shared schema accepts the new Run values (gameType classicRun, placements run_continue /
//        run_multiplier, coin source run_milestone on game_completed, sink run_continue) - which is why the Worker
//        must be deployed BEFORE any 0.61 client ships.
import assert from "node:assert/strict";
import test from "node:test";

const worker = (await import("./index.ts")).default;
const { validateEventParams } = await import("../src/services/analyticsSchema.ts");
const interstitial = await import("../src/services/ads/interstitialConfigSchema.ts");
const { RUNS_CONFIG_KV_KEY, parseClientRunsConfig } = await import("../src/services/ads/runsConfigSchema.ts");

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
const req = (path: string, init: RequestInit = {}) => {
  const r = new Request(`https://playcydi.com${path}`, init);
  Object.defineProperty(r, "cf", { value: { country: "DE" }, configurable: true });
  return r;
};
const STORED = { enabled: true, rolloutPercent: 80, gamesBetweenAds: 7, maxOpportunitiesPerSession: 2, blockedCountries: ["IR"] };
const RUNS = { version: 1, continueAd: true, multiplierAd: false };

function setup() {
  const kv = new FakeKv();
  kv.store.set(interstitial.INTERSTITIAL_CONFIG_KV_KEY, JSON.stringify(STORED));
  const env = { CONTENT_KV: kv, CONTENT_ADMIN_TOKEN: "t" } as never;
  const get = async (q: string) => {
    const res = await worker.fetch(req(`/api/config/ads/interstitial${q}`), env, {} as never);
    return (await res.json()) as Record<string, unknown>;
  };
  return { kv, env, get };
}

test("RN1: `runs` rides the v3 body only; absent / invalid = omitted (OFF); legacy and ?v=2 unchanged", async () => {
  const { kv, get } = setup();
  const legacyBefore = JSON.stringify(await get(""));
  const v2Before = JSON.stringify(await get("?v=2"));
  assert.equal((await get("?v=3")).runs, undefined, "absent key = no `runs` = OFF");
  kv.store.set(RUNS_CONFIG_KV_KEY, JSON.stringify(RUNS));
  assert.deepEqual((await get("?v=3")).runs, RUNS);
  assert.equal(JSON.stringify(await get("")), legacyBefore);
  assert.equal(JSON.stringify(await get("?v=2")), v2Before);
  kv.store.set(RUNS_CONFIG_KV_KEY, JSON.stringify({ ...RUNS, extra: 1 }));
  assert.equal((await get("?v=3")).runs, undefined, "an invalid value is never served");
  assert.equal(parseClientRunsConfig(undefined), null);
  assert.equal(parseClientRunsConfig({ version: 1, continueAd: "yes", multiplierAd: true }), null);
});

test("RN2: PUT /api/config/ads/runs - admin only, strict body, whole-object write", async () => {
  const { kv, env } = setup();
  const put = (body: unknown, token = "t") =>
    worker.fetch(req("/api/config/ads/runs", { method: "PUT", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify(body) }), env, {} as never);
  assert.equal((await put(RUNS, "wrong")).status, 401);
  assert.equal((await put({ version: 1, continueAd: true })).status, 400);
  assert.equal(kv.store.has(RUNS_CONFIG_KV_KEY), false);
  assert.equal((await put(RUNS)).status, 200);
  assert.deepEqual(JSON.parse(kv.store.get(RUNS_CONFIG_KV_KEY)!), RUNS);
});

test("RN3: the shared schema accepts the 0.61 Run values (Worker first, then clients)", () => {
  const base = { gameType: "classicRun", category: "geometric", contentKey: "circle" };
  assert.equal(validateEventParams("game_started", base).valid, true, "game_started");
  assert.equal(validateEventParams("game_completed", { ...base, coinsEarned: 15, balanceBucket: "0_99" }).valid, true, "gc coins");
  // Phase 3 (owner decision): Run has its own interstitial lane - its rounds never carry Classic's next-game context.
  assert.equal(validateEventParams("game_completed", { ...base, nextOutcome: "control" }).valid, false, "Run rounds never carry the Classic next-game context");
  assert.equal(validateEventParams("game_started", { ...base, roundIndex: 7 }).valid, true, "run round index");
  assert.equal(validateEventParams("game_completed", { ...base, coinsEarned: 15, balanceBucket: "0_99", roundIndex: 12 }).valid, true, "gc round index");
  assert.equal(validateEventParams("game_started", { gameType: "shapeChallenge", category: "geometric", contentKey: "circle", roundIndex: 1 }).valid, false, "roundIndex is Run-only");
  assert.equal(validateEventParams("game_started", { ...base, roundIndex: 0 }).valid, false, "roundIndex >= 1");
  assert.equal(validateEventParams("result_shared", base).valid, true, "shared");
  // coin_spent run_continue: validated on the real emitted payload in src/runs/classicRuns.test.ts.
  assert.equal(validateEventParams("rewarded_ad_requested", { placement: "run_continue" }).valid, true, "rw continue");
  assert.equal(validateEventParams("rewarded_ad_requested", { placement: "run_multiplier" }).valid, true);
});

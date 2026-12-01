// Shared wire format for the 0.61.0 Classic Runs monetization switches, used by the client (runsConfig.ts) and the
// Worker (PUT /api/config/ads/runs, and the `runs` key of the `GET /api/config/ads/interstitial?v=3` body).
// Same "shared, dependency-free schema module" rule as coinOfferConfigSchema.ts: no imports, no browser APIs.
//
// Two independent switches, one object:
//   continueAd    - "Watch ad · +2 ♥" on the Run's out-of-hearts screen (placement run_continue, Run unit).
//   multiplierAd  - the end-of-run "×3 milestone coins" ad (placement run_multiplier, Run unit, max +150).
//
// ABSENT = OFF. A missing, unreadable or invalid value means both switches are off: Runs still play in full, and the
// coin Continue (150 / 300 / 500) is always available - it is gameplay, not an ad placement.
// Its own KV key: it never touches the interstitial config, its experiments, coin, Ink or retention.

export const RUNS_CONFIG_KV_KEY = "config:ads:runs";

export type RunsConfig = {
  /** Bumped by the operator on any change; kept for audits. */
  version: number;
  continueAd: boolean;
  multiplierAd: boolean;
};

const KEYS = ["version", "continueAd", "multiplierAd"] as const;
const MAX_VERSION = 1_000_000;

/** Exactly the three keys, each of the right type - anything else is invalid (a typo must not silently switch on). */
export function isValidStoredRunsConfig(value: unknown): value is RunsConfig {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  const v = value as Record<string, unknown>;
  const keys = Object.keys(v);
  if (keys.length !== KEYS.length || !KEYS.every((k) => keys.includes(k))) return false;
  return (
    typeof v.version === "number" &&
    Number.isInteger(v.version) &&
    v.version >= 1 &&
    v.version <= MAX_VERSION &&
    typeof v.continueAd === "boolean" &&
    typeof v.multiplierAd === "boolean"
  );
}

/** A stored KV string -> the config, or null (absent/invalid = OFF). Never throws. */
export function parseStoredRunsConfig(raw: string): RunsConfig | null {
  try {
    return parseClientRunsConfig(JSON.parse(raw));
  } catch {
    return null;
  }
}

/** The `runs` key of a v3 answer -> the config, or null (absent/invalid = OFF). Never throws. */
export function parseClientRunsConfig(value: unknown): RunsConfig | null {
  return isValidStoredRunsConfig(value) ? { version: value.version, continueAd: value.continueAd, multiplierAd: value.multiplierAd } : null;
}

// Shared wire format for the 0.60.0 retention switches, used by the client (retentionConfig.ts) and the Worker
// (PUT /api/config/ads/retention, and the `retention` key of the `GET /api/config/ads/interstitial?v=3` body).
// Same "shared, dependency-free schema module" rule as coinOfferConfigSchema.ts: no imports, no browser APIs.
//
// Two independent switches, one object:
//   reminders            - Android only: may the opt-in daily Drawing Streak reminder be OFFERED and SCHEDULED?
//                          false = never offered, and any reminder already scheduled is cancelled at the next start.
//   interstitialMinGames - new-player grace: no interstitial opportunity (and no checkpoint, in any arm, Control
//                          included) until the player has completed this many Classic games in total. 0 = off.
//
// ABSENT = OFF. A missing, unreadable or invalid value means reminders off and no grace, i.e. exactly the 0.59
// behaviour. Its own KV key: it never touches the interstitial config, its experiment, Ink or the coin flags.

export const RETENTION_KV_KEY = "config:ads:retention";

export type RetentionConfig = {
  /** Bumped by the operator on any change; kept for audits. */
  version: number;
  reminders: boolean;
  /** 0 = no grace; otherwise 1..100 lifetime Classic games before the first interstitial opportunity. */
  interstitialMinGames: number;
};

const KEYS = ["version", "reminders", "interstitialMinGames"] as const;
const MAX_VERSION = 1_000_000;
export const MAX_INTERSTITIAL_MIN_GAMES = 100;

/** Exactly the three keys, each of the right type and range - anything else is invalid (= everything OFF). */
export function isValidStoredRetentionConfig(value: unknown): value is RetentionConfig {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  const v = value as Record<string, unknown>;
  const keys = Object.keys(v);
  if (keys.length !== KEYS.length || !KEYS.every((k) => keys.includes(k))) return false;
  return (
    typeof v.version === "number" &&
    Number.isInteger(v.version) &&
    v.version >= 1 &&
    v.version <= MAX_VERSION &&
    typeof v.reminders === "boolean" &&
    typeof v.interstitialMinGames === "number" &&
    Number.isInteger(v.interstitialMinGames) &&
    v.interstitialMinGames >= 0 &&
    v.interstitialMinGames <= MAX_INTERSTITIAL_MIN_GAMES
  );
}

function pick(v: RetentionConfig): RetentionConfig {
  return { version: v.version, reminders: v.reminders, interstitialMinGames: v.interstitialMinGames };
}

/** A stored KV string -> the config, or null (absent/invalid = OFF). Never throws. */
export function parseStoredRetentionConfig(raw: string): RetentionConfig | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    return isValidStoredRetentionConfig(parsed) ? pick(parsed) : null;
  } catch {
    return null;
  }
}

/** The `retention` key of a v3 answer -> the config, or null (absent/invalid = OFF). Never throws. */
export function parseClientRetentionConfig(value: unknown): RetentionConfig | null {
  return isValidStoredRetentionConfig(value) ? pick(value) : null;
}

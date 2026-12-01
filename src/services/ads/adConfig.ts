// SINGLE source of truth for everything AdMob: the master switch, every ad unit ID,
// and the app IDs. Swapping/adding production IDs, enabling ads, or adding a new ad
// format is done ONLY in this file - no other code ever contains an ad unit ID.
//
// ID policy:
// - Dev builds (`npm run dev`) ALWAYS resolve to Google's official public demo/test
//   ad units, per Google policy. These are published by Google for exactly this
//   purpose and are safe to commit.
// - Production builds resolve ONLY from Vite env vars (VITE_ADMOB_*), typically set
//   in an untracked `.env.production.local` or in CI. Nothing sensitive is hardcoded
//   here; a missing env var yields an empty ID, which the ad service treats as
//   "this format is not configured" and skips silently.

import type { AdFormat, AdPlatform } from "./adTypes";

export type AdFeatureFlags = {
  /** Master kill switch: false disables the ENTIRE ad system regardless of per-format flags. */
  master: boolean;
  /** Per-format switches - each format can be launched/killed independently. */
  formats: Record<AdFormat, boolean>;
};

/**
 * `master` and `rewarded` are both on, so a shipped build is fully capable of serving
 * rewarded ads - but it still serves NOTHING until the remote kill switch
 * (remoteKillSwitch.ts) says so. That switch is a separate, independent, fail-closed
 * gate: it defaults to off and currently has no published config at all, so every
 * build stays dark until someone publishes `{ enabled: true }`. That is the whole
 * point of this combination - launching (and re-killing) rewarded ads needs no new
 * build. Interstitial is on too, for the 0.53.0 A/B experiment, behind its own
 * fail-closed remote config (interstitialConfig.ts). Every other format is still off
 * here and needs a build to change.
 *
 * While a format is off - or master is off, or the remote switch is off - the ad
 * service never initializes an SDK or issues a single ad request for it, and every
 * public call resolves instantly as "unavailable".
 */
export const AD_FLAGS: AdFeatureFlags = {
  master: true,
  formats: {
    rewarded: true,
    rewardedInterstitial: false,
    // On at build time so the experiment CAN run, but nothing is requested unless
    // /api/config/ads/interstitial answers enabled: true (fail-closed, and not
    // deployed at all as of 0.53.0) on top of consent and the global switch above.
    interstitial: true,
    banner: false,
    appOpen: false,
  },
};

// Tests exercise enabled/disabled flows without editing the shipped flags above.
let activeFlags: AdFeatureFlags = AD_FLAGS;

/**
 * A format serves ads only when BOTH the master switch and its own flag are on -
 * UNLESS this is an internal-test-ads build, which bypasses AD_FLAGS entirely and
 * only ever turns "rewarded" and "interstitial" on (the two formats this integration
 * exercises - interstitial is still gated by its own remote config on top). This
 * never touches AD_FLAGS itself, so a production build's per-format flags decide
 * production behavior regardless of this branch.
 */
export function isAdFormatEnabled(format: AdFormat, flags: AdFeatureFlags = activeFlags): boolean {
  if (isInternalTestAdsMode()) return format === "rewarded" || format === "interstitial";
  return flags.master && flags.formats[format];
}

/** Test-only: override (or with no argument, restore) the active feature flags. */
export function _setAdFlagsForTests(flags: AdFeatureFlags = AD_FLAGS): void {
  activeFlags = flags;
}

/**
 * Google's official demo AdMob App IDs (from the AdMob "demo ad units" docs).
 * Used in dev; production app IDs come from env vars below.
 */
const GOOGLE_TEST_APP_IDS: Record<AdPlatform, string> = {
  android: "ca-app-pub-3940256099942544~3347511713",
  ios: "ca-app-pub-3940256099942544~1458002511",
};

/**
 * Google's official demo ad unit IDs, one per format we may ever use. Adding a new
 * format later = add its row here + its env-var rows in PROD_AD_UNITS; the resolver
 * and service need no changes.
 */
const GOOGLE_TEST_AD_UNITS: Record<AdFormat, Record<AdPlatform, string>> = {
  rewarded: {
    android: "ca-app-pub-3940256099942544/5224354917",
    ios: "ca-app-pub-3940256099942544/1712485313",
  },
  rewardedInterstitial: {
    android: "ca-app-pub-3940256099942544/5354046379",
    ios: "ca-app-pub-3940256099942544/6978759866",
  },
  interstitial: {
    android: "ca-app-pub-3940256099942544/1033173712",
    ios: "ca-app-pub-3940256099942544/4411468910",
  },
  banner: {
    android: "ca-app-pub-3940256099942544/6300978111",
    ios: "ca-app-pub-3940256099942544/2934735716",
  },
  appOpen: {
    android: "ca-app-pub-3940256099942544/9257395921",
    ios: "ca-app-pub-3940256099942544/5575463023",
  },
};

// Each env var must be spelled out literally - `import.meta.env` is statically
// replaced at build time, so dynamic key lookups would silently resolve to
// undefined in a production bundle. Wrapped in try/catch for the same reason as
// analytics.ts: `import.meta.env` doesn't exist under plain Node (test runner).
function env(pick: (e: ImportMetaEnv) => string | undefined): string {
  try {
    return pick(import.meta.env) ?? "";
  } catch {
    return "";
  }
}

const PROD_APP_IDS: Record<AdPlatform, string> = {
  android: env((e) => e.VITE_ADMOB_APP_ID_ANDROID),
  ios: env((e) => e.VITE_ADMOB_APP_ID_IOS),
};

const PROD_AD_UNITS: Record<AdFormat, Record<AdPlatform, string>> = {
  rewarded: {
    android: env((e) => e.VITE_ADMOB_REWARDED_ANDROID),
    ios: env((e) => e.VITE_ADMOB_REWARDED_IOS),
  },
  rewardedInterstitial: {
    android: env((e) => e.VITE_ADMOB_REWARDED_INTERSTITIAL_ANDROID),
    ios: env((e) => e.VITE_ADMOB_REWARDED_INTERSTITIAL_IOS),
  },
  interstitial: {
    android: env((e) => e.VITE_ADMOB_INTERSTITIAL_ANDROID),
    ios: env((e) => e.VITE_ADMOB_INTERSTITIAL_IOS),
  },
  banner: {
    android: env((e) => e.VITE_ADMOB_BANNER_ANDROID),
    ios: env((e) => e.VITE_ADMOB_BANNER_IOS),
  },
  appOpen: {
    android: env((e) => e.VITE_ADMOB_APP_OPEN_ANDROID),
    ios: env((e) => e.VITE_ADMOB_APP_OPEN_IOS),
  },
};

// Same rationale/wrapping as isDevBuild() in analytics.ts: unknown environment is
// treated as dev, so test ad units are the failure-mode default, never real ones.
function isDevBuild(): boolean {
  try {
    return import.meta.env.DEV;
  } catch {
    return true;
  }
}

// See the VITE_ADS_INTERNAL_TEST_MODE doc comment in vite-env.d.ts for the exact
// scoping rule: literal "true" only, never committed anywhere, inline-only on the
// one build command that produces the internal-testing AAB's web assets.
let internalTestModeOverride: boolean | undefined;
function isInternalTestAdsMode(): boolean {
  if (internalTestModeOverride !== undefined) return internalTestModeOverride;
  try {
    return import.meta.env.VITE_ADS_INTERNAL_TEST_MODE === "true";
  } catch {
    return false;
  }
}

/** Test-only: override (or with no argument, restore) internal-test-ads-mode detection. */
export function _setAdsInternalTestModeForTests(value?: boolean): void {
  internalTestModeOverride = value;
}

/** True in a dev server run OR an internal-test-ads build - the SDK should initialize in test mode. */
export function isAdTestingEnvironment(): boolean {
  return isDevBuild() || isInternalTestAdsMode();
}

/** AdMob App ID for SDK initialization - test ID in dev/internal-test builds, env-configured in prod. */
export function getAdMobAppId(platform: AdPlatform): string {
  return isAdTestingEnvironment() ? GOOGLE_TEST_APP_IDS[platform] : PROD_APP_IDS[platform];
}

/**
 * Resolve the ad unit ID for a format+platform. Dev and internal-test builds always
 * get Google test units; production gets the env-configured ID, or "" when that
 * format isn't configured (callers treat "" as "format unavailable", never an error).
 */
export function getAdUnitId(format: AdFormat, platform: AdPlatform): string {
  return isAdTestingEnvironment() ? GOOGLE_TEST_AD_UNITS[format][platform] : PROD_AD_UNITS[format][platform];
}

/**
 * 0.58.0: the Ink Trial's OWN production rewarded unit (AdMob "CYDI Rewarded - Ink Trial"), so AdMob reports Coin and
 * Ink rewarded apart. Same format, same SDK, same lifecycle - only the unit differs. Not configured = "" = Ink offers
 * cannot be served (fail-closed: the Ink layer treats it as Ink OFF), never a fallback onto the Coin unit.
 */
const PROD_REWARDED_INK_UNIT: Record<AdPlatform, string> = {
  android: env((e) => e.VITE_ADMOB_REWARDED_INK_ANDROID),
  ios: env((e) => e.VITE_ADMOB_REWARDED_INK_IOS),
};

/**
 * 0.61.0: the Classic Runs production rewarded unit (AdMob "CYDI Rewarded - Run", NOT created yet - owner approval
 * pending). Not configured = "" = Run ad offers cannot be served (fail-closed: Runs then show their coin alternatives
 * only), never a fallback onto the Coin unit.
 */
const PROD_REWARDED_RUN_UNIT: Record<AdPlatform, string> = {
  android: env((e) => e.VITE_ADMOB_REWARDED_RUN_ANDROID),
  ios: env((e) => e.VITE_ADMOB_REWARDED_RUN_IOS),
};

/**
 * The rewarded unit for a logical unit: "coin" = the long-standing production rewarded unit (unchanged ID), "ink" =
 * the Ink Trial unit. Dev / internal-test builds always get Google's rewarded TEST unit for both - test ads only,
 * while the two logical paths stay distinct in the app (placement and RewardedUnit).
 */
export function getRewardedAdUnitId(unit: "coin" | "ink" | "run", platform: AdPlatform): string {
  if (unit === "coin") return getAdUnitId("rewarded", platform);
  if (isAdTestingEnvironment()) return GOOGLE_TEST_AD_UNITS.rewarded[platform];
  return unit === "run" ? PROD_REWARDED_RUN_UNIT[platform] : PROD_REWARDED_INK_UNIT[platform];
}

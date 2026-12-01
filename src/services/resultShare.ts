// 0.61.0 result sharing with attribution: Classic Runs and the Daily Challenge.
//
// Web: the link is the playable page with utm_source=share / utm_medium=<surface> / utm_campaign=<what>, which the
// existing attribution (analyticsAttribution.ts) already reads on the receiving side - no new event, no new param.
// Android app: the Play Store listing (no App Links for these paths), carrying the same tags as an install referrer,
// which Play hands to the installed app's existing install-referrer check.
import { PLAY_STORE_URL, isAndroidApp, shareOrCopy, type ShareOutcome } from "./nativeShare";
import { getPublicOrigin } from "./nativeApi";
import { trackEvent } from "./analytics";
import { RUNS_PATH, DAILY_CHALLENGE_SHARE_PATH } from "../app/webPaths";
import type { CategoryId } from "../engine/shapeLibrary";

export type ShareSurface = "run_result" | "daily_result";

function tags(surface: ShareSurface, campaign: string): string {
  return `utm_source=share&utm_medium=${surface}&utm_campaign=${campaign}`;
}

/** The link a shared result carries: attributed web page, or the attributed Play listing inside the Android app. */
export function attributedShareUrl(webPath: string, surface: ShareSurface, campaign: string): string {
  if (isAndroidApp()) return `${PLAY_STORE_URL}&referrer=${encodeURIComponent(tags(surface, campaign))}`;
  return `${getPublicOrigin()}${webPath}?${tags(surface, campaign)}`;
}

export type RunShareInput = { hits: number; continuesUsed: number; strip: string; best: number; lastShape: { category: CategoryId; id: string } | null };

export function runShareText(r: RunShareInput): string {
  const mark = r.continuesUsed > 0 ? ` (↻${r.continuesUsed})` : "";
  const strip = r.strip.length > 40 ? `${r.strip.slice(0, 40)}…` : r.strip;
  return `I scored ${r.hits} hits${mark} in a CYDI Classic Run - drawing shapes from memory!\n${strip}\nCan you beat it?`;
}

export async function shareRunResult(r: RunShareInput): Promise<ShareOutcome> {
  const url = attributedShareUrl(RUNS_PATH, "run_result", "classic_runs");
  const outcome = await shareOrCopy({ title: "CYDI Classic Run", text: runShareText(r), url });
  if ((outcome === "shared" || outcome === "copied") && r.lastShape) {
    trackEvent("result_shared", { gameType: "classicRun", category: r.lastShape.category, contentKey: r.lastShape.id });
  }
  return outcome;
}

/** The Daily share: the player's score today when they have one, the plain invite otherwise. Attributed either way. */
export function dailyShareData(yourBest: number | null): { title: string; text: string; url: string } {
  const url = attributedShareUrl(DAILY_CHALLENGE_SHARE_PATH, "daily_result", "daily_challenge");
  const text = yourBest !== null
    ? `I scored ${Math.round(yourBest)}% on today's CYDI Daily Challenge - drawing it from memory! Can you beat it?`
    : "Can you beat today's CYDI Daily Challenge? Draw it from memory - no peeking!";
  return { title: "CYDI Daily Challenge", text, url };
}

import { playCashRegisterSound, playCoinsSound } from "../engine/soundEngine";
import { getSaveData, updateSaveData } from "./saveStore";
import type { SaveData } from "./saveData";
import type { CoinSink, CoinSource } from "./economyBuckets";
import { onCoinsEarned, onCoinsSpent, type CoinEarnedDetail } from "./economyAnalytics";

const COINS_UPDATED_EVENT = "cydi:coins-updated";

export function getCoins(): number {
  return getSaveData().progress.coins;
}

function saveCoins(amount: number): void {
  updateSaveData((data) => {
    data.progress.coins = amount;
  });
}

let flushScheduled = false;

// Several coin awards (base reward + achievement bonuses) can happen within the
// same synchronous tick. Batch them into a single sound + counter update instead
// of firing overlapping sounds and racing counter animations.
function scheduleFlush(): void {
  if (flushScheduled) return;
  flushScheduled = true;
  setTimeout(() => {
    flushScheduled = false;
    playCoinsSound();
    window.dispatchEvent(new Event(COINS_UPDATED_EVENT));
  }, 0);
}

function creditSilently(amount: number): number {
  const next = getCoins() + amount;
  saveCoins(next);
  return next;
}

/**
 * Adds coins (no-op for non-positive amounts); batches the coin-drop sound and CoinIndicator update with any other awards made in the same tick.
 * `source` is required: every coin that enters the economy says why (economyAnalytics.ts COIN_SOURCE_REPORTING).
 */
export function addCoins(amount: number, source: CoinSource, detail?: CoinEarnedDetail): number {
  if (amount <= 0) return getCoins();
  const next = creditSilently(amount);
  onCoinsEarned(source, amount, next, detail);
  scheduleFlush();
  return next;
}

/** Credits coins to the real balance immediately (nothing is ever lost) but does NOT play a sound or animate the counter - use with `revealPendingCoins()` for a "tap to collect" reveal moment (e.g. an achievement banner). */
export function addCoinsPending(amount: number, source: CoinSource): number {
  if (amount <= 0) return getCoins();
  const next = creditSilently(amount);
  onCoinsEarned(source, amount, next);
  return next;
}

/** Plays the coin-drop sound and animates the counter up to the current balance - use after `addCoinsPending()` once the player "collects" the reward. */
export function revealPendingCoins(): void {
  scheduleFlush();
}

/**
 * Spends coins (no-op for non-positive amounts), plays a cash-register sound, and notifies any mounted CoinIndicator instances.
 * `sink` is required: every coin that leaves the economy says why (economyAnalytics.ts COIN_SINK_REPORTING).
 */
export function spendCoins(amount: number, sink: CoinSink): number {
  if (amount <= 0) return getCoins();
  const next = Math.max(0, getCoins() - amount);
  saveCoins(next);
  onCoinsSpent(sink, amount, next);
  playCashRegisterSound();
  window.dispatchEvent(new Event(COINS_UPDATED_EVENT));
  return next;
}

/**
 * 0.61.0: a reward that must be paid EXACTLY once, even if the app is killed at any moment. `claim` runs inside the
 * save write: it checks and records the reward's own marker in `data` and returns the coins to credit (0 = already
 * paid / nothing to pay). The marker and the coins land in ONE localStorage write, so there is no instant where one
 * exists without the other - no lost reward and no double pay. Reported and celebrated exactly like addCoins /
 * addCoinsPending. Returns the coins actually credited.
 */
export function creditAtomically(claim: (data: SaveData) => number, source: CoinSource, opts: { pending?: boolean; detail?: CoinEarnedDetail } = {}): number {
  let credited = 0;
  let next = getCoins();
  updateSaveData((data) => {
    const amount = Math.max(0, Math.floor(claim(data)));
    if (amount > 0) {
      data.progress.coins = data.progress.coins + amount;
      credited = amount;
    }
    next = data.progress.coins;
  });
  if (credited > 0) {
    onCoinsEarned(source, credited, next, opts.detail);
    if (!opts.pending) scheduleFlush();
  }
  return credited;
}

/**
 * 0.61.0: the spending twin of creditAtomically - `claim` applies what the coins buy (inside the same write) and returns
 * the price; it is never applied when the balance is short (the write is discarded). Returns the coins spent (0 = refused).
 */
export function spendAtomically(claim: (data: SaveData) => number, sink: CoinSink): number {
  let spent = 0;
  let next = getCoins();
  updateSaveData((data) => {
    const draft = structuredClone(data);
    const price = Math.max(0, Math.floor(claim(draft)));
    if (price <= 0 || draft.progress.coins < price) return;
    Object.assign(data, draft);
    data.progress.coins = data.progress.coins - price;
    spent = price;
    next = data.progress.coins;
  });
  if (spent > 0) {
    onCoinsSpent(sink, spent, next);
    playCashRegisterSound();
    window.dispatchEvent(new Event(COINS_UPDATED_EVENT));
  }
  return spent;
}

export function onCoinsChanged(listener: () => void): () => void {
  window.addEventListener(COINS_UPDATED_EVENT, listener);
  return () => window.removeEventListener(COINS_UPDATED_EVENT, listener);
}

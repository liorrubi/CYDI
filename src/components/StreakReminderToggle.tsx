import { useEffect, useState } from "react";
import { playToggleSound } from "../engine/soundEngine";
import { getStreakState } from "../services/drawingStreakStore";
import { isReminderAvailable, loadReminderPrefs, reminderPermissionState, setReminderChoice } from "../services/streakReminder";

/**
 * 0.60.0 Settings row: the player's own on/off for the streak reminder (Android, remote switch ON). Turning it on asks
 * Android for the notification permission if needed; a refusal leaves it off and says where to change it.
 */
const BLOCKED_NOTE = "Notifications are blocked for CYDI in Android settings, so reminders can't appear.";

export default function StreakReminderToggle() {
  const [on, setOn] = useState(() => loadReminderPrefs().choice === "on");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  // Revoked (or allowed again) in Android settings: say so - read only, never prompts from here. Re-checked whenever the
  // app comes back to the foreground, because returning from Android's settings is exactly how players change it
  // (found in the 0.60.0 Mi 8 gate: a Settings screen left open kept its stale answer).
  useEffect(() => {
    if (!on || !isReminderAvailable()) return;
    let live = true;
    const check = () =>
      void reminderPermissionState().then((state) => {
        if (!live) return;
        if (state === "granted") setNote(null);
        else if (state !== "unavailable") setNote(BLOCKED_NOTE);
      });
    check();
    const onVisible = () => {
      if (document.visibilityState === "visible") check();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      live = false;
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [on]);
  if (!isReminderAvailable()) return null;

  async function toggle() {
    setBusy(true);
    setNote(null);
    try {
      const result = await setReminderChoice(on ? "off" : "on", { currentStreak: getStreakState().current, fromOffer: false });
      playToggleSound();
      setOn(result === "on");
      if (!on && result !== "on") setNote("Notifications are off for CYDI - you can allow them in Android settings.");
    } catch {
      setNote("Couldn't change the reminder right now - please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card instructions-card settings-card">
      <div className="settings-row">
        <div className="settings-row-text">
          <h2>Streak reminder</h2>
          <p className="status-text">At most one notification a day, only when your streak drawings for the day are not done yet.</p>
          {note && <p className="status-text">{note}</p>}
        </div>
        <button
          type="button"
          className={on ? "settings-sound-toggle is-on" : "settings-sound-toggle"}
          onClick={() => void toggle()}
          disabled={busy}
          aria-label={on ? "Turn streak reminder off" : "Turn streak reminder on"}
          aria-pressed={on}
        >
          <span className="settings-sound-toggle-knob">{on ? "🔔" : "🔕"}</span>
        </button>
      </div>
    </div>
  );
}

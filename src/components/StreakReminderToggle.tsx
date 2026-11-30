import { useEffect, useState } from "react";
import { playToggleSound } from "../engine/soundEngine";
import { getStreakState } from "../services/drawingStreakStore";
import { isReminderAvailable, loadReminderPrefs, reminderPermissionState, setReminderChoice } from "../services/streakReminder";

/**
 * 0.60.0 Settings row: the player's own on/off for the streak reminder (Android, remote switch ON). Turning it on asks
 * Android for the notification permission if needed; a refusal leaves it off and says where to change it.
 */
export default function StreakReminderToggle() {
  const [on, setOn] = useState(() => loadReminderPrefs().choice === "on");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  // Revoked later in Android settings: say so (read only - never prompts from here).
  useEffect(() => {
    if (!on || !isReminderAvailable()) return;
    let live = true;
    void reminderPermissionState().then((state) => {
      if (live && state !== "granted" && state !== "unavailable") setNote("Notifications are blocked for CYDI in Android settings, so reminders can't appear.");
    });
    return () => {
      live = false;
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

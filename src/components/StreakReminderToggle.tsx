import { useState } from "react";
import { playToggleSound } from "../engine/soundEngine";
import { getStreakState } from "../services/drawingStreakStore";
import { isReminderAvailable, loadReminderPrefs, setReminderChoice } from "../services/streakReminder";

/**
 * 0.60.0 Settings row: the player's own on/off for the streak reminder (Android, remote switch ON). Turning it on asks
 * Android for the notification permission if needed; a refusal leaves it off and says where to change it.
 */
export default function StreakReminderToggle() {
  const [on, setOn] = useState(() => loadReminderPrefs().choice === "on");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  if (!isReminderAvailable()) return null;

  async function toggle() {
    setBusy(true);
    setNote(null);
    const result = await setReminderChoice(on ? "off" : "on", { currentStreak: getStreakState().current, fromOffer: false });
    playToggleSound();
    setOn(result === "on");
    if (!on && result !== "on") setNote("Notifications are off for CYDI - you can allow them in Android settings.");
    setBusy(false);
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
